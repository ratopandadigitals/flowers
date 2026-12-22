/* Where the flowers go. The tools and the card take part of the window, and
   every scene asks here how much is left instead of using the whole window.
   Load it in <head>, so it runs before the scenes measure themselves. */
(function () {
  const root = document.documentElement;
  const embed = root.classList.contains('embed');
  const full = () => ({ x: 0, y: 0, w: innerWidth, h: innerHeight });

  function measure() {
    if (embed) return full();
    const spot = document.getElementById('window'); // a card someone was sent
    if (spot) {
      const r = spot.getBoundingClientRect();
      return { x: r.left, y: r.top, w: r.width, h: r.height };
    }
    const side = document.getElementById('side');
    if (!side || side.hidden) return full();
    return innerWidth > 820
      ? { x: 0, y: 0, w: side.offsetLeft, h: innerHeight }
      : { x: 0, y: 0, w: innerWidth, h: side.offsetTop };
  }

  let box = full();
  function update() {
    if (Stage.force) { box = { x: box.x, y: box.y, w: Stage.force, h: Stage.force }; return; }
    box = measure();
    box.w = Math.max(120, Math.round(box.w)); box.h = Math.max(120, Math.round(box.h));
    for (const k of ['x', 'y', 'w', 'h']) root.style.setProperty('--stage-' + k, box[k] + 'px');
  }

  const Stage = window.Stage = {
    force: 0, // a square size, set for a moment while a picture is taken
    get w() { return box.w; }, get h() { return box.h; },
    get x() { return box.x; }, get y() { return box.y; },
    refresh() { dispatchEvent(new Event('resize')); },
    // measure again whenever this element changes size
    follow(node) {
      let was = '';
      new ResizeObserver(() => {
        const now = JSON.stringify(measure());
        if (now !== was && !Stage.force) { was = now; Stage.refresh(); }
      }).observe(node);
    }
  };
  addEventListener('resize', update);
  update();
})();
