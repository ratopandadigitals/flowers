/* Drawing styles, for every flower.
   A scene builds a cloud of coloured points. The same cloud can be drawn as
   points, as fine flowing lines, as large round dots or as glowing threads.
   The scene calls Look.draw where it would have drawn its points. */
(function () {
  const LABELS = { classic: 'Classic', lines: 'Fine lines', dots: 'Dots', glow: 'Glow' };
  const STRIDE = 11; // position 3, colour 3, direction 3, seed, tip
  const asked = new URLSearchParams(location.hash.slice(1)).get('s');
  let mode = LABELS[asked] ? asked : 'classic';
  const listeners = [];

  /* Lines that follow the petals. From a point, step to the neighbour whose
     colour is closest and that lies ahead. Colour changes across a petal more
     than along it, so the steps run from the base to the tip. */
  function lines(src, from, to, most) {
    const n = to - from;
    if (n < 2) return new Float32Array(0);
    const cell = 0.055, size = 1 << 17, mask = size - 1;
    const head = new Int32Array(size).fill(-1), next = new Int32Array(n);
    const slot = (x, y, z) => ((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) & mask;
    const at = i => (from + i) * STRIDE;
    for (let i = 0; i < n; i++) {
      const o = at(i), k = slot(Math.floor(src[o] / cell), Math.floor(src[o + 1] / cell), Math.floor(src[o + 2] / cell));
      next[i] = head[k]; head[k] = i;
    }
    const out = [], STEPS = 5;
    const every = Math.max(1, n * STEPS / most);
    for (let s = 0; s < n; s += every) {
      let i = s | 0, dx = 0, dy = 0, dz = 0;
      const seed = src[at(i) + 9];
      for (let step = 0; step < STEPS; step++) {
        const o = at(i), x = src[o], y = src[o + 1], z = src[o + 2], r = src[o + 3], g = src[o + 4], b = src[o + 5];
        const light = r + g + b + 0.05;
        const cx = Math.floor(x / cell), cy = Math.floor(y / cell), cz = Math.floor(z / cell);
        let best = -1, bestScore = 1e9, seen = 0;
        for (let q = 0; q < 27 && seen < 90; q++) {
          let j = head[slot(cx + q % 3 - 1, cy + (q / 3 | 0) % 3 - 1, cz + (q / 9 | 0) - 1)];
          for (let c = 0; j >= 0 && c < 12; j = next[j], c++) {
            if (j === i) continue;
            const p = at(j), ex = src[p] - x, ey = src[p + 1] - y, ez = src[p + 2] - z;
            const d = Math.sqrt(ex * ex + ey * ey + ez * ez);
            if (d < 0.018 || d > 0.085) continue;
            seen++;
            const l2 = src[p + 3] + src[p + 4] + src[p + 5] + 0.05;
            let score = Math.abs(r / light - src[p + 3] / l2) + Math.abs(g / light - src[p + 4] / l2) + Math.abs(b / light - src[p + 5] / l2)
              + 0.12 * Math.abs(light - l2);
            if (step) {
              const ahead = (ex * dx + ey * dy + ez * dz) / d;
              if (ahead < 0.72) continue;
              score += (1 - ahead) * 0.6;
            }
            if (score < bestScore) { bestScore = score; best = j; }
          }
        }
        if (best < 0) break;
        const p = at(best);
        let ex = src[p] - x, ey = src[p + 1] - y, ez = src[p + 2] - z;
        const d = Math.sqrt(ex * ex + ey * ey + ez * ez) || 1;
        dx = ex / d; dy = ey / d; dz = ez / d;
        out.push(x, y, z, Math.min(1, r * 1.3), Math.min(1, g * 1.3), Math.min(1, b * 1.3), 0, 0, 0, seed, 0,
          src[p], src[p + 1], src[p + 2], Math.min(1, src[p + 3] * 1.3), Math.min(1, src[p + 4] * 1.3), Math.min(1, src[p + 5] * 1.3), 0, 0, 0, seed, 0);
        i = best;
      }
    }
    return new Float32Array(out);
  }

  /* fewer, larger points */
  function dots(src, from, to, every) {
    const out = new Float32Array(Math.floor((to - from) / every) * STRIDE);
    for (let i = 0, o = 0; o < out.length; i++) {
      const a = (from + Math.floor(i * every)) * STRIDE;
      for (let k = 0; k < STRIDE; k++) out[o++] = src[a + k];
    }
    return out;
  }

  function buffer(gl, data) {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return { b, n: data.length / STRIDE };
  }

  /* o: the scene's own point buffer. src: the numbers in it. bind: its bind function.
     U: its uniforms. split and part let the builder draw its newest flower apart. */
  function draw(gl, o, src, bind, U, split, part) {
    const cut = split === undefined ? o.n : split;
    const two = (mode_, x) => {
      if (part) part(0);
      gl.drawArrays(mode_, 0, x.first);
      if (x.n > x.first) { if (part) part(1); gl.drawArrays(mode_, x.first, x.n - x.first); }
    };
    if (mode === 'classic') { bind(o); two(gl.POINTS, { n: o.n, first: cut }); return; }

    if (!o.made || o.made.src !== src || o.made.mode !== mode || o.made.count !== o.n || o.made.cut !== cut) {
      if (o.made) gl.deleteBuffer(o.made.b);
      let a, b;
      if (mode === 'dots') {
        const every = Math.max(3, o.n / 26000);
        a = dots(src, 0, cut, every); b = dots(src, cut, o.n, every);
      } else {
        const most = (mode === 'glow' ? 55000 : 130000) * (part ? 0.6 : 1);
        a = lines(src, 0, cut, most * cut / o.n); b = lines(src, cut, o.n, most * (o.n - cut) / o.n);
      }
      const all = new Float32Array(a.length + b.length);
      all.set(a); all.set(b, a.length);
      o.made = Object.assign(buffer(gl, all), { src, mode, cut, count: o.n, first: a.length / STRIDE });
    }
    if (mode === 'dots') {
      const ps = gl.getUniform(gl.getParameter(gl.CURRENT_PROGRAM), U.uPs);
      gl.uniform1f(U.uPs, ps * 3.1); gl.uniform1f(U.uRound, 1);
      bind(o.made); two(gl.POINTS, o.made);
      gl.uniform1f(U.uPs, ps); gl.uniform1f(U.uRound, 0);
    } else if (mode === 'lines') {
      // the points themselves stay unseen, but hide the lines behind them
      gl.colorMask(false, false, false, false);
      bind(o); two(gl.POINTS, { n: o.n, first: cut });
      gl.colorMask(true, true, true, true);
      gl.uniform1f(U.uBias, 0.006);
      bind(o.made); two(gl.LINES, o.made);
      gl.uniform1f(U.uBias, 0);
    } else {
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.depthMask(false); gl.disable(gl.DEPTH_TEST);
      gl.uniform1f(U.uAlpha, 0.34);
      bind(o.made); two(gl.LINES, o.made);
      gl.uniform1f(U.uAlpha, 1);
      gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true);
    }
  }

  window.Look = {
    labels: LABELS, draw,
    get mode() { return mode; },
    get hair() { return mode !== 'dots'; }, // dots are drawn without the fine hairs
    set(m) { mode = LABELS[m] ? m : 'classic'; listeners.forEach(f => f(mode)); if (window.Card) Card.changed(); },
    onChange(f) { listeners.push(f); },
    /* a row of buttons for the page to place where it likes */
    buttons(keys) {
      const row = document.createElement('div');
      row.className = 'styles';
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', 'Drawing style');
      const sync = () => [...row.children].forEach(b => {
        b.classList.toggle('active', b.dataset.look === mode);
        b.setAttribute('aria-pressed', b.dataset.look === mode);
      });
      for (const k of keys || Object.keys(LABELS)) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'pill'; b.dataset.look = k; b.textContent = LABELS[k];
        b.addEventListener('click', () => Look.set(k));
        row.appendChild(b);
      }
      listeners.push(sync); sync();
      return row;
    }
  };
})();
