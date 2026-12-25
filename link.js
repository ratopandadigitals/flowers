/* The card's words inside the link. They are packed into one code, #c=..., so
   the names and the message cannot be read in a chat before the card is opened.
   This hides them from a glance, it is not a lock: whoever has the link can
   open the card. Older links with the words in plain sight still open.
   The language stays outside the code (l=ne), where lang.js changes it. */
(function () {
  const ESC = 1, GAP = 2;
  /* Plain letters and Nepali letters take one byte each, anything else four. */
  function bytes(text) {
    const out = [];
    for (const ch of text) {
      const c = ch.codePointAt(0);
      if (c === 10 || (c >= 32 && c < 128)) out.push(c);
      else if (c >= 0x900 && c < 0x980) out.push(c - 0x900 + 128);
      else out.push(ESC, c >> 16, c >> 8 & 255, c & 255);
    }
    return out;
  }
  function text(list) {
    let out = '';
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (b === ESC) { out += String.fromCodePoint(list[i + 1] << 16 | list[i + 2] << 8 | list[i + 3]); i += 3; }
      else out += String.fromCharCode(b < 128 ? b : b - 128 + 0x900);
    }
    return out;
  }
  const sum = list => list.reduce((s, b) => (s * 31 + b + 7) & 0xffff, 17);
  function mix(list, seed) { // the same step hides and shows
    let x = seed + 1;
    return list.map(b => { x = (x * 75 + 74) % 65537; return b ^ (x & 255); });
  }

  function pack(params) {
    const list = [];
    for (const [k, v] of params) {
      if (list.length) list.push(GAP);
      list.push(...bytes(k + '=' + v));
    }
    const s = sum(list), all = [s >> 8, s & 255, ...mix(list, s)];
    // the last letter keeps a chat from cutting off a - or _ at the end
    return btoa(String.fromCharCode(...all)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') + 'z';
  }
  function unpack(code) {
    try {
      const raw = atob(code.slice(0, -1).replace(/-/g, '+').replace(/_/g, '/'));
      const all = Array.from(raw, c => c.charCodeAt(0)), s = all[0] << 8 | all[1];
      const list = mix(all.slice(2), s);
      if (sum(list) !== s) return [];
      const parts = [[]];
      for (let i = 0; i < list.length; i++) {
        if (list[i] === GAP) { parts.push([]); continue; }
        const last = parts[parts.length - 1];
        last.push(list[i]);
        if (list[i] === ESC) last.push(list[++i], list[++i], list[++i]);
      }
      return parts.map(p => { const t = text(p), at = t.indexOf('='); return [t.slice(0, at), t.slice(at + 1)]; });
    } catch (e) { return []; }
  }

  /* ---------- the short link ----------
     The card is locked here, in the browser, and saved under a name made from
     the key. The key is only in the link after the #, which browsers never send
     to a server, so the saved card cannot be read there. */
  const LETTERS = '23456789abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ', LONG = 10;
  const b64 = list => btoa(String.fromCharCode(...list)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const hash = async t => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
  async function lock(key) {
    const name = b64((await hash('card name ' + key)).slice(0, 12));
    const aes = await crypto.subtle.importKey('raw', await hash('card key ' + key), 'AES-GCM', false, ['encrypt', 'decrypt']);
    return { name, how: { name: 'AES-GCM', iv: new Uint8Array(12) }, aes }; // each key locks one card only
  }
  async function save(params) {
    let key = '';
    while (key.length < LONG) {
      const n = crypto.getRandomValues(new Uint8Array(1))[0];
      if (n < LETTERS.length * 4) key += LETTERS[n % LETTERS.length];
    }
    const { name, how, aes } = await lock(key);
    const data = new Uint8Array(await crypto.subtle.encrypt(how, aes, new TextEncoder().encode(String(new URLSearchParams(params)))));
    const r = await fetch('api/card', { method: 'POST', body: name + '\n' + b64(data), signal: AbortSignal.timeout(5000) });
    if (r.status !== 201) throw new Error('not saved: ' + r.status);
    return key;
  }

  window.Link = {
    save,
    /* the card behind a short link, or null when there is none */
    async fetch(key) {
      if (key.length !== LONG || [...key].some(c => !LETTERS.includes(c))) return null;
      const { name, how, aes } = await lock(key);
      const r = await fetch('api/card/' + name, { signal: AbortSignal.timeout(15000) });
      if (r.status === 404) return null;
      if (!r.ok) throw new Error('not found: ' + r.status);
      const raw = atob((await r.text()).replace(/-/g, '+').replace(/_/g, '/'));
      const open = await crypto.subtle.decrypt(how, aes, Uint8Array.from(raw, c => c.charCodeAt(0)));
      return new URLSearchParams(new TextDecoder().decode(open));
    },
    /* everything in the page's own link, whichever way it was written */
    read() {
      const p = new URLSearchParams(location.hash.slice(1)), code = p.get('c');
      p.delete('c');
      if (code) for (const [k, v] of unpack(code)) if (!p.has(k)) p.set(k, v);
      return p;
    },
    write(params) {
      const p = new URLSearchParams(params), l = p.get('l');
      p.delete('l');
      return 'c=' + pack(p) + (l ? '&l=' + l : '');
    }
  };
})();
