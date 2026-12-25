/* The card, on every scene page.
   Making one: a coloured side with the card to write on, and a last step that
   shows the finished picture and gives the link.
   Opening a link someone sent: the flowers bloom open with the card beside them.

   The card lives in the page link only: to, from, m (message), h (handwriting),
   g (signature), d (the day it opens) and l (language). `e=1` marks the maker's
   own address, so a refresh keeps the tools. The link to send leaves it out,
   and hides the words in one code (link.js).
   A scene can add its own choices to the link with window.SceneLink. */
(function () {
  const root = document.documentElement;
  if (root.classList.contains('embed')) return;
  const scene = root.dataset.scene;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = matchMedia('(max-width: 820px)');
  const MAX_WORDS = 160;
  const tools = document.getElementById('tools');

  const link = Link.read();
  const KEYS = ['to', 'from', 'm', 'h', 'g', 'd'];
  const words = {};
  for (const k of KEYS) words[k] = link.get(k) || '';
  if (!Cards.HANDS[words.h]) words.h = '';
  if (!Cards.unpack(words.g).length) words.g = '';
  if (!/^\d{4}-\d\d-\d\d$/.test(words.d)) words.d = '';
  const sent = link.get('e') !== '1' && !!(words.to || words.from || words.m || words.g || link.get('b'));
  const setHand = node => {
    const hand = Cards.HANDS[words.h] || Cards.HANDS.print;
    node.style.setProperty('--hand', hand.css);
    node.style.setProperty('--hand-size', hand.size);
  };

  const el = (tag, props, html) => {
    const n = Object.assign(document.createElement(tag), props);
    if (html) n.innerHTML = html;
    return n;
  };

  /* ---------- blossoms around the card, one more for every few letters ---------- */
  const SPOTS = [[3, 3, 82], [98, 6, 96], [100, 92, 88], [0, 96, 100], [50, -3, 74], [-2, 50, 84],
    [102, 48, 80], [76, 102, 84], [26, 103, 72], [25, -4, 62], [77, -4, 68], [-3, 74, 62], [103, 70, 62], [-2, 25, 62]];
  function blossoms(holder) {
    const list = SPOTS.map((s, i) => {
      const b = el('i', { className: 'bud' });
      b.style.cssText = `left:${s[0]}%;top:${s[1]}%;--s:${s[2]}px;transition-delay:${i % 5 * 40}ms`;
      b.style.clipPath = Blossom.blossom(5 + i % 4, { depth: 0.24 });
      holder.prepend(b);
      return b;
    });
    return letters => {
      const up = Math.min(list.length, 4 + Math.ceil(letters / 4));
      const colours = Blossom.colours();
      list.forEach((b, i) => {
        b.style.setProperty('--b', colours[i % colours.length]);
        b.classList.toggle('up', i < up);
      });
    };
  }

  function card() {
    const p = new URLSearchParams();
    if (window.SceneLink) window.SceneLink(p);
    if (window.Look && Look.mode !== 'classic') p.set('s', Look.mode);
    for (const k of KEYS) if (words[k].trim()) p.set(k, words[k].trim());
    if (Lang.now !== 'en') p.set('l', Lang.now);
    if (!['b', 'to', 'from', 'm', 'g'].some(k => p.has(k))) p.set('m', ' ');
    return p;
  }
  const shareLink = (p = card()) => location.origin + location.pathname + '#' + Link.write(p);

  if (sent) opened(); else making();

  /* ====================================================================
     A card someone was sent
     ==================================================================== */
  function opened() {
    root.classList.add('sent');
    if (tools) tools.remove();
    const who = words.to.trim() || T('you');
    const title = T('Flowers for {n}', { n: who });
    document.title = title + ' | Bloomera';
    document.querySelector('h1.sr').textContent = title;

    const page = el('main', { id: 'sent' }, `
      <div id="window"></div>
      <div class="note">
        <div class="closed">
          <p class="for" data-own></p>
          <p class="tell"></p>
          <button class="btn" type="button" id="open">Open your flowers</button>
          <button class="quiet" type="button" id="sound"></button>
        </div>
        <div class="letter" hidden><article class="paper read" data-own>
          <p class="to"></p><p class="msg"></p><p class="from"></p>
        </article></div>
        <div class="next" hidden>
          <a class="btn" href="${scene}.html">Send flowers back</a>
          <button class="btn plain" type="button" id="keep">Save picture</button>
        </div>
      </div>`);
    const $ = q => page.querySelector(q);
    $('.for').textContent = title;
    $('.to').textContent = T('For {n}', { n: who });
    if (who.length > 11 || words.m.length > 90) $('.paper').classList.add('long');
    $('.msg').textContent = words.m.trim();
    $('.msg').hidden = !words.m.trim();
    $('.from').textContent = T('with love') + (words.from.trim() ? ', ' + words.from.trim() : '');
    if (words.g) $('.paper').appendChild(Cards.svg(Cards.unpack(words.g), T('Signature')));
    setHand($('.paper'));
    const made = el('p', { className: 'made' }, `<span>Made by</span> <a target="_blank" rel="noopener"></a>`);
    made.lastChild.textContent = Maker.name;
    made.lastChild.href = Maker.url;
    page.appendChild(made);
    document.body.prepend(page);
    const grow = blossoms($('.letter'));

    const keep = $('#keep');
    keep.addEventListener('click', async () => {
      keep.disabled = true;
      const pic = await Poster.make(words);
      keep.disabled = false;
      if (pic) Poster.download(pic, words.to);
      say(keep, pic ? 'Saved' : 'Could not save');
    });

    const shape = o => root.style.setProperty('--stage-shape', Blossom.shape(scene, o));
    shape({ size: 0.34, turn: -1.2 });

    // a card can wait for its day. `now=1` is for the maker looking at it early.
    const day = words.d && new Date(words.d + 'T00:00:00');
    const wait = day && link.get('now') !== '1' ? Math.ceil((day - Date.now()) / 864e5) : 0;
    if (wait > 0) {
      $('.tell').textContent = T(wait === 1 ? 'The bud opens tomorrow, on {d}.' : 'The bud opens on {d}. {n} days to go.', { d: Lang.date(day), n: wait });
      $('#open').remove(); $('#sound').remove();
    } else {
      $('.tell').textContent = T('Someone picked these for you.');
      let quiet = false;
      try { quiet = localStorage.getItem('quiet') === '1'; } catch (e) { /* private mode */ }
      const sound = $('#sound');
      const label = () => { sound.textContent = quiet ? 'Sound is off' : 'Sound is on'; sound.setAttribute('aria-pressed', !quiet); };
      sound.addEventListener('click', () => {
        quiet = !quiet; label();
        try { localStorage.setItem('quiet', quiet ? '1' : ''); } catch (e) { /* private mode */ }
      });
      label();

      // the closed bud breathes until it is opened
      let breath = 0;
      const beat = reduce ? 0 : setInterval(() => shape({ size: ++breath % 2 ? 0.42 : 0.34, turn: breath % 2 ? -1.05 : -1.2 }), 1300);
      const canvas = document.querySelector('body > canvas');
      const open = () => {
        clearInterval(beat);
        canvas.removeEventListener('click', open);
        Maker.count('flowers-opened', true);
        if (!quiet) Cards.chime();
        root.classList.add('open');
        shape();
        $('.closed').remove();
        $('.letter').hidden = $('.next').hidden = false;
        if (typeof introT !== 'undefined') introT = 0; // these scenes draw themselves in again
        if (typeof seconds !== 'undefined') seconds = 0;
        setTimeout(() => grow(99), reduce ? 0 : 900);
        $('.next a').focus({ preventScroll: true });
      };
      $('#open').addEventListener('click', open);
      canvas.addEventListener('click', open);
    }
    Stage.refresh();
    Stage.follow($('#window'));
  }

  /* ====================================================================
     Making a card
     ==================================================================== */
  function making() {
    const side = el('aside', { id: 'side' }, `
      <div class="scroll-y">
        <div class="tabs" role="group" aria-label="Tools">
          <button class="chip" type="button" data-tab="flowers" aria-pressed="true">Flowers</button>
          <button class="chip" type="button" data-tab="card" aria-pressed="false">Card</button>
        </div>
        <div class="extra occasions"><h2>What is it for?</h2><div class="chips" id="occasions"></div></div>
        <div class="letter"><form class="paper" id="paper">
          <label>For <input id="to" maxlength="24" autocomplete="off" placeholder="their name"></label>
          <textarea id="words" rows="3" maxlength="${MAX_WORDS}" aria-label="Your message" placeholder="Happy birthday. These ones never need water."></textarea>
          <label>From <input id="from" maxlength="24" autocomplete="off" placeholder="your name"></label>
          <div id="signing" hidden>
            <canvas id="pad" width="1022" height="340" role="img" aria-label="Sign here with a finger or the mouse"></canvas>
            <button class="chip" type="button" id="unsign">Clear signature</button>
          </div>
        </form></div>
        <div class="extra more">
          <div><h2>Handwriting</h2><div class="chips" id="hands"></div></div>
          <div class="pair">
            <button class="chip" type="button" id="sign" aria-expanded="false">Sign by hand</button>
            <label>Opens on <input type="date" id="day"></label>
          </div>
        </div>
      </div>
      <button class="btn" type="button" id="finish">Finish and send</button>`);
    side.setAttribute('aria-label', 'Your card');
    document.body.appendChild(side);
    if (tools) side.querySelector('.letter').before(tools);
    root.classList.add(tools ? 'building' : 'writing');

    const $ = id => document.getElementById(id);
    const grow = blossoms(side.querySelector('.letter'));
    const fields = { to: $('to'), from: $('from'), m: $('words'), d: $('day') };
    let timer;
    function changed() {
      grow(words.to.length + words.from.length + words.m.length);
      clearTimeout(timer);
      timer = setTimeout(() => {
        const p = String(card()).replace(/(^|&)m=\+$/, '');
        try { history.replaceState(null, '', '#e=1' + (p ? '&' + p : '')); } catch (e) { /* file:// */ }
      }, 250);
    }
    function typed() {
      for (const k in fields) words[k] = fields[k].value;
      setHand($('paper'));
      fields.m.style.height = 'auto';
      fields.m.style.height = Math.max(96, fields.m.scrollHeight + 2) + 'px';
      changed();
    }
    for (const k in fields) {
      fields[k].value = words[k];
      fields[k].addEventListener('input', typed);
    }
    const now = new Date();
    fields.d.min = new Date(now - now.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);

    /* occasions: a message to start from and, in the builder, a bouquet.
       Words someone wrote themself are never replaced. */
    const ready = Object.values(Cards.OCCASIONS).flatMap(o => o.m.map(m => T(m)));
    function occasion(key) {
      const o = Cards.OCCASIONS[key], ours = o.m.map(m => T(m));
      const mine = fields.m.value.trim();
      if (!mine || ready.includes(mine)) fields.m.value = ours[(ours.indexOf(mine) + 1) % ours.length];
      if (window.SceneOccasion) window.SceneOccasion(o.b);
      pressed($('occasions'), key);
      typed();
    }
    function pressed(row, key) { [...row.children].forEach(b => b.setAttribute('aria-pressed', b.dataset.key === key)); }
    function choices(row, list, pick) {
      for (const key in list) {
        const b = el('button', { type: 'button', className: 'chip', textContent: list[key].label });
        b.dataset.key = key;
        b.setAttribute('aria-pressed', false);
        if (list[key].css) b.style.fontFamily = list[key].css;
        b.addEventListener('click', () => pick(key));
        row.appendChild(b);
      }
    }
    choices($('occasions'), Cards.OCCASIONS, occasion);
    choices($('hands'), Cards.HANDS, key => { words.h = key === 'print' ? '' : key; pressed($('hands'), key); typed(); });
    pressed($('hands'), words.h || 'print');

    /* signature */
    const pad = $('pad'), pen = pad.getContext('2d');
    let strokes = Cards.unpack(words.g), drawing = null;
    function repaint() {
      pen.clearRect(0, 0, pad.width, pad.height);
      pen.beginPath();
      Cards.ink(pen, drawing ? strokes.concat([drawing]) : strokes, 2);
      pen.lineWidth = 8; pen.lineCap = pen.lineJoin = 'round'; pen.stroke();
    }
    const spot = e => { const r = pad.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * Cards.PAD.w, (e.clientY - r.top) / r.height * Cards.PAD.h]; };
    pad.addEventListener('pointerdown', e => { pad.setPointerCapture(e.pointerId); drawing = [spot(e)]; repaint(); });
    pad.addEventListener('pointermove', e => { if (drawing) { drawing.push(spot(e)); repaint(); } });
    const lift = () => {
      if (!drawing) return;
      strokes.push(drawing); drawing = null;
      words.g = Cards.pack(strokes);
      repaint(); changed();
    };
    pad.addEventListener('pointerup', lift);
    pad.addEventListener('pointercancel', lift);
    function signing(on) {
      $('signing').hidden = !on;
      $('sign').setAttribute('aria-expanded', on);
      if (on) { repaint(); $('signing').scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }); }
    }
    $('sign').addEventListener('click', () => signing($('signing').hidden));
    $('unsign').addEventListener('click', () => { strokes = []; words.g = ''; signing(false); changed(); $('sign').focus(); });

    $('paper').addEventListener('submit', e => { e.preventDefault(); $('finish').click(); });
    window.Card = { changed };

    // keys and wheel turns meant for the card must not reach the flowers
    for (const type of ['keydown', 'wheel', 'touchstart', 'touchmove']) {
      side.addEventListener(type, e => e.stopPropagation(), { passive: true });
    }

    /* the builder's tools stay open. On the other pages the card can be put away. */
    function show(on) {
      side.hidden = !on;
      if (openBtn) { openBtn.hidden = on; closeBtn.hidden = !on; }
      root.classList.toggle('side-open', on);
      Stage.refresh();
    }
    let openBtn, closeBtn;
    if (!tools) {
      openBtn = el('button', { id: 'openCard', className: 'go', type: 'button', textContent: 'Write a card' });
      closeBtn = el('button', { id: 'closeCard', className: 'go icon', type: 'button' },
        '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15"/></svg>');
      closeBtn.setAttribute('aria-label', 'Put the card away');
      document.body.appendChild(openBtn);
      side.prepend(closeBtn);
      openBtn.addEventListener('click', () => { show(true); fields.to.focus({ preventScroll: true }); });
      closeBtn.addEventListener('click', () => { show(false); openBtn.focus(); });
      side.addEventListener('keydown', e => { if (e.key === 'Escape') closeBtn.click(); });
    }

    /* on phones the builder shows its flowers or its card, not both */
    side.dataset.tab = 'flowers';
    side.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => {
      side.dataset.tab = b.dataset.tab;
      side.querySelectorAll('.tabs button').forEach(x => x.setAttribute('aria-pressed', x === b));
      typed();
      Stage.refresh();
    }));

    /* iPhones do not shrink the page for the keyboard, so lift the side above it */
    if (window.visualViewport) {
      const raise = () => {
        const hidden = Math.round(innerHeight - visualViewport.height - visualViewport.offsetTop);
        const kb = small.matches && hidden > 90 ? hidden + 'px' : '0px';
        if (root.style.getPropertyValue('--kb') === kb) return;
        root.style.setProperty('--kb', kb);
        Stage.refresh();
      };
      visualViewport.addEventListener('resize', raise);
      visualViewport.addEventListener('scroll', raise);
    }

    signing(!!words.g);
    show(!!tools || !small.matches || !!(words.to || words.from || words.m));
    typed();
    if (Cards.OCCASIONS[link.get('o')]) occasion(link.get('o'));
    Stage.follow(side);
    if (document.fonts) document.fonts.ready.then(typed);

    /* ---------- finished: the picture and the link ---------- */
    const done = el('dialog', { id: 'done' }, `
      <button class="go icon" type="button" id="doneClose" aria-label="Back to the card"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15"/></svg></button>
      <div class="pic"></div>
      <div class="say">
        <h2>Ready to send</h2>
        <p>The link opens your flowers live and moving, with the card beside them. The printed card has a code that opens them too.</p>
        <div id="visit">
          <button class="btn" type="button" id="visitGo"></button>
          <p id="visitSay"></p>
        </div>
        <button class="btn" type="button" id="copy">Copy link</button>
        <button class="btn plain" type="button" id="share" hidden>Share</button>
        <div class="two">
          <button class="btn plain" type="button" id="save">Save picture</button>
          <button class="btn plain" type="button" id="print">Print card</button>
        </div>
        <a id="look" target="_blank" rel="noopener">See what they will see</a>
        <a class="momo" id="momo" target="_blank" rel="noopener">Buy me a momo</a>
      </div>`);
    done.setAttribute('aria-label', 'Your finished card');
    document.body.appendChild(done);
    for (const type of ['keydown', 'wheel', 'touchstart', 'touchmove']) {
      done.addEventListener(type, e => e.stopPropagation(), { passive: true });
    }
    let pic = null, src = '';

    /* The link, and everything that holds it, comes after a short visit to the
       maker's site. Saving the picture does not wait. */
    const go = $('visitGo');
    if (Maker.momo) $('momo').href = Maker.momo;
    let canShare = false;

    /* The short link is made while the visit runs. If it cannot be made, the
       long one, which needs nothing saved, takes its place. */
    let short = '', saved = '', making = false;
    async function shorten() {
      const p = card(), now = String(p);
      if (making || (short && saved === now)) return;
      short = ''; making = true; gate();
      p.set('scene', location.pathname.split('/').pop().replace(/\.html$/, ''));
      try { short = new URL('f#' + await Link.save(p), location.href).href; saved = now; }
      catch (e) { console.info('Using the long link.', e.message); }
      making = false; gate();
    }
    const best = () => short || shareLink();
    function gate() {
      const left = Maker.left(), shut = left > 0;
      $('visit').hidden = !shut;
      $('copy').disabled = $('share').disabled = $('print').disabled = making;
      $('copy').hidden = $('look').hidden = shut;
      $('momo').hidden = shut || !Maker.momo;
      $('share').hidden = shut || !canShare;
      $('print').hidden = shut || !pic;
      $('print').parentNode.classList.toggle('one', $('print').hidden);
      go.textContent = T('Visit {n}', { n: Maker.name });
      $('visitSay').textContent = Maker.begun() ? T('{n} more seconds on our site and your link is ready.', { n: left })
        : T('Your link is free. Look around our site for {n} seconds, then you come straight back to it.', { n: left });
    }

    /* The maker's site opens over this page, in the same tab, with the seconds
       on top. When they are up it closes and the link is there. */
    const tour = el('dialog', { id: 'tour' }, `
      <div class="bar"><p></p><button class="btn" type="button">Back</button><i></i></div>`);
    tour.setAttribute('aria-label', Maker.name);
    document.body.appendChild(tour);
    for (const type of ['keydown', 'wheel', 'touchstart', 'touchmove']) {
      tour.addEventListener(type, e => e.stopPropagation(), { passive: true });
    }
    let clock = 0, last = 0;
    function tick() {
      const now = performance.now();
      if (!document.hidden) Maker.spend(Math.min(1000, now - last));
      last = now;
      const left = Maker.left(), text = T('Your link is ready in {n} seconds.', { n: left });
      const say = tour.querySelector('p');
      if (say.textContent !== text) say.textContent = text;
      tour.querySelector('i').style.transform = `scaleX(${1 - left / Maker.wait})`;
      if (!left) tour.close();
    }
    go.addEventListener('click', () => {
      if (!Maker.begun()) Maker.count('maker-visit', true);
      // the site may run its own pages, but not take this tab away from the card
      const site = el('iframe', { title: Maker.name, referrerPolicy: 'origin' });
      site.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox');
      site.src = Maker.url;
      tour.appendChild(site);
      tour.showModal();
      shorten();
      last = performance.now();
      tick();
      clock = setInterval(tick, 250);
    });
    tour.querySelector('button').addEventListener('click', () => tour.close());
    tour.addEventListener('close', () => {
      clearInterval(clock);
      tour.querySelector('iframe').remove();
      gate();
      if (Maker.left()) { go.focus(); return; }
      say($('copy'), 'Your link is ready');
      $('copy').focus();
    });
    const finish = $('finish');
    finish.addEventListener('click', async () => {
      if (finish.disabled) return;
      finish.disabled = true;
      if (!reduce) { root.classList.remove('flash'); void root.offsetWidth; root.classList.add('flash'); }
      pic = await Poster.make(words);
      finish.disabled = false;
      const box = done.querySelector('.pic');
      box.textContent = '';
      if (src) URL.revokeObjectURL(src);
      if (pic) {
        src = URL.createObjectURL(pic);
        box.appendChild(el('img', { src, alt: T('Your flowers with the card') }));
      }
      $('save').hidden = !pic;
      const file = pic && new File([pic], Poster.fileName(words.to), { type: 'image/png' });
      canShare = !!(file && navigator.canShare && navigator.canShare({ files: [file] }));
      $('share').onclick = () => navigator.share({ files: [file], text: best() }).catch(() => { /* closed */ });
      $('look').href = shareLink() + '&now=1';
      gate();
      if (!Maker.left()) shorten();
      Maker.count('card-finished', true);
      done.showModal();
    });
    $('doneClose').addEventListener('click', () => done.close());
    done.addEventListener('click', e => { if (e.target === done) done.close(); });
    $('save').addEventListener('click', () => { Poster.download(pic, words.to); say($('save'), 'Saved'); });
    /* The code on paper. With the long link, a drawn signature is left out when
       it would make the code too fine to scan. */
    function printLink() {
      if (short) return short;
      const p = card();
      if (shareLink(p).length > 520) p.delete('g');
      return shareLink(p);
    }
    $('print').addEventListener('click', async () => {
      let sheet = $('sheet');
      if (sheet) sheet.remove();
      sheet = el('div', { id: 'sheet' }, `<img alt=""><div class="code">${QR.svg(printLink()) || ''}<p>Scan to open the live flowers</p></div>`);
      sheet.querySelector('img').src = src;
      document.body.appendChild(sheet);
      try { await sheet.querySelector('img').decode(); } catch (e) { /* print anyway */ }
      window.print();
    });
    $('copy').addEventListener('click', async () => {
      let ok = true;
      try { await navigator.clipboard.writeText(best()); }
      catch (e) {
        const box = el('textarea', { value: best() });
        done.appendChild(box); box.select();
        try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
        box.remove();
      }
      if (ok) Maker.count('link-copied', true);
      say($('copy'), ok ? 'Link copied' : 'Could not copy');
    });
  }

  function say(btn, text) {
    const old = btn.dataset.label || btn.textContent;
    btn.dataset.label = old;
    btn.textContent = text;
    clearTimeout(btn.timer);
    btn.timer = setTimeout(() => { btn.textContent = old; }, 1800);
  }
})();
