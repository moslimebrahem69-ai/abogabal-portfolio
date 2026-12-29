/* hero card: the photograph stays sharp, the card tilts as a solid, a light passes over it */
(function () {
  var card = document.getElementById('pcard');
  if (!card) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var MAX = 6.5, tx = 0, ty = 0, cx = 0, cy = 0, raf = null, live = true;
  function loop() {
    cx += (tx - cx) * 0.09; cy += (ty - cy) * 0.09;
    card.style.setProperty('--ry', cx.toFixed(2) + 'deg');
    card.style.setProperty('--rx', cy.toFixed(2) + 'deg');
    if (Math.abs(tx - cx) > 0.03 || Math.abs(ty - cy) > 0.03) raf = requestAnimationFrame(loop);
    else raf = null;
  }
  function kick() { if (live && !raf) raf = requestAnimationFrame(loop); }
  function clamp(v) { return Math.max(-MAX, Math.min(MAX, v)); }
  addEventListener('pointermove', function (e) {
    var r = card.getBoundingClientRect();
    tx = clamp(((e.clientX - (r.left + r.width / 2)) / (innerWidth / 2)) * MAX);
    ty = clamp((-(e.clientY - (r.top + r.height / 2)) / (innerHeight / 2)) * MAX);
    kick();
  }, { passive: true });
  addEventListener('deviceorientation', function (e) {
    if (e.gamma == null || e.beta == null) return;
    tx = clamp(e.gamma * 0.35); ty = clamp((e.beta - 48) * 0.16); kick();
  }, { passive: true });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { live = e.isIntersecting; if (live) kick(); });
    }, { threshold: 0 }).observe(card);
  }
})();
