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
     Only seconds with the site on screen count. They are kept until the tab
     closes, so reloading or changing the card does not start the wait again. */
  let seen = 0;
  try { seen = +sessionStorage.getItem('seen') || 0; } catch (e) { /* private mode */ }
  Maker.spend = ms => {
    seen += ms;
    try { sessionStorage.setItem('seen', Math.round(seen)); } catch (e) { /* private mode */ }
  };
  Maker.left = () => Math.max(0, Math.ceil(Maker.wait - seen / 1000));
  Maker.begun = () => seen > 0;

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
  const link = Link.read();
  const sent = link.get('e') !== '1' && ['to', 'from', 'm', 'g', 'b'].some(k => link.has(k));
  Maker.count(page + (sent ? '/sent' : ''));
})();
