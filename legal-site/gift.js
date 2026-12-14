/* SURPRISE tee: free gift card maker. Runs entirely in the browser; nothing is sent anywhere. */
(function () {
  'use strict';
  var W = 1600, H = 900;
  var INK = '#141414';
  var THEMES = {
    sunny:  { bg: '#FFD93B', head: '#FF4F9A', tag: '#FFD93B', dots: ['#FF4F9A', '#141414', '#3B4BFF', '#35E0B0', '#FFFFFF'] },
    mint:   { bg: '#35E0B0', head: '#3B4BFF', tag: '#FFD93B', dots: ['#FF4F9A', '#141414', '#FFD93B', '#FFFFFF', '#3B4BFF'] },
    lilac:  { bg: '#C9B8FF', head: '#FF4F9A', tag: '#35E0B0', dots: ['#3B4BFF', '#141414', '#FFD93B', '#FFFFFF', '#FF4F9A'] },
    pink:   { bg: '#FF4F9A', head: '#3B4BFF', tag: '#FFD93B', dots: ['#FFD93B', '#141414', '#35E0B0', '#FFFFFF', '#C9B8FF'] },
    cobalt: { bg: '#3B4BFF', head: '#FF4F9A', tag: '#35E0B0', dots: ['#FFD93B', '#FF4F9A', '#35E0B0', '#FFFFFF', '#C9B8FF'] }
  };
  var MSG_SIZES = [42, 38, 34, 31, 28, 25];
  var DISPLAY = '"Lilita One","Arial Rounded MT Bold",system-ui,sans-serif';
  var BODY = '"Space Grotesk",system-ui,-apple-system,"Segoe UI",sans-serif';

  var canvas = document.getElementById('card');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var els = {
    to: document.getElementById('to'),
    from: document.getElementById('from'),
    msg: document.getElementById('msg'),
    head: document.getElementById('headline'),
    dl: document.getElementById('download'),
    status: document.getElementById('status'),
    count: document.getElementById('msg-count')
  };
  var icon = new Image();
  var iconReady = false;
  icon.onload = function () { iconReady = true; schedule(); };
  icon.src = '/icon-512.png';

  function theme() {
    var checked = document.querySelector('input[name="theme"]:checked');
    return THEMES[checked ? checked.value : 'sunny'];
  }

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function rng(seed) {
    return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  }

  function confetti(t) {
    var rand = rng(7), i, x, y, r, c, round;
    ctx.lineWidth = 3; ctx.strokeStyle = INK;
    for (i = 0; i < 110; i++) {
      x = rand() * W; y = rand() * H; r = 5 + rand() * 8;
      c = t.dots[Math.floor(rand() * t.dots.length)];
      round = rand() < 0.5;
      ctx.fillStyle = c;
      if (round) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
      else { rr(x - r, y - r / 2, r * 3, r, 4); ctx.fill(); ctx.stroke(); }
    }
  }

  function wrap(text, font, maxW) {
    ctx.font = font;
    var words = text.split(/\s+/).filter(Boolean), lines = [], line = '', i, test;
    for (i = 0; i < words.length; i++) {
      test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width <= maxW || !line) { line = test; } else { lines.push(line); line = words[i]; }
    }
    if (line) lines.push(line);
    return lines;
  }

  function fitLines(text, family, weight, sizes, maxW, maxLines) {
    var i, lines, font;
    for (i = 0; i < sizes.length; i++) {
      font = weight + ' ' + sizes[i] + 'px ' + family;
      lines = wrap(text, font, maxW);
      if (lines.length <= maxLines && lines.every(function (l) { return ctx.measureText(l).width <= maxW; })) {
        return { size: sizes[i], lines: lines, font: font };
      }
    }
    var s = sizes[sizes.length - 1];
    font = weight + ' ' + s + 'px ' + family;
    lines = wrap(text, font, maxW).slice(0, maxLines);
    return { size: s, lines: lines, font: font, cut: true };
  }

  function strokeText(text, x, y, font, fill, off, lw) {
    ctx.font = font; ctx.lineJoin = 'round'; ctx.textBaseline = 'alphabetic';
    ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.fillStyle = INK;
    ctx.fillText(text, x + off, y + off); ctx.strokeText(text, x + off, y + off);
    ctx.strokeText(text, x, y);
    ctx.fillStyle = fill; ctx.fillText(text, x, y);
  }

  function clean(v, max) { return (v || '').replace(/\s+/g, ' ').trim().slice(0, max); }

  function draw() {
    var t = theme();
    var to = clean(els.to.value, 30), from = clean(els.from.value, 30), msg = clean(els.msg.value, 140);
    var headline = (els.head.value || 'Happy birthday!').toUpperCase();

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H);
    confetti(t);

    // card
    var x0 = 90, y0 = 90, x1 = W - 90, y1 = H - 90;
    ctx.fillStyle = INK; rr(x0 + 22, y0 + 22, x1 - x0, y1 - y0, 48); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; rr(x0, y0, x1 - x0, y1 - y0, 48); ctx.fill();
    ctx.lineWidth = 10; ctx.strokeStyle = INK; ctx.stroke();

    // icon sticker
    var ix = 170, iy = 250, is = 400;
    ctx.fillStyle = INK; rr(ix + 16, iy + 16, is, is, 64); ctx.fill();
    ctx.save(); rr(ix, iy, is, is, 64); ctx.clip();
    ctx.fillStyle = '#FFD93B'; ctx.fillRect(ix, iy, is, is);
    if (iconReady) ctx.drawImage(icon, ix, iy, is, is);
    ctx.restore();
    ctx.lineWidth = 10; ctx.strokeStyle = INK; rr(ix, iy, is, is, 64); ctx.stroke();

    var tx = 650, maxW = 810, y = 168;

    // tag
    var tagText = 'A SURPRISE IS ON ITS WAY';
    ctx.font = '700 30px ' + BODY;
    var tw = ctx.measureText(tagText).width + 56;
    ctx.fillStyle = t.tag; rr(tx, y, tw, 56, 28); ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = INK; ctx.textBaseline = 'middle'; ctx.fillText(tagText, tx + 28, y + 30);
    y += 56;

    // headline
    var hl = fitLines(headline, DISPLAY, '400', [128, 116, 104, 92, 80, 70], maxW - 16, 2);
    var lh = hl.size * 0.98;
    y += 24 + hl.size * 0.82;
    hl.lines.forEach(function (line, i) { strokeText(line, tx, y + i * lh, hl.font, t.head, Math.max(5, hl.size / 17), Math.max(8, hl.size / 9)); });
    y += (hl.lines.length - 1) * lh;

    // recipient
    if (to) {
      var tl = fitLines('For ' + to, DISPLAY, '400', [60, 52, 44, 36], maxW, 1);
      y += 44 + tl.size * 0.85;
      ctx.font = tl.font; ctx.fillStyle = INK; ctx.textBaseline = 'alphabetic';
      ctx.fillText(tl.lines[0], tx, y);
    }

    // message
    if (msg) {
      var gap = to ? 26 : 44, limit = y1 - 48 - 52, ml = null, k, sz, fits;
      for (k = 0; k < MSG_SIZES.length && !ml; k++) {
        sz = MSG_SIZES[k];
        fits = Math.max(1, Math.floor((limit - (y + gap + sz)) / (sz * 1.28)) + 1);
        ml = fitLines(msg, BODY, '700', [sz], maxW, Math.min(fits, 5));
        if (ml.cut && k < MSG_SIZES.length - 1) ml = null;
      }
      var mlh = ml.size * 1.28;
      y += gap + ml.size;
      ctx.font = ml.font; ctx.fillStyle = INK; ctx.textBaseline = 'alphabetic';
      ml.lines.forEach(function (line, i) { ctx.fillText(line, tx, y + i * mlh); });
      y += (ml.lines.length - 1) * mlh;
    }

    // footer
    var foot = (from ? 'From ' + from + '  \u2022  ' : '') + 'surprisetee.com';
    var fl = fitLines(foot, BODY, '700', [34, 30, 26], maxW, 1);
    ctx.font = fl.font; ctx.fillStyle = '#4A4433'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(fl.lines[0], tx, y1 - 48);

    canvas.setAttribute('aria-label', 'Gift card preview: ' + clean(els.head.value, 40) +
      (to ? ' For ' + to + '.' : '') + (msg ? ' ' + msg : '') + (from ? ' From ' + from + '.' : ''));
    els.count.textContent = (140 - msg.length) + ' characters left';
  }

  var raf = 0;
  function schedule() { if (raf) return; raf = requestAnimationFrame(function () { raf = 0; draw(); }); }

  ['input', 'change'].forEach(function (ev) {
    [els.to, els.from, els.msg, els.head].forEach(function (el) { el.addEventListener(ev, schedule); });
    document.querySelectorAll('input[name="theme"]').forEach(function (el) { el.addEventListener(ev, schedule); });
  });

  function slug(s) { return (s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24); }

  els.dl.addEventListener('click', function () {
    draw();
    var name = 'surprisetee-gift-card' + (slug(els.to.value) ? '-' + slug(els.to.value) : '') + '.png';
    function save(href, revoke) {
      var a = document.createElement('a');
      a.href = href; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a);
      if (revoke) setTimeout(function () { URL.revokeObjectURL(href); }, 4000);
      els.status.textContent = 'Saved as ' + name + '. Your card never left your device.';
    }
    if (canvas.toBlob) {
      canvas.toBlob(function (b) { if (b) save(URL.createObjectURL(b), true); else save(canvas.toDataURL('image/png'), false); }, 'image/png');
    } else { save(canvas.toDataURL('image/png'), false); }
  });

  // First paint now, then again once the two fonts are ready.
  draw();
  if (document.fonts && document.fonts.load) {
    Promise.all([document.fonts.load('400 100px "Lilita One"'), document.fonts.load('700 40px "Space Grotesk"')])
      .then(schedule, schedule);
    if (document.fonts.ready) document.fonts.ready.then(schedule);
  }
})();
