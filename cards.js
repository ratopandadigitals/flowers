/* Words and small parts of the card: occasions with ready messages, the
   handwriting choices, the drawn signature and the opening sound. */
(function () {
  /* `b` is a bouquet for the builder: flowers, paper, ribbon */
  const OCCASIONS = {
    birthday: { label: 'Birthday', b: ['sunflower,rose,gold,lily,sunflower,violet,gold', 'blush', 'gold'], m: [
      'Happy birthday. These ones never need water.',
      'Another year of you. Lucky us. Happy birthday!',
      'I hope today is full of cake and people you like.'] },
    love: { label: 'Love', b: ['rose,tulip,rose,spider,rose,tulip,rose', 'night', 'rose'], m: [
      'I still get happy when I see your name on my phone.',
      'You are my favourite part of every day.',
      'If I could, I would send you these every morning.'] },
    thanks: { label: 'Thank you', b: ['sunflower,ivory,gold,sunflower,ivory,gold', 'kraft', 'gold'], m: [
      'Thank you. You made a hard week easier.',
      'You did not have to, and you did. Thank you.',
      'A small thank you for a big help.'] },
    sorry: { label: 'Sorry', b: ['ivory,lavender,ivory,lily,lavender,ivory', 'ivory', 'cream'], m: [
      'I am sorry. I was wrong, and I miss talking to you.',
      'I should have listened. I am sorry.',
      'I hurt you and I regret it. Can we talk?'] },
    getwell: { label: 'Get well', b: ['hydrangea,lily,gold,hydrangea,lily', 'ivory', 'plum'], m: [
      'Rest well. Everything else can wait.',
      'Get well soon. We are saving your seat.',
      'Sending you something bright while you recover.'] },
    mother: { label: 'For Mum', b: ['rose,lily,hydrangea,rose,lavender,lily,rose', 'blush', 'rose'], m: [
      'For everything you do that nobody sees. Thank you, Mum.',
      'I learned kindness from you. I love you, Mum.',
      'Today you rest. I mean it.'] },
    dashain: { label: 'Dashain', b: ['gold,tulip,sunflower,rose,gold,tulip,gold', 'kraft', 'gold'], m: [
      'Happy Dashain to you and your family.',
      'May this Dashain bring you health and joy.'] },
    tihar: { label: 'Tihar', b: ['gold,sunflower,violet,gold,spider,sunflower,gold', 'night', 'gold'], m: [
      'Happy Tihar. May your home be full of light.',
      'Lights, sweets and you. Happy Tihar!'] }
  };

  const HANDS = {
    print: { label: 'Print', css: "'Mukta', 'Segoe UI', sans-serif", size: 1 },
    neat: { label: 'Neat', css: "'Kalam', cursive", size: 1.02 },
    quick: { label: 'Quick', css: "'Caveat', 'Kalam', cursive", size: 1.24 }
  };

  /* ---------- a signature as text for the link ----------
     Points on a 512 by 170 pad, three letters each. A dot ends a stroke. */
  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const PAD = { w: 511, h: 170 }, MOST = 130;

  // drop points that a straight line already covers
  function simpler(p, tolerance) {
    if (p.length < 3) return p;
    const [a, b] = [p[0], p[p.length - 1]];
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    let far = 0, at = 0;
    for (let i = 1; i < p.length - 1; i++) {
      const d = len ? Math.abs((p[i][0] - a[0]) * dy - (p[i][1] - a[1]) * dx) / len : Math.hypot(p[i][0] - a[0], p[i][1] - a[1]);
      if (d > far) { far = d; at = i; }
    }
    if (far <= tolerance) return [a, b];
    return simpler(p.slice(0, at + 1), tolerance).slice(0, -1).concat(simpler(p.slice(at), tolerance));
  }
  function pack(strokes) {
    let out = strokes, tolerance = 1.2;
    do { out = strokes.map(s => simpler(s, tolerance)); tolerance *= 1.5; }
    while (out.reduce((n, s) => n + s.length, 0) > MOST && tolerance < 60);
    return out.map(s => s.map(([x, y]) => {
      const n = Math.max(0, Math.min(511, Math.round(x))) * 512 + Math.max(0, Math.min(511, Math.round(y)));
      return ABC[n >> 12 & 63] + ABC[n >> 6 & 63] + ABC[n & 63];
    }).join('')).join('.');
  }
  function unpack(text) {
    if (!/^[\w.-]{3,1200}$/.test(text || '')) return [];
    return text.split('.').map(s => (s.match(/.{3}/g) || []).map(c => {
      const n = ABC.indexOf(c[0]) * 4096 + ABC.indexOf(c[1]) * 64 + ABC.indexOf(c[2]);
      return [n >> 9, n & 511];
    })).filter(s => s.length);
  }
  /* curves through the points; `to` is anything with moveTo and quadraticCurveTo */
  function ink(to, strokes, k, ox, oy) {
    const X = v => (ox || 0) + v * k, Y = v => (oy || 0) + v * k;
    for (const s of strokes) {
      to.moveTo(X(s[0][0]), Y(s[0][1]));
      if (s.length === 1) { to.lineTo(X(s[0][0]) + 0.1, Y(s[0][1])); continue; }
      for (let i = 1; i < s.length - 1; i++) {
        to.quadraticCurveTo(X(s[i][0]), Y(s[i][1]), X((s[i][0] + s[i + 1][0]) / 2), Y((s[i][1] + s[i + 1][1]) / 2));
      }
      const e = s[s.length - 1];
      to.lineTo(X(e[0]), Y(e[1]));
    }
  }
  function bounds(strokes) {
    const all = strokes.flat(), xs = all.map(p => p[0]), ys = all.map(p => p[1]);
    const x = Math.min(...xs) - 5, y = Math.min(...ys) - 5;
    return { x, y, w: Math.max(...xs) + 5 - x, h: Math.max(...ys) + 5 - y };
  }
  function svg(strokes, label) {
    const d = [], b = bounds(strokes), f = v => +v.toFixed(1);
    ink({
      moveTo: (x, y) => d.push(`M${f(x)} ${f(y)}`), lineTo: (x, y) => d.push(`L${f(x)} ${f(y)}`),
      quadraticCurveTo: (a, c, x, y) => d.push(`Q${f(a)} ${f(c)} ${f(x)} ${f(y)}`)
    }, strokes, 1);
    const n = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    n.setAttribute('viewBox', `${b.x} ${b.y} ${b.w} ${b.h}`);
    n.setAttribute('role', 'img');
    n.setAttribute('aria-label', label);
    n.style.width = Math.min(100, b.w / PAD.w * 100) + '%';
    const p = document.createElementNS(n.namespaceURI, 'path');
    p.setAttribute('d', d.join(''));
    n.appendChild(p);
    return n;
  }

  /* ---------- a short run of soft plucked notes as the flowers open ---------- */
  function chime() {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    try {
      const ac = new A(), out = ac.createGain();
      out.gain.value = 0.16;
      out.connect(ac.destination);
      [293.7, 370, 440, 587.3, 740, 880, 1174.7].forEach((hz, i) => {
        const at = ac.currentTime + 0.05 + i * 0.13;
        [[1, 1], [2, 0.28], [3, 0.1]].forEach(([times, loud]) => {
          const o = ac.createOscillator(), g = ac.createGain();
          o.type = 'sine'; o.frequency.value = hz * times;
          g.gain.setValueAtTime(0, at);
          g.gain.linearRampToValueAtTime(loud, at + 0.012);
          g.gain.exponentialRampToValueAtTime(0.001, at + 1.9 / times);
          o.connect(g); g.connect(out);
          o.start(at); o.stop(at + 2);
        });
      });
      setTimeout(() => ac.close(), 4000);
    } catch (e) { /* no sound, the flowers still open */ }
  }

  window.Cards = { OCCASIONS, HANDS, PAD, pack, unpack, ink, bounds, svg, chime };
})();
