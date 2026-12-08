/*
  Ink page-transition.
  This is a static multi-page site (no client-side router), so "the next page
  is already loaded underneath" is achieved with the classic cover -> navigate
  -> reveal trick: the ink fully covers the viewport, a real browser navigation
  happens while hidden behind it, then the ink shrinks away on the new page.

  The ink is a single full-screen div whose clip-path circle grows / shrinks
  with a CSS transition: no animation library to download and no per-frame
  SVG filter work, so it stays smooth and starts immediately.

  Drop `<script src="./ink-transition.js"></script>` immediately after
  `<meta charset>` in <head> (before any other markup) on every page that
  should take part. Running this early — and falling back to
  document.documentElement before <body> exists — lets the "already covered"
  state paint before the destination page's own content, so there's no flash.
*/
(function () {
  'use strict';

  var STORAGE_KEY = 'inkTransitionPending';
  var STALE_MS = 4000; // ignore a leftover flag from a navigation that didn't land here (e.g. into a page without this script)
  var SKIP_EXT = /\.(pdf|zip|png|jpe?g|webp|gif|svg|mp4|mov|mp3|csv|docx?|xlsx?)$/i;

  var INK_INNER = '#1d3564';
  var INK_OUTER = '#0a0f28';

  var COVER_MS = 380;
  var REVEAL_MS = 420;
  var EASE_COVER = 'cubic-bezier(.65,0,.35,1)';
  var EASE_REVEAL = 'cubic-bezier(.55,0,.25,1)';

  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  var pending = null;
  try {
    var raw = sessionStorage.getItem(STORAGE_KEY);
    sessionStorage.removeItem(STORAGE_KEY);
    if (raw) {
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed.ts === 'number' && Date.now() - parsed.ts < STALE_MS) {
        pending = parsed;
      }
    }
  } catch (e) {}

  if (reduceMotion) return; // plain, instant navigation — no overlay, no interception

  var overlay = null;

  // distance from the point (in px) to the farthest viewport corner, plus a little extra
  function coverRadius(xPct, yPct) {
    var dx = Math.max(xPct, 100 - xPct) / 100 * window.innerWidth;
    var dy = Math.max(yPct, 100 - yPct) / 100 * window.innerHeight;
    return Math.ceil(Math.sqrt(dx * dx + dy * dy)) + 20;
  }

  function clip(r, xPct, yPct) { return 'circle(' + r + 'px at ' + xPct + '% ' + yPct + '%)'; }

  function buildOverlay(xPct, yPct, covered) {
    if (overlay) overlay.remove();
    overlay = document.createElement('div');
    overlay.id = 'ink-transition-overlay';
    overlay.setAttribute('aria-hidden', 'true');
    var r = coverRadius(xPct, yPct);
    var c = clip(covered ? r : 0, xPct, yPct);
    overlay.style.cssText =
      'position:fixed;inset:0;z-index:2147483000;pointer-events:none;will-change:clip-path;' +
      'background:radial-gradient(circle ' + r + 'px at ' + xPct + '% ' + yPct + '%,' + INK_INNER + ' 0%,' + INK_INNER + ' 35%,' + INK_OUTER + ' 100%);' +
      '-webkit-clip-path:' + c + ';clip-path:' + c + ';';
    (document.body || document.documentElement).appendChild(overlay);
    return r;
  }

  function animateClip(to, ms, ease, done) {
    var finished = false;
    function end() { if (finished) return; finished = true; done && done(); }
    // two frames so the starting state is painted before the transition begins
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        overlay.style.transition = 'clip-path ' + ms + 'ms ' + ease + ',-webkit-clip-path ' + ms + 'ms ' + ease;
        overlay.style.webkitClipPath = to;
        overlay.style.clipPath = to;
        overlay.addEventListener('transitionend', end, { once: true });
        setTimeout(end, ms + 80); // in case transitionend never fires
      });
    });
  }

  // Arriving via a transition: paint the "fully covered" state instantly, before
  // this page's own content has a chance to flash into view.
  var px = 50, py = 50;
  if (pending) {
    px = typeof pending.x === 'number' ? pending.x : 50;
    py = typeof pending.y === 'number' ? pending.y : 50;
    buildOverlay(px, py, true);
  }

  // Reset if this exact DOM gets restored from bfcache (back/forward) instead
  // of re-executing — otherwise a "fully covered" frozen frame could get stuck.
  window.addEventListener('pageshow', function (e) {
    if (e.persisted && overlay) { overlay.remove(); overlay = null; }
  });

  function ready(fn) {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }

  ready(function () {
    if (pending && overlay) {
      // move the overlay into <body> if it was attached to <html> early
      if (document.body && overlay.parentNode !== document.body) document.body.appendChild(overlay);
      animateClip(clip(0, px, py), REVEAL_MS, EASE_REVEAL, function () {
        if (overlay) { overlay.remove(); overlay = null; }
      });
    }
    attachLinkHandler();
  });

  function internalUrl(a) {
    if (!a || (a.target && a.target !== '_self')) return null;
    if (a.hasAttribute('download') || a.hasAttribute('data-no-transition')) return null;
    var href = a.getAttribute('href');
    if (!href || href.charAt(0) === '#') return null;
    if (/^(mailto:|tel:|javascript:)/i.test(href)) return null;
    var url;
    try { url = new URL(href, window.location.href); } catch (err) { return null; }
    if (url.origin !== window.location.origin) return null;
    if (url.pathname === window.location.pathname && url.hash) return null; // same-page anchor
    if (SKIP_EXT.test(url.pathname)) return null; // let files/downloads open normally
    return url;
  }

  // Start fetching the next page as soon as a link is hovered or touched, so it
  // is ready (or nearly) by the time the ink has covered the screen.
  var prefetched = {};
  function prefetch(e) {
    var a = e.target.closest && e.target.closest('a[href]');
    var url = internalUrl(a);
    if (!url || prefetched[url.pathname]) return;
    prefetched[url.pathname] = true;
    var l = document.createElement('link');
    l.rel = 'prefetch';
    l.href = url.href;
    document.head.appendChild(l);
  }

  function attachLinkHandler() {
    document.addEventListener('pointerover', prefetch, { passive: true });
    document.addEventListener('touchstart', prefetch, { passive: true });

    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('a[href]');
      var url = internalUrl(a);
      if (!url) return;

      e.preventDefault();
      var xPct = (e.clientX / window.innerWidth) * 100;
      var yPct = (e.clientY / window.innerHeight) * 100;
      if (!isFinite(xPct) || !isFinite(yPct)) { xPct = 50; yPct = 50; }

      playCoverThenNavigate(xPct, yPct, url.href);
    }, true);
  }

  function playCoverThenNavigate(xPct, yPct, destHref) {
    var r = buildOverlay(xPct, yPct, false);

    var navigated = false;
    function go() {
      if (navigated) return;
      navigated = true;
      try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ x: xPct, y: yPct, ts: Date.now() }));
      } catch (e) {}
      window.location.href = destHref;
    }

    animateClip(clip(r, xPct, yPct), COVER_MS, EASE_COVER, go);
    setTimeout(go, 2000); // safety net in case navigation is ever prevented elsewhere
  }
})();
