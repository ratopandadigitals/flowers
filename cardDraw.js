/* The finished picture: the flowers in their flower-shaped window on the
   scene's colour, with the card below. 1080 by 1350, which chats and photo
   printers both take without cropping. */
(function () {
  const W = 1080, H = 1350;
  const root = document.documentElement;
  const frames = n => new Promise(done => { const step = () => n-- > 0 ? requestAnimationFrame(step) : done(); step(); });

  function wrap(g, text, max) {
    const out = [];
    for (const para of String(text).split('\n')) {
      let line = '';
      for (let word of para.split(/\s+/).filter(Boolean)) {
        // a word wider than the card is broken
        while (g.measureText(word).width > max) {
          let n = word.length;
          while (n > 1 && g.measureText(word.slice(0, n)).width > max) n--;
          if (line) { out.push(line); line = ''; }
          out.push(word.slice(0, n)); word = word.slice(n);
        }
        const next = line ? line + ' ' + word : word;
        if (line && g.measureText(next).width > max) { out.push(line); line = word; } else line = next;
      }
      out.push(line);
    }
    return out;
  }

  /* trace a Blossom outline on a canvas */
  function trace(g, polygon, x, y, size) {
    g.beginPath();
    polygon.slice(8, -1).split(',').forEach((p, i) => {
      const [px, py] = p.trim().split(' ').map(parseFloat);
      g[i ? 'lineTo' : 'moveTo'](x + px / 100 * size, y + py / 100 * size);
    });
    g.closePath();
  }

  /* Scenes that draw themselves in, or turn, are put at their best moment.
     `seconds`, `introT`, `t` and `orbit` belong to the scene's own script. */
  function pose() {
    const name = root.dataset.scene;
    if (name === 'sunset-bouquet') {
      const was = seconds;
      seconds = 15; // fully drawn, light rays up
      return () => { seconds = was; };
    }
    if (name === 'love-heart') {
      const was = [introT, t];
      introT = Math.max(introT, 30);
      t = facing(t);
      return () => { introT = was[0]; t = was[1]; };
    }
    return () => {};
  }

  async function flowers(size) {
    const back = pose();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const shot = document.createElement('canvas');
    shot.width = shot.height = size;
    try {
      Stage.force = Math.ceil(size / dpr);
      Stage.refresh();
      await frames(3);
      const g = shot.getContext('2d');
      const layers = [...document.querySelectorAll('body > canvas')];
      layers.forEach(c => g.drawImage(c, 0, 0, size, size));
      if (root.dataset.scene === 'sunset-bouquet') { // its fine letters go dark when made smaller
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.75;
        g.drawImage(layers[0], 0, 0, size, size);
      }
    } finally {
      Stage.force = 0;
      Stage.refresh();
      back();
    }
    return shot;
  }

  async function make(words) {
    try {
      if (document.fonts) await Promise.all(['60px Shrikhand', '40px Mukta', '600 24px Mukta', '500 40px Caveat', '40px Kalam', '60px "Rozha One"'].map(f => document.fonts.load(f, 'Aअ')));
      const css = getComputedStyle(root);
      const colour = css.getPropertyValue('--c').trim(), on = css.getPropertyValue('--on').trim();
      const hand = Cards.HANDS[words.h] || Cards.HANDS.print;
      const DISPLAY = 'Shrikhand, "Rozha One", "Cooper Black", Georgia, serif', TEXT = hand.css;
      const px = Math.round(42 * hand.size), sign = Cards.unpack(words.g), box = sign.length && Cards.bounds(sign);
      const signH = box ? Math.min(110, 1.25 * box.h) : 0;
      const to = words.to.trim(), from = words.from.trim(), m = words.m.trim();
      const hasCard = !!(to || from || m || sign.length);

      const out = document.createElement('canvas');
      out.width = W; out.height = H;
      const g = out.getContext('2d');
      g.fillStyle = colour; g.fillRect(0, 0, W, H);

      // the card first, on paper only: its height decides how large the flowers can be
      const cw = 800, pad = 52, inner = cw - pad * 2, cx = (W - cw) / 2;
      g.font = '66px ' + DISPLAY;
      const top = wrap(g, T('For {n}', { n: to || T('you') }), inner);
      g.font = '50px ' + DISPLAY;
      const end = wrap(g, T('with love') + (from ? ', ' + from : ''), inner);
      g.font = px + 'px ' + TEXT;
      const body = m ? wrap(g, m, inner) : [];
      const ch = pad * 2 + top.length * 72 + body.length * 58 + (body.length ? 34 : 6) + end.length * 58 - 18 + signH;
      const cy = H - 112 - ch;

      const size = hasCard ? Math.min(1000, cy + 60) : 1000;
      const fx = (W - size) / 2, fy = hasCard ? Math.max(24, (cy + 90 - size) / 2) : 110;
      const shot = await flowers(size);
      g.save();
      trace(g, Blossom.shape(root.dataset.scene), fx, fy, size);
      g.fillStyle = '#000'; g.fill(); g.clip();
      g.drawImage(shot, fx, fy);
      g.restore();

      if (hasCard) {
        const COLOURS = Blossom.colours();
        [[0, 0.1, 170], [1, 0.02, 150], [1.01, 0.88, 190], [-0.01, 0.92, 180], [-0.03, 0.5, 130], [1.03, 0.46, 130]].forEach((b, i) => {
          const x = cx + b[0] * cw, y = cy + b[1] * ch, s = b[2];
          trace(g, Blossom.blossom(5 + i % 4, { depth: 0.24, turn: i }), x - s / 2, y - s / 2, s);
          g.fillStyle = COLOURS[i % COLOURS.length]; g.fill();
          g.beginPath(); g.arc(x, y, s * 0.13, 0, 7); g.fillStyle = '#000'; g.fill();
        });
        g.beginPath(); g.rect(cx, cy, cw, ch);
        g.fillStyle = '#fff'; g.fill();
        g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = '#000'; g.stroke();
        g.fillStyle = '#000';
        let y = cy + pad + 52;
        g.font = '66px ' + DISPLAY;
        top.forEach(l => { g.fillText(l, cx + pad, y); y += 72; });
        g.font = px + 'px ' + TEXT;
        body.forEach(l => { g.fillText(l, cx + pad, y); y += 58; });
        y += body.length ? 18 : 0;
        g.font = '50px ' + DISPLAY; g.textAlign = 'right';
        end.forEach(l => { g.fillText(l, cx + cw - pad, y); y += 58; });
        if (box) {
          const k = signH / box.h, left = cx + cw - pad - box.w * k;
          g.beginPath();
          Cards.ink(g, sign, k, left - box.x * k, y - 42 - box.y * k);
          g.lineWidth = 6; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#000'; g.stroke();
        }
      }
      g.textAlign = 'center'; g.fillStyle = on;
      g.font = '34px ' + DISPLAY;
      g.fillText('Bloomera', W / 2, H - 56);
      g.font = '600 24px Mukta, "Segoe UI", sans-serif';
      g.fillText(T('Made by') + ' ' + Maker.name, W / 2, H - 22);
      return await new Promise(r => out.toBlob(r, 'image/png'));
    } catch (e) {
      console.error(e);
      return null;
    }
  }

  const fileName = to => 'flowers' + (to && to.trim() ? '-for-' + to.trim().replace(/[^\p{L}\p{N}]+/gu, '-') : '') + '.png';
  function download(blob, to) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = fileName(to);
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  window.Poster = { make, download, fileName };
})();
