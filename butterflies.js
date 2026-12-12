/* Butterfly overlay for the flower pages.
   Draws light butterflies on a transparent canvas above the 3D scene.
   It never takes pointer events, so drag, zoom and clicks still work. */
(function () {
  if (window.__butterflyLayer) return;
  if (!document.body) return;
  window.__butterflyLayer = true;

  const TAU = Math.PI * 2;
  const cv = document.createElement('canvas');
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:6';
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');

  let W = 0, H = 0;
  function resize() {
    const d = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    cv.width = Math.round(W * d);
    cv.height = Math.round(H * d);
    ctx.setTransform(d, 0, 0, d, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  const rnd = (a, b) => a + Math.random() * (b - a);
  const PALETTE = [
    { wing: '255,192,222', body: '255,246,250' },
    { wing: '182,206,255', body: '240,246,255' },
    { wing: '255,216,156', body: '255,249,232' },
    { wing: '216,180,255', body: '249,240,255' },
    { wing: '172,240,224', body: '240,255,251' }
  ];

  const bugs = [];
  const COUNT = 8;
  for (let i = 0; i < COUNT; i++) {
    const p = PALETTE[i % PALETTE.length];
    bugs.push({
      cx: rnd(0.14, 0.86),
      cy: rnd(0.24, 0.74),
      ax: rnd(0.05, 0.2),
      ay: rnd(0.035, 0.12),
      w1: rnd(0.16, 0.4),
      w2: rnd(0.2, 0.46),
      p1: rnd(0, TAU),
      p2: rnd(0, TAU),
      flap: rnd(2.6, 4.6),
      fp: rnd(0, TAU),
      size: rnd(7, 14),
      tilt: rnd(-0.35, 0.35),
      wing: p.wing,
      body: p.body
    });
  }

  function wing(path) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(0.55 * path, -0.9, 1.6 * path, -0.78, 1.38 * path, 0.06);
    ctx.bezierCurveTo(1.16 * path, 0.88, 0.44 * path, 0.6, 0, 0);
    ctx.closePath();
    ctx.fill();
  }

  function draw(b, t) {
    const x = (b.cx + b.ax * Math.sin(t * b.w1 + b.p1)) * W;
    const y = (b.cy + b.ay * Math.sin(t * b.w2 + b.p2)) * H;
    const flap = 0.34 + 0.66 * Math.abs(Math.sin(t * b.flap + b.fp));
    const s = b.size;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(b.tilt + 0.22 * Math.sin(t * b.w2 + b.p2));
    ctx.scale(s * flap, s);

    ctx.fillStyle = 'rgba(' + b.wing + ',0.5)';
    wing(-1);
    wing(1);

    ctx.fillStyle = 'rgba(' + b.body + ',0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 0.05, 0.16, 0.7, 0, 0, TAU);
    ctx.fill();

    ctx.strokeStyle = 'rgba(' + b.body + ',0.75)';
    ctx.lineWidth = 0.16;
    ctx.beginPath();
    ctx.moveTo(0, -0.45);
    ctx.lineTo(0, 0.7);
    ctx.moveTo(0, -0.4);
    ctx.quadraticCurveTo(-0.32, -0.95, -0.6, -1.08);
    ctx.moveTo(0, -0.4);
    ctx.quadraticCurveTo(0.32, -0.95, 0.6, -1.08);
    ctx.stroke();

    ctx.restore();
  }

  function frame(now) {
    ctx.clearRect(0, 0, W, H);
    const t = now / 1000;
    for (let i = 0; i < bugs.length; i++) draw(bugs[i], t);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
