/* Message card for the flower pages.
   Adds a small card in the corner. The text on it is editable.
   The text is also kept in the page link, so a shared link
   opens with the same message on the card.
   Save image draws the flower canvas with the card on it. */
(function () {
  const css = `
  #card, #card * { box-sizing: border-box; }
  #card {
    position: fixed; top: 16px; right: 16px; z-index: 12;
    width: min(250px, calc(100vw - 32px));
    max-height: 46vh; overflow: auto;
    padding: 20px 22px 16px;
    border-radius: 16px;
    background: linear-gradient(158deg, #ffffff 0%, #fff7ec 52%, #f1e4d2 100%);
    color: #3b2c26;
    box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(255,255,255,0.55) inset;
    transform: rotate(-1.2deg);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    text-align: left;
  }
  #card .to {
    font-size: 10px; font-weight: 700; letter-spacing: 0.22em;
    text-transform: uppercase; color: #a3705a;
  }
  #card .to [contenteditable] {
    display: inline-block; min-width: 34px;
    border-bottom: 1px solid rgba(163, 112, 90, 0.35);
  }
  #card .msg {
    margin: 10px 0 14px;
    font: italic 400 15px/1.75 Georgia, "Times New Roman", serif;
    color: #3b2c26;
    white-space: pre-wrap; word-break: break-word; overflow-wrap: anywhere;
    min-height: 24px;
  }
  #card .from {
    font: italic 12px/1.4 Georgia, serif; color: #8a6b5c;
    text-align: right; border-top: 1px solid rgba(163, 112, 90, 0.25);
    padding-top: 9px; margin-top: 6px;
  }
  #card [contenteditable] {
    outline: none; border-radius: 6px; cursor: text;
    transition: background 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease;
  }
  #card [contenteditable]:hover { background: rgba(163, 112, 90, 0.08); }
  #card [contenteditable]:focus { background: rgba(163, 112, 90, 0.12); box-shadow: 0 0 0 1px rgba(163, 112, 90, 0.3); }
  #cardMsg:empty:before { content: attr(data-ph); opacity: 0.45; }
  #cardFrom { display: inline-block; min-width: 54px; text-align: left; }
  #cardFrom:empty:before { content: attr(data-ph); opacity: 0.45; }
  #card .row { margin-top: 9px; display: flex; gap: 6px; justify-content: flex-end; }
  #card .row button {
    padding: 4px 10px;
    border: 1px solid rgba(163, 112, 90, 0.35); border-radius: 999px;
    background: rgba(163, 112, 90, 0.08); color: #8a6b5c;
    font: 500 10.5px/1 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    cursor: pointer; transition: all 0.15s ease;
  }
  #card .row button:hover { color: #3b2c26; background: rgba(163, 112, 90, 0.18); }

  @media (max-width: 720px), (max-height: 620px) {
    #card {
      top: 44px; right: 10px;
      width: min(210px, calc(100vw - 20px));
      padding: 12px 14px 10px;
      max-height: 34vh;
    }
    #card .msg { font-size: 12px; margin: 6px 0 8px; }
    #card .from { font-size: 11px; }
    #card .row button { font-size: 10px; padding: 3px 8px; }
  }
  `;

  const style = document.createElement('style');
  style.id = 'card-style';
  style.textContent = css;
  document.head.appendChild(style);

  const card = document.createElement('div');
  card.id = 'card';
  card.title = 'Click the text on the card to edit it';
  card.innerHTML =
    '<div class="to">For <span id="cardName" contenteditable="true" spellcheck="false" title="Type the name of the person you send to">you</span></div>' +
    '<div class="msg" id="cardMsg" contenteditable="true" spellcheck="false" data-ph="Write your message here."></div>' +
    '<div class="from">with love<span id="cardFrom" contenteditable="true" spellcheck="false" data-ph=", your name"></span></div>' +
    '<div class="row"><button id="cardSave" type="button">Save image</button><button id="cardCopy" type="button">Copy link</button></div>';
  document.body.appendChild(card);

  const name = card.querySelector('#cardName');
  const msg = card.querySelector('#cardMsg');
  const from = card.querySelector('#cardFrom');
  const copyBtn = card.querySelector('#cardCopy');
  const saveBtn = card.querySelector('#cardSave');

  // Load from the page link
  try {
    const p = new URLSearchParams(location.hash.replace(/^#/, ''));
    const to = p.get('to');
    const frm = p.get('from');
    const m = p.get('m');
    if (to) name.textContent = to;
    if (frm) from.textContent = ', ' + frm;
    if (m) msg.textContent = m;
  } catch (e) { /* ignore */ }

  let saveTimer = null;
  function writeHash() {
    const toVal = name.textContent.trim();
    const fromVal = from.textContent.replace(/^[\s,]+/, '').replace(/\s+/g, ' ').trim();
    const mVal = msg.textContent.replace(/\n+$/g, '').trim();
    const p = new URLSearchParams();
    if (toVal && toVal !== 'you') p.set('to', toVal);
    if (fromVal) p.set('from', fromVal);
    if (mVal) p.set('m', mVal);
    const hash = p.toString();
    try {
      history.replaceState(null, '', location.pathname + location.search + (hash ? '#' + hash : ''));
    } catch (e) { /* file:// */ }
  }
  function scheduleSave() { clearTimeout(saveTimer); saveTimer = setTimeout(writeHash, 300); }

  // select the name on focus, so typing replaces "you" at once
  name.addEventListener('focus', function () {
    try {
      const range = document.createRange();
      range.selectNodeContents(name);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    } catch (e) { /* ignore */ }
  });

  name.addEventListener('input', scheduleSave);
  msg.addEventListener('input', scheduleSave);
  from.addEventListener('input', scheduleSave);

  name.addEventListener('blur', function () {
    if (!name.textContent.trim()) name.textContent = 'you';
    writeHash();
  });
  from.addEventListener('blur', function () {
    const text = from.textContent.replace(/^[\s,]+/, '').replace(/\s+/g, ' ').trim();
    from.textContent = text ? ', ' + text : '';
    writeHash();
  });
  msg.addEventListener('blur', writeHash);
  msg.addEventListener('paste', function (e) {
    e.preventDefault();
    const text = (e.clipboardData || window.clipboardData).getData('text/plain');
    document.execCommand('insertText', false, text);
  });

  copyBtn.addEventListener('click', async function () {
    writeHash();
    const url = location.href;
    let ok = false;
    try { await navigator.clipboard.writeText(url); ok = true; } catch (e) { ok = false; }
    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = url; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        document.execCommand('copy'); document.body.removeChild(ta); ok = true;
      } catch (e) { ok = false; }
    }
    copyBtn.textContent = ok ? 'Copied' : 'Copy failed';
    setTimeout(function () { copyBtn.textContent = 'Copy link'; }, 1400);
  });

  function saveImage() {
    CardDraw.save(document.getElementById('gl'), {
      name: name.textContent,
      from: from.textContent,
      msg: msg.textContent,
      placeholder: 'Write your message here.',
      prefix: 'card',
      onError: function (text) { flash(saveBtn, text); },
      onSaved: function () { flash(saveBtn, 'Saved'); }
    });
  }

  function flash(btn, text) {
    btn.textContent = text;
    setTimeout(function () { btn.textContent = btn === saveBtn ? 'Save image' : 'Copy link'; }, 1400);
  }

  saveBtn.addEventListener('click', saveImage);
})();
