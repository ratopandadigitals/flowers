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
    const pad = 24 * k;
    const cw = 300 * k;
    const x = w - cw - 36 * k;
    const y = 36 * k;
    const nameRaw = (text.name || '').trim() || 'you';
    const name = nameRaw.toUpperCase();
    const fromRaw = (text.from || '').replace(/^[\s,]+/, '').trim();
    const msg = String(text.msg || '').trim();
    const fs = 16 * k;

    g.font = 'italic 400 ' + fs + 'px Georgia, "Times New Roman", serif';
    const lines = wrapText(g, msg || text.placeholder || '', cw - pad * 2);
    const ch = pad * 2 + 96 * k + lines.length * fs * 1.7;

    g.save();
    g.shadowColor = 'rgba(0,0,0,0.55)';
    g.shadowBlur = 34 * k;
    g.shadowOffsetY = 14 * k;
    const grad = g.createLinearGradient(x, y, x + cw, y + ch);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.52, '#fff7ec');
    grad.addColorStop(1, '#f1e4d2');
    g.fillStyle = grad;
    roundRect(g, x, y, cw, ch, 16 * k);
    g.fill();
    /* crisp inner white border for depth */
    g.save();
    g.beginPath();
    roundRect(g, x + 1.5 * k, y + 1.5 * k, cw - 3 * k, ch - 3 * k, 15 * k);
    g.clip();
    g.clearRect(x + 1.5 * k, y + 1.5 * k, cw - 3 * k, ch - 3 * k);
    g.restore();
    g.strokeStyle = 'rgba(255,255,255,0.7)';
    g.lineWidth = 1.5 * k;
    g.beginPath();
    roundRect(g, x + 1.5 * k, y + 1.5 * k, cw - 3 * k, ch - 3 * k, 15 * k);
    g.stroke();
    g.restore();

    g.fillStyle = '#a3705a';
    g.font = '700 ' + (11 * k) + 'px -apple-system, "Segoe UI", Roboto, sans-serif';
    g.fillText('FOR ' + name, x + pad, y + pad + 11 * k);

    g.fillStyle = msg ? '#3b2c26' : 'rgba(59,44,38,0.45)';
    g.font = 'italic 400 ' + fs + 'px Georgia, "Times New Roman", serif';
    lines.forEach(function (ln, i) { g.fillText(ln, x + pad, y + pad + 42 * k + i * fs * 1.7); });

    const fy = y + ch - 14 * k;
    g.strokeStyle = 'rgba(163,112,90,0.25)';
    g.lineWidth = Math.max(1, k);
    g.beginPath();
    g.moveTo(x + pad, fy - 16 * k);
    g.lineTo(x + cw - pad, fy - 16 * k);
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
