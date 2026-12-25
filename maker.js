/* Who made the site, the visit people make before they get their link, and
   the visitor count. Change the settings here. */
(function () {
  const Maker = window.Maker = {
    name: 'Rato Panda Digitals',
    url: 'https://www.ratopandadigitals.com.np/?utm_source=bloomera',
    momo: 'https://buymemomo.com/ratopandadigitals', // donations. Empty hides the link on finished cards.
    wait: 30,  // seconds before the link is ready. 0 turns the visit off.
    stats: 'bloomera'  // your GoatCounter code: "abc" for abc.goatcounter.com. Empty is off.
  };

  /* ---------- the visit ----------
     The start time is kept until the tab closes, so coming back, reloading or
     changing the card does not start the wait again. */
  let start = 0;
  try { start = +sessionStorage.getItem('visit') || 0; } catch (e) { /* private mode */ }
  Maker.begin = () => {
    if (start) return;
    start = Date.now();
    try { sessionStorage.setItem('visit', start); } catch (e) { /* private mode */ }
  };
  Maker.left = () => !Maker.wait ? 0 : !start ? Maker.wait
    : Math.min(Maker.wait, Math.max(0, Math.ceil(Maker.wait - (Date.now() - start) / 1000)));
  Maker.begun = () => !!start;

  /* ---------- the visitor count ----------
     Sends the page's file name and what was pressed, and nothing else. The part
     of the address after # holds the card, so it never leaves the browser, and
     neither does the page title, which can have a name in it. */
  const page = location.pathname.split('/').pop().replace(/\.html$/, '') || 'index';
  const quiet = !Maker.stats || new URLSearchParams(location.search).has('embed') || !/^https?:$/.test(location.protocol)
    || /^(localhost|127\.|10\.|192\.168\.|\[::1\])/.test(location.hostname);
  Maker.count = (what, event) => {
    if (quiet) return;
    let from = '';
    try { const r = new URL(document.referrer); if (r.host !== location.host) from = r.origin; } catch (e) { /* came directly */ }
    const p = new URLSearchParams({ p: event ? what : '/' + what, t: what, r: from, e: !!event, s: screen.width, rnd: Math.random().toString(36).slice(2, 7) });
    new Image().src = 'https://' + Maker.stats + '.goatcounter.com/count?' + p;
  };
  document.addEventListener('click', e => { if (e.target.closest('a.momo')) Maker.count('momo', true); });
  const link = new URLSearchParams(location.hash.slice(1));
  const sent = link.get('e') !== '1' && ['to', 'from', 'm', 'g', 'b'].some(k => link.has(k));
  Maker.count(page + (sent ? '/sent' : ''));
})();
