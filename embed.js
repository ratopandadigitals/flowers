/* Flowers-only mode, used by the slideshow on the landing page.
   Open any scene as page.html?embed and it shows just the flowers:
   no card, no buttons, and the page around it keeps its own scrolling.
   Load this in <head>, before the scene's own scripts. */
(function () {
  if (!new URLSearchParams(location.search).has('embed')) return;
  const root = document.documentElement;
  root.classList.add('embed');

  const style = document.createElement('style');
  style.textContent =
    '.embed body > *:not(canvas) { display: none !important; }' +
    '.embed canvas { touch-action: pan-y !important; }';
  document.head.appendChild(style);

  // This runs before the scenes add their listeners, so these keys and
  // wheel turns never reach them and go to the landing page instead.
  for (const type of ['wheel', 'keydown', 'touchstart', 'touchmove']) {
    window.addEventListener(type, e => e.stopImmediatePropagation(), { capture: true, passive: true });
  }

  const tell = msg => { if (parent !== window) parent.postMessage(msg, '*'); };
  tell('scene-here');
  window.addEventListener('pointerdown', () => tell('scene-touched'), true);
  // a finger that starts to scroll the page also ends the drag
  window.addEventListener('pointercancel', () => {
    window.dispatchEvent(new PointerEvent('pointerup', { clientX: -1, clientY: -1 }));
  });

  // Stop drawing while the frame is scrolled out of view.
  const raf = window.requestAnimationFrame.bind(window);
  let visible = true, held = [];
  window.requestAnimationFrame = cb => visible ? raf(cb) : (held.push(cb), 0);
  document.addEventListener('DOMContentLoaded', () => {
    const cv = document.querySelector('canvas');
    if (!cv || !('IntersectionObserver' in window)) return;
    new IntersectionObserver(es => {
      visible = es[es.length - 1].isIntersecting;
      if (visible) { const run = held; held = []; run.forEach(cb => raf(cb)); }
    }).observe(cv);
  });

  // Say when the first frames are on screen.
  window.addEventListener('load', () => setTimeout(() => {
    let n = 4, told = false;
    const ready = () => { if (!told) { told = true; tell('scene-ready'); } };
    const step = () => { if (--n) raf(step); else ready(); };
    raf(step);
    setTimeout(ready, 1500); // browsers may hold back frames that are off screen
  }, 120));
})();
