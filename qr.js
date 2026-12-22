/* QR code maker, byte mode, error correction level L or M.
   QR.make(text) gives a square array of true and false. QR.svg(text) draws it. */
(function () {
  const ECC = {
    L: [7,10,15,20,26,18,20,24,30,18,20,24,26,30,22,24,28,30,28,28,28,28,30,30,26,28,30,30,30,30,30,30,30,30,30,30,30,30,30,30],
    M: [10,16,26,18,24,16,18,22,22,26,30,22,22,24,24,28,28,26,26,26,26,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28]
  };
  const BLOCKS = {
    L: [1,1,1,1,1,2,2,2,2,4,4,4,4,4,6,6,6,6,7,8,8,9,9,10,12,12,12,13,14,15,16,17,18,19,19,20,21,22,24,25],
    M: [1,1,1,2,2,4,4,4,5,5,5,8,9,9,10,10,11,13,14,16,17,17,18,20,21,23,25,26,28,29,31,33,35,37,38,40,43,45,47,49]
  };
  const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
  for (let i = 0, x = 1; i < 255; i++) { EXP[i] = EXP[i + 255] = x; LOG[x] = i; x = x << 1 ^ (x & 128 ? 0x11d : 0); }
  const mul = (a, b) => a && b ? EXP[LOG[a] + LOG[b]] : 0;

  function rawModules(v) {
    let r = (16 * v + 128) * v + 64;
    if (v >= 2) { const a = Math.floor(v / 7) + 2; r -= (25 * a - 10) * a - 55; if (v >= 7) r -= 36; }
    return r;
  }
  const dataBytes = (v, l) => Math.floor(rawModules(v) / 8) - ECC[l][v - 1] * BLOCKS[l][v - 1];

  function check(data, n) {
    const g = new Uint8Array(n); g[n - 1] = 1;
    for (let i = 0, root = 1; i < n; i++, root = mul(root, 2)) {
      for (let j = 0; j < n; j++) { g[j] = mul(g[j], root); if (j + 1 < n) g[j] ^= g[j + 1]; }
    }
    const r = new Uint8Array(n);
    for (const b of data) {
      const f = b ^ r[0];
      r.copyWithin(0, 1); r[n - 1] = 0;
      for (let i = 0; i < n; i++) r[i] ^= mul(g[i], f);
    }
    return r;
  }

  function make(text) {
    const bytes = new TextEncoder().encode(text);
    let v = 0, level = 'M';
    find: for (const l of ['M', 'L']) for (v = 1; v <= 40; v++) {
      if (4 + (v < 10 ? 8 : 16) + bytes.length * 8 <= dataBytes(v, l) * 8 && (l === 'L' || v <= 20)) { level = l; break find; }
    }
    if (v > 40) return null;

    const bits = [];
    const push = (n, len) => { for (let i = len - 1; i >= 0; i--) bits.push(n >>> i & 1); };
    push(4, 4); push(bytes.length, v < 10 ? 8 : 16);
    bytes.forEach(b => push(b, 8));
    const room = dataBytes(v, level) * 8;
    push(0, Math.min(4, room - bits.length));
    while (bits.length % 8) bits.push(0);
    for (let p = 0xec; bits.length < room; p ^= 0xec ^ 0x11) push(p, 8);
    const data = new Uint8Array(bits.length / 8);
    bits.forEach((b, i) => { data[i >> 3] |= b << 7 - (i & 7); });

    // split into blocks, add the check bytes, and weave them together
    const nb = BLOCKS[level][v - 1], ne = ECC[level][v - 1], raw = Math.floor(rawModules(v) / 8);
    const short = nb - raw % nb, len = Math.floor(raw / nb), blocks = [];
    for (let i = 0, k = 0; i < nb; i++) {
      const d = data.slice(k, k + len - ne + (i < short ? 0 : 1)); k += d.length;
      blocks.push({ d, e: check(d, ne) });
    }
    const all = [];
    for (let i = 0; i <= len - ne; i++) blocks.forEach(b => { if (i < b.d.length) all.push(b.d[i]); });
    for (let i = 0; i < ne; i++) blocks.forEach(b => all.push(b.e[i]));

    const size = v * 4 + 17;
    const m = Array.from({ length: size }, () => new Array(size).fill(false));
    const fixed = Array.from({ length: size }, () => new Array(size).fill(false));
    const set = (x, y, on) => { m[y][x] = !!on; fixed[y][x] = true; };
    for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) {
      for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) {
        const d = Math.max(Math.abs(x), Math.abs(y)), px = cx + x, py = cy + y;
        if (px >= 0 && px < size && py >= 0 && py < size) set(px, py, d !== 2 && d !== 4);
      }
    }
    if (v > 1) {
      const n = Math.floor(v / 7) + 2, step = v === 32 ? 26 : Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2, at = [6];
      for (let p = size - 7; at.length < n; p -= step) at.splice(1, 0, p);
      at.forEach((cx, i) => at.forEach((cy, j) => {
        if (i === 0 && j === 0 || i === 0 && j === n - 1 || i === n - 1 && j === 0) return;
        for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(cx + x, cy + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
      }));
    }
    const format = mask => {
      const d = (level === 'L' ? 1 : 0) << 3 | mask;
      let r = d; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >>> 9) * 0x537;
      const b = (d << 10 | r) ^ 0x5412, bit = i => b >>> i & 1;
      for (let i = 0; i <= 5; i++) set(8, i, bit(i));
      set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
      for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
      for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
      for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
      set(8, size - 8, true);
    };
    format(0);
    if (v >= 7) {
      let r = v; for (let i = 0; i < 12; i++) r = r << 1 ^ (r >>> 11) * 0x1f25;
      const b = v << 12 | r;
      for (let i = 0; i < 18; i++) { const a = size - 11 + i % 3, c = Math.floor(i / 3); set(a, c, b >>> i & 1); set(c, a, b >>> i & 1); }
    }
    let k = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let n = 0; n < size; n++) for (let j = 0; j < 2; j++) {
        const x = right - j, y = (right + 1 & 2) === 0 ? size - 1 - n : n;
        if (!fixed[y][x] && k < all.length * 8) { m[y][x] = !!(all[k >> 3] >>> 7 - (k & 7) & 1); k++; }
      }
    }

    const MASKS = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3,
      (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => x * y % 2 + x * y % 3,
      (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
    const flip = n => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fixed[y][x] && MASKS[n](x, y) === 0) m[y][x] = !m[y][x]; };
    const cost = () => {
      let c = 0, dark = 0;
      for (const turn of [0, 1]) for (let a = 0; a < size; a++) {
        let run = 0, was = null, line = '';
        for (let b = 0; b < size; b++) {
          const on = turn ? m[b][a] : m[a][b];
          line += on ? 1 : 0;
          if (on === was) { run++; if (run === 5) c += 3; else if (run > 5) c++; } else { was = on; run = 1; }
        }
        for (const p of ['10111010000', '00001011101']) for (let i = line.indexOf(p); i >= 0; i = line.indexOf(p, i + 1)) c += 40;
      }
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        if (m[y][x]) dark++;
        if (x && y && m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) c += 3;
      }
      return c + Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size)) * 10;
    };
    let best = 0, low = Infinity;
    for (let n = 0; n < 8; n++) { format(n); flip(n); const c = cost(); if (c < low) { low = c; best = n; } flip(n); }
    format(best); flip(best);
    return m;
  }

  function svg(text) {
    const m = make(text);
    if (!m) return null;
    const n = m.length + 8;
    let d = '';
    m.forEach((row, y) => row.forEach((on, x) => { if (on) d += `M${x + 4} ${y + 4}h1v1h-1z`; }));
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n}v${n}H0z"/><path d="${d}"/></svg>`;
  }
  const api = { make, svg };
  if (typeof window !== 'undefined') window.QR = api; else module.exports = api;
})();
