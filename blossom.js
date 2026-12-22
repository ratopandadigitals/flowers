/* Flower-shaped outlines for clip-path. Every shape has the same number of
   points, so CSS can morph one into another. */
(function () {
  const N = 240, TAU = Math.PI * 2;
  function pt(x, y) { return (50 + x).toFixed(2) + '% ' + (50 + y).toFixed(2) + '%'; }

  /* petals: how many. depth: how deep the gaps are. sharp: pointed like a lily.
     size: 1 is open, near 0 is a bud. turn: rotation in radians. */
  function blossom(petals, o) {
    o = o || {};
    const depth = o.depth || 0.17, size = o.size === undefined ? 1 : o.size, turn = o.turn || 0;
    const out = [];
    for (let i = 0; i < N; i++) {
      const a = i / N * TAU;
      const w = Math.abs(Math.cos(a * petals / 2));
      const r = 48.5 * size * (1 - depth + depth * (o.sharp ? Math.pow(w, 1.5) : Math.pow(w, 0.6)));
      out.push(pt(Math.sin(a + turn) * r, -Math.cos(a + turn) * r));
    }
    return 'polygon(' + out.join(',') + ')';
  }

  function heart(size) {
    const out = [];
    for (let i = 0; i < N; i++) {
      const t = i / N * TAU;
      const x = 16 * Math.pow(Math.sin(t), 3);
      const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      out.push(pt(x * 3 * size, -(y + 2.5) * 3.2 * size));
    }
    return 'polygon(' + out.join(',') + ')';
  }

  const SHAPES = {
    'bouquet': o => blossom(8, o),
    'botanical-point-lines': o => blossom(6, Object.assign({ depth: 0.2, sharp: true }, o)),
    'tulip': o => blossom(5, Object.assign({ depth: 0.2 }, o)),
    'pinkblue': o => blossom(6, Object.assign({ depth: 0.22, sharp: true }, o)),
    'sunset-bouquet': o => blossom(12, Object.assign({ depth: 0.1 }, o)),
    'love-heart': o => heart(o && o.size !== undefined ? o.size : 1)
  };
  /* Colours for loose blossoms, without the one the page itself has now. */
  const COLOURS = ['#ff6aa9', '#ffc531', '#2346f0', '#ff8447', '#8ed35f', '#ffb8d2'];
  function colours() {
    const d = document.documentElement.dataset;
    const ground = { 'botanical-point-lines': 4, 'tulip': 1, 'pinkblue': 2, 'sunset-bouquet': 3, 'love-heart': 5,
      'bouquet': { rose: 0, gold: 1, plum: 2 }[d.ribbon || 'rose'] }[d.scene];
    return COLOURS.map((c, i) => i === ground ? '#ffffff' : c);
  }
  window.Blossom = { colours: colours, blossom: blossom, shape: (scene, o) => (SHAPES[scene] || SHAPES.bouquet)(o) };
})();
