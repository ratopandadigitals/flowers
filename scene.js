/* Shared by the scene pages: the bottom row of controls, the hint, and the
   details screen readers need. Load it last on the page. */
(function () {
  if (document.documentElement.classList.contains('embed')) return;
  const scene = document.documentElement.dataset.scene;
  const touch = matchMedia('(pointer: coarse)').matches;
  const canvas = document.querySelector('canvas');
  canvas.setAttribute('role', 'img');

  const home = document.getElementById('home');
  home.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4 6.5 10l6 6"/></svg>Bloomline';
  home.setAttribute('aria-label', 'Back to Bloomline');

  // chosen buttons say so to screen readers too
  const sync = el => el.setAttribute('aria-pressed', el.classList.contains('active'));
  document.querySelectorAll('.pill').forEach(el => {
    if (el.id === 'btnLand' || el.id === 'btnScatter') return;
    sync(el);
    new MutationObserver(() => sync(el)).observe(el, { attributes: true, attributeFilter: ['class'] });
  });

  if (scene === 'bouquet') return; // the builder has its own tools

  const HINTS = {
    'pinkblue': touch ? 'Drag to turn. Tap to call the butterflies.' : 'Drag to turn, scroll to zoom. Click to call the butterflies.',
    'sunset-bouquet': ''
  };
  const words = scene in HINTS ? HINTS[scene] : touch ? 'Drag to turn' : 'Drag to turn, scroll to zoom';

  const dock = document.createElement('div');
  dock.id = 'dock';
  if (words) {
    const hint = document.createElement('p');
    hint.id = 'hint';
    hint.textContent = words;
    dock.appendChild(hint);
    // once someone has done it, the hint has done its job
    const gone = () => hint.classList.add('gone');
    canvas.addEventListener('pointerup', gone, { once: true });
    addEventListener('wheel', gone, { once: true, passive: true });
  }
  const row = document.createElement('div');
  dock.appendChild(row);

  const PAUSE = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 5v10M13 5v10"/></svg>';
  const PLAY = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 4.5v11l8.5-5.5z"/></svg>';
  // `paused`, `seconds` and `introT` belong to the scene's own script
  if (typeof paused !== 'undefined') {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'go icon';
    const draw = () => { b.innerHTML = paused ? PLAY : PAUSE; b.setAttribute('aria-label', paused ? 'Play' : 'Pause'); };
    b.addEventListener('click', () => { paused = !paused; draw(); });
    addEventListener('keydown', () => setTimeout(draw)); // the space bar pauses as well
    draw(); row.appendChild(b);

    const replay = typeof seconds !== 'undefined' ? () => { seconds = 0; }
      : typeof introT !== 'undefined' ? () => { introT = 0; } : null;
    if (replay) {
      const r = document.createElement('button');
      r.type = 'button'; r.className = 'go'; r.textContent = 'Play again';
      r.addEventListener('click', () => { replay(); paused = false; draw(); });
      row.appendChild(r);
    }
  }
  if (window.Look) {
    const looks = Look.buttons(scene === 'sunset-bouquet' ? ['classic', 'lines', 'dots'] : null);
    const styles = document.createElement('div');
    styles.appendChild(looks);
    dock.insertBefore(styles, row);
  }
  const own = document.getElementById('ui') || document.getElementById('hud');
  if (own) { own.className = 'scroll'; row.appendChild(own); }
  document.body.insertBefore(dock, document.getElementById('side'));
})();
