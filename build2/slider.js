/* words: one testimonial at a time, dragged with the pointer, snapped on release */
(function () {
  var words = document.getElementById('words');
  var track = document.getElementById('wtrack');
  if (!words || !track) return;

  var slides = [].slice.call(track.children);
  var n = slides.length, i = 0, pos = 0;
  var now = document.getElementById('wnow');
  var bar = document.getElementById('wbar');
  var prevBtn = words.querySelector('.prev');
  var nextBtn = words.querySelector('.next');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function rtl() { return document.documentElement.dir === 'rtl'; }
  function unit() {
    var w = slides[0].getBoundingClientRect().width || 1;
    return (rtl() ? 1 : -1) * w;
  }
  function paint(px, animate) {
    track.classList.toggle('nosnap', animate === false);
    track.style.transform = 'translate3d(' + px.toFixed(2) + 'px,0,0)';
  }
  function chrome() {
    if (now) now.textContent = ('0' + (i + 1)).slice(-2);
    if (bar) bar.style.transform = 'translateX(' + (i * (rtl() ? -300 : 300)) + '%)';
    var l = rtl() ? '→' : '←', r = rtl() ? '←' : '→';
    if (prevBtn) prevBtn.textContent = l;
    if (nextBtn) nextBtn.textContent = r;
  }
  function go(idx, animate) {
    i = Math.max(0, Math.min(n - 1, idx));
    pos = i * unit();
    paint(pos, animate !== false);
    chrome();
  }

  go(0, false);
  addEventListener('resize', function () { go(i, false); });
  document.addEventListener('click', function (e) {
    if (e.target && e.target.closest && e.target.closest('.langpill')) setTimeout(function () { go(i, false); }, 30);
  });

  /* drag */
  var down = false, sx = 0, base = 0, moved = false, lastX = 0, v = 0, tPrev = 0;
  words.addEventListener('pointerdown', function (e) {
    if (e.target.closest('.wbtns')) return;
    down = true; moved = false; sx = e.clientX; base = pos;
    lastX = e.clientX; tPrev = performance.now(); v = 0;
    track.classList.add('nosnap');
    try { words.setPointerCapture(e.pointerId); } catch (err) {}
  });
  words.addEventListener('pointermove', function (e) {
    if (!down) return;
    var dx = e.clientX - sx;
    if (Math.abs(dx) > 5) moved = true;
    var p = base + dx, u = unit(), lo = Math.min(0, (n - 1) * u), hi = Math.max(0, (n - 1) * u);
    if (p < lo) p = lo + (p - lo) * 0.34;
    if (p > hi) p = hi + (p - hi) * 0.34;
    pos = p;
    paint(pos, false);
    var t = performance.now();
    v = (e.clientX - lastX) / Math.max(1, t - tPrev) * 16;
    lastX = e.clientX; tPrev = t;
  });
  function endDrag() {
    if (!down) return;
    down = false;
    var u = unit();
    var idx = Math.round((pos + v * 7) / u);
    go(idx, true);
  }
  words.addEventListener('pointerup', endDrag);
  words.addEventListener('pointercancel', endDrag);
  words.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);

  if (prevBtn) prevBtn.addEventListener('click', function () { go(i - 1, true); });
  if (nextBtn) nextBtn.addEventListener('click', function () { go(i + 1, true); });
  words.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { go(i + (rtl() ? -1 : 1), true); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { go(i + (rtl() ? 1 : -1), true); e.preventDefault(); }
  });

  /* the first slide rises in on arrival like the rest of the page */
  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es, o) {
      es.forEach(function (en) { if (en.isIntersecting) { words.classList.add('in'); o.disconnect(); } });
    }, { threshold: 0.25 });
    io.observe(words);
  } else { words.classList.add('in'); }
})();
