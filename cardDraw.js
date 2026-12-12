/* Card drawing for the saved image.
   bouquet.html and card.js both use this file.
   The card design lives here only, so the two images cannot drift apart. */
(function () {
  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  function wrapText(g, text, maxW) {
    const lines = [];
    for (const para of String(text).split('\n')) {
      if (!para.trim()) { lines.push(''); continue; }
      let line = '';
      for (const word of para.split(/\s+/).filter(Boolean)) {
        const test = line ? line + ' ' + word : word;
        if (line && g.measureText(test).width > maxW) { lines.push(line); line = word; }
        else line = test;
      }
      if (line) lines.push(line);
    }
    return lines.length ? lines : [''];
  }

  /* Draw the card on the top right of a 2D canvas that already holds the photo. */
  function paint(g, w, h, text) {
    const k = w / 900;
    const pad = 22 * k;
    const cw = 296 * k;
    const x = w - cw - 36 * k;
    const y = 34 * k;
    const nameRaw = (text.name || '').trim() || 'you';
    const name = nameRaw.toUpperCase();
    const fromRaw = (text.from || '').replace(/^[\s,]+/, '').trim();
    const msg = String(text.msg || '').trim();
    const fs = 15 * k;

    g.font = 'italic 400 ' + fs + 'px Georgia, "Times New Roman", serif';
    const lines = wrapText(g, msg || text.placeholder || '', cw - pad * 2);
    const ch = pad * 2 + 92 * k + lines.length * fs * 1.55;

    g.save();
    g.shadowColor = 'rgba(0,0,0,0.55)';
    g.shadowBlur = 30 * k;
    g.shadowOffsetY = 12 * k;
    const grad = g.createLinearGradient(x, y, x + cw, y + ch);
    grad.addColorStop(0, '#fffaf2');
    grad.addColorStop(1, '#f1e4d2');
    g.fillStyle = grad;
    roundRect(g, x, y, cw, ch, 14 * k);
    g.fill();
    g.restore();

    g.fillStyle = '#a3705a';
    g.font = '700 ' + (11 * k) + 'px -apple-system, "Segoe UI", Roboto, sans-serif';
    g.fillText('FOR ' + name, x + pad, y + pad + 10 * k);

    g.fillStyle = msg ? '#3b2c26' : 'rgba(59,44,38,0.45)';
    g.font = 'italic 400 ' + fs + 'px Georgia, "Times New Roman", serif';
    lines.forEach(function (ln, i) { g.fillText(ln, x + pad, y + pad + 40 * k + i * fs * 1.55); });

    const fy = y + ch - 16 * k;
    g.strokeStyle = 'rgba(163,112,90,0.25)';
    g.lineWidth = Math.max(1, k);
    g.beginPath();
    g.moveTo(x + pad, fy - 18 * k);
    g.lineTo(x + cw - pad, fy - 18 * k);
    g.stroke();
    g.fillStyle = '#8a6b5c';
    g.font = 'italic ' + (12 * k) + 'px Georgia, serif';
    g.textAlign = 'right';
    g.fillText('with love' + (fromRaw ? ', ' + fromRaw : ''), x + cw - pad, fy);
    g.textAlign = 'left';

    return nameRaw;
  }

  /* Make a PNG of the canvas with the card on it, then download it.
     opts: { name, from, msg, placeholder, prefix, onError, onSaved } */
  function save(src, opts) {
    const o = opts || {};
    if (!src) { if (o.onError) o.onError('No image'); return; }
    const w = src.width, h = src.height;
    const out = document.createElement('canvas');
    out.width = w; out.height = h;
    const g = out.getContext('2d');
    if (!g) { if (o.onError) o.onError('Save failed'); return; }
    g.fillStyle = '#000';
    g.fillRect(0, 0, w, h);
    g.drawImage(src, 0, 0);

    const nameRaw = paint(g, w, h, o);

    out.toBlob(function (blob) {
      if (!blob) { if (o.onError) o.onError('Save failed'); return; }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const safe = nameRaw.replace(/[^\w-]+/g, '_');
      a.href = url;
      a.download = (o.prefix || 'card') + '-' + safe + '.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
      if (o.onSaved) o.onSaved();
    }, 'image/png');
  }

  window.CardDraw = { roundRect: roundRect, wrapText: wrapText, paint: paint, save: save };
})();
