/* English and Nepali. The pages are written in English. With Nepali chosen,
   text that has an entry in NE is swapped, also when a script adds it later.
   T('...') gives the text for scripts that need it, with {n} filled in. */
(function () {
  const NE = {};
  let store = '';
  try { store = localStorage.getItem('lang') || ''; } catch (e) { /* private mode */ }
  const asked = new URLSearchParams(location.hash.slice(1)).get('l');
  const lang = (asked || store) === 'ne' ? 'ne' : 'en';

  const T = (text, fill) => {
    let out = lang === 'ne' && NE[text] || text;
    for (const k in fill || {}) out = out.replace('{' + k + '}', fill[k]);
    return out;
  };
  const ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
  function swap(node) {
    if (node.nodeType === 3) {
      const raw = node.nodeValue, key = raw.trim().replace(/\s+/g, ' ');
      if (NE[key]) node.nodeValue = raw.replace(raw.trim(), NE[key]);
      return;
    }
    if (node.nodeType !== 1 || /^(SCRIPT|STYLE|TEXTAREA)$/.test(node.tagName) && !node.placeholder || node.closest('[data-own]')) return;
    for (const a of ATTRS) { const v = node.getAttribute(a); if (v && NE[v]) node.setAttribute(a, NE[v]); }
    node.childNodes.forEach(swap);
  }
  window.Lang = {
    now: lang, add: more => Object.assign(NE, more),
    choose(l) {
      try { localStorage.setItem('lang', l); } catch (e) { /* private mode */ }
      const h = location.hash.replace(/([#&])l=\w+&?/, '$1');
      history.replaceState(null, '', location.pathname + location.search + (h.length > 1 ? h : ''));
      location.reload();
    },
    date: d => d.toLocaleDateString(lang === 'ne' ? 'ne-NP' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  };
  window.T = T;
  if (lang === 'en') return;
  document.documentElement.lang = 'ne';
  document.addEventListener('DOMContentLoaded', () => {
    if (NE[document.title]) document.title = NE[document.title];
    swap(document.body);
    new MutationObserver(list => list.forEach(m => {
      if (m.type === 'childList') m.addedNodes.forEach(swap);
      else if (m.type === 'characterData') swap(m.target);
      else { const v = m.target.getAttribute(m.attributeName); if (NE[v]) m.target.setAttribute(m.attributeName, NE[v]); }
    })).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  });
})();
