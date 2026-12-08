/*
  Ink photo hover.
  The same ink ball as the footer wordmark, on a photo: a navy duotone copy of the
  image is laid exactly over it and shown only inside a wobbly ball that follows
  the pointer (stretching with speed and leaving a fading trail). Hovering longer
  grows the ball until the whole photo is ink; on leave it drains back slowly.

  Usage: add data-ink-photo to an <img>, then before </body>:
    <script src="./ink-photo.js" defer></script>
*/
(function () {
  'use strict';

  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // duotone ramp: shadows -> mid -> highlights (the site's navy ink)
  var RAMP = [[6, 10, 30], [22, 42, 86], [128, 148, 196]];
  var BALL = 0.17;                 // resting ball radius, as a fraction of the photo's shorter side
  var FOLLOW = 0.32;               // how tightly the ball follows the pointer
  var GROW_DELAY = 250, GROW_MS = 1400;
  var GROW_EASE = 0.24, DRAIN_EASE = 0.06;

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  ready(function () {
    var imgs = document.querySelectorAll('img[data-ink-photo]');
    for (var i = 0; i < imgs.length; i++) setup(imgs[i]);
  });

  function setup(img) {
    if (!img.complete || !img.naturalWidth) { img.addEventListener('load', function () { setup(img); }, { once: true }); return; }
    try { makeDuotone(img, function (url) { attach(img, url); }); }
    catch (e) { attach(img, img.currentSrc || img.src, true); }   // pixels not readable: tint with a CSS filter instead
  }

  function makeDuotone(img, cb) {
    var w = img.naturalWidth, h = img.naturalHeight, s = Math.min(1, 1100 / Math.max(w, h));
    var c = document.createElement('canvas'); c.width = Math.round(w * s); c.height = Math.round(h * s);
    var g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, c.width, c.height);
    var id = g.getImageData(0, 0, c.width, c.height), d = id.data;
    for (var i = 0; i < d.length; i += 4) {
      var l = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
      l = Math.pow(l, 0.9);
      var a, b, t;
      if (l < 0.5) { a = RAMP[0]; b = RAMP[1]; t = l / 0.5; } else { a = RAMP[1]; b = RAMP[2]; t = (l - 0.5) / 0.5; }
      d[i] = a[0] + (b[0] - a[0]) * t; d[i + 1] = a[1] + (b[1] - a[1]) * t; d[i + 2] = a[2] + (b[2] - a[2]) * t;
    }
    g.putImageData(id, 0, 0);
    cb(c.toDataURL('image/webp', 0.9));
  }

  function attach(img, url, cssTint) {
    var host = img.parentElement;
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';

    // an exact copy of the photo (same classes, so the same object-fit / position), in navy
    var ink = img.cloneNode(false);
    ink.removeAttribute('data-ink-photo'); ink.removeAttribute('id'); ink.removeAttribute('srcset'); ink.removeAttribute('sizes');
    ink.alt = ''; ink.setAttribute('aria-hidden', 'true');
    ink.src = url;
    ink.style.cssText = 'position:absolute;margin:0;max-width:none;min-height:0;pointer-events:none;z-index:1;' +
      '-webkit-clip-path:path("M0 0");clip-path:path("M0 0");visibility:hidden;';
    if (cssTint) ink.style.filter = 'grayscale(1) sepia(1) hue-rotate(190deg) saturate(3) brightness(.55) contrast(1.1)';
    img.insertAdjacentElement('afterend', ink);

    // the footer's ink colour on top: lighter navy in the middle of the ball, darker towards its edge
    var tint = document.createElement('div');
    tint.setAttribute('aria-hidden', 'true');
    tint.style.cssText = 'position:absolute;pointer-events:none;z-index:2;-webkit-clip-path:path("M0 0");clip-path:path("M0 0");visibility:hidden;';
    ink.insertAdjacentElement('afterend', tint);

    var W = 0, H = 0;
    function place() {
      var r = img.getBoundingClientRect(), hr = host.getBoundingClientRect();
      W = r.width; H = r.height;
      ink.style.left = (r.left - hr.left + host.scrollLeft - host.clientLeft) + 'px';
      ink.style.top = (r.top - hr.top + host.scrollTop - host.clientTop) + 'px';
      ink.style.width = W + 'px'; ink.style.height = H + 'px';
      ink.style.borderRadius = getComputedStyle(img).borderRadius;
      tint.style.left = ink.style.left; tint.style.top = ink.style.top;
      tint.style.width = ink.style.width; tint.style.height = ink.style.height; tint.style.borderRadius = ink.style.borderRadius;
    }
    place();
    if ('ResizeObserver' in window) new ResizeObserver(place).observe(img);
    window.addEventListener('resize', place);

    var c = [0, 0], target = [0, 0], R = 0, v = [0, 0], burst = 0, over = false, enterAt = 0, stamps = [], running = false, tapTimer = 0, last = null;

    function local(e) { var r = img.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    function enter(e) {
      var p = local(e);
      if (!over && R < 1) { c = p.slice(); v = [0, 0]; }
      if (!over) enterAt = performance.now();
      over = true; target = p; last = p; wake();
    }
    function move(e) {
      if (!over) return;
      var p = local(e); target = p;
      if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) > 6) { stamps.push([c[0], c[1], Math.max(8, R * 0.55)]); last = p; if (stamps.length > 70) stamps.shift(); }
      wake();
    }
    function leave() { over = false; last = null; wake(); }

    img.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') enter(e); }, { passive: true });
    img.addEventListener('pointermove', move, { passive: true });
    img.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') leave(); }, { passive: true });
    img.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch') { clearTimeout(tapTimer); enter(e); }
      else if (!over) enter(e);
      burst = 0.35; wake();
    }, { passive: true });
    // phone: the ink stays while the finger is down, then drains away shortly after lifting it
    function lift(e) { if (e.pointerType === 'touch') { clearTimeout(tapTimer); tapTimer = setTimeout(leave, 1000); } }
    img.addEventListener('pointerup', lift, { passive: true });
    img.addEventListener('pointercancel', lift, { passive: true });
    img.style.touchAction = 'none';          // dragging a finger on the photo moves the ink instead of scrolling
    img.style.webkitUserSelect = img.style.userSelect = 'none';
    img.style.webkitTouchCallout = 'none';
    img.setAttribute('draggable', 'false');

    function circle(x, y, r) {
      return 'M' + (x - r).toFixed(1) + ' ' + y.toFixed(1) + 'a' + r.toFixed(1) + ' ' + r.toFixed(1) + ' 0 1 1 ' + (2 * r).toFixed(1) + ' 0' +
        'a' + r.toFixed(1) + ' ' + r.toFixed(1) + ' 0 1 1 ' + (-2 * r).toFixed(1) + ' 0Z';
    }
    function blob(x, y, r, vx, vy, t) {
      var sp = Math.hypot(vx, vy), s = Math.min(0.35, sp / Math.max(120, r * 4) * 0.6);
      var dx = sp > 0.01 ? vx / sp : 1, dy = sp > 0.01 ? vy / sp : 0, amp = 0.035 + s * 0.08;
      var pts = [], N = 56;
      for (var i = 0; i < N; i++) {
        var a = i / N * Math.PI * 2;
        var k = 1 + amp * (Math.sin(3 * a + t * 1.3) * 0.55 + Math.sin(5 * a - t * 1.9) * 0.3 + Math.sin(8 * a + t * 0.8) * 0.15);
        var px = Math.cos(a) * r * k, py = Math.sin(a) * r * k;
        var al = px * dx + py * dy, pe = -px * dy + py * dx;   // along / across the movement
        al *= al < 0 ? 1 + s * 0.8 : 1 + s * 0.2;               // a short tail behind, still clearly a ball
        pe *= 1 - s * 0.15;
        pts.push((x + al * dx - pe * dy).toFixed(1) + ' ' + (y + al * dy + pe * dx).toFixed(1));
      }
      return 'M' + pts.join('L') + 'Z';
    }

    function frame() {
      if (!running) return;
      var t = performance.now() / 1000, minSide = Math.min(W, H);
      var px = c[0], py = c[1];
      c[0] += (target[0] - c[0]) * FOLLOW; c[1] += (target[1] - c[1]) * FOLLOW;
      v[0] = v[0] * 0.75 + (c[0] - px) * 0.25 * 60; v[1] = v[1] * 0.75 + (c[1] - py) * 0.25 * 60;
      burst *= 0.9;
      var g = over ? Math.max(0, Math.min(1, (performance.now() - enterAt - GROW_DELAY) / GROW_MS)) : 0;
      g = g * g * (3 - 2 * g);
      var full = Math.max(Math.hypot(c[0], c[1]), Math.hypot(W - c[0], c[1]), Math.hypot(c[0], H - c[1]), Math.hypot(W - c[0], H - c[1])) * 1.15;
      var base = BALL * minSide * (1 + Math.min(0.25, Math.hypot(v[0], v[1]) / 4000) + burst);
      var rT = over ? base + g * (full - base) : 0;
      R += (rT - R) * (over ? GROW_EASE : DRAIN_EASE);
      if (!over && R < 0.5) R = 0;

      for (var i = stamps.length - 1; i >= 0; i--) { stamps[i][2] *= over ? 0.965 : 0.94; if (stamps[i][2] < 1.5) stamps.splice(i, 1); }

      var d = '';
      for (i = 0; i < stamps.length; i++) d += circle(stamps[i][0], stamps[i][1], stamps[i][2]);
      if (R > 0.5) d += blob(c[0], c[1], R, v[0], v[1], t);
      if (d) {
        var cp = 'path("' + d + '")', gr = Math.max(R, 30);
        ink.style.visibility = tint.style.visibility = 'visible';
        ink.style.webkitClipPath = ink.style.clipPath = cp;
        tint.style.webkitClipPath = tint.style.clipPath = cp;
        tint.style.background = 'radial-gradient(circle ' + gr.toFixed(0) + 'px at ' + c[0].toFixed(0) + 'px ' + c[1].toFixed(0) + 'px,' +
          'rgba(29,53,100,.45) 0%,rgba(29,53,100,.62) 45%,rgba(10,15,40,.9) 100%)';
      } else {
        ink.style.visibility = tint.style.visibility = 'hidden';
        running = false; return;
      }
      requestAnimationFrame(frame);
    }
    function wake() { if (!running) { running = true; requestAnimationFrame(frame); } }
  }
})();
