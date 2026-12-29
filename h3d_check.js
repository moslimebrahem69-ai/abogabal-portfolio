const puppeteer = require('puppeteer-core');
const fs = require('fs');
const URL = 'http://localhost:8123/';
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function shot(browser, w, h, opts, tag) {
  const p = await browser.newPage();
  await p.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  const logs = [];
  p.on('console', m => { if (m.type() === 'error') logs.push(m.text()); });
  p.on('pageerror', e => logs.push('pageerror: ' + e.message));
  if (opts.reduce) await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  if (opts.noGL) await p.evaluateOnNewDocument(() => {
    const g = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (t, o) { return /webgl/i.test(t) ? null : g.call(this, t, o); };
  });
  await p.goto(URL, { waitUntil: 'load' });
  await sleep(opts.wait || 2200);
  if (opts.scroll) { await p.evaluate(y => scrollTo(0, y), opts.scroll); await sleep(400); }
  const state = await p.evaluate(() => {
    const de = document.documentElement;
    const l1 = document.querySelector('.hstage .hname .l1');
    const cv = document.querySelector('.hcanvas');
    return {
      h3d: de.classList.contains('h3d'), on: de.classList.contains('h3d-on'),
      canvas: cv ? { w: cv.width, h: cv.height, d: getComputedStyle(cv).display } : null,
      nameFS: l1 ? getComputedStyle(l1).fontSize : null,
      nameW: l1 ? Math.round(l1.getBoundingClientRect().width) : null,
      info: window.__hero3d ? window.__hero3d.info() : null,
      scrollW: document.documentElement.scrollWidth, winW: innerWidth,
      sections: document.querySelectorAll('section').length
    };
  });
  await p.screenshot({ path: `shots/${tag}.png` });
  console.log(tag, JSON.stringify(state), logs.length ? JSON.stringify(logs.slice(0, 4)) : '');
  await p.close();
  return state;
}

(async () => {
  fs.mkdirSync('shots', { recursive: true });
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--hide-scrollbars', '--use-gl=angle', '--use-angle=swiftshader', '--force-device-scale-factor=1'] });
  await shot(b, 1440, 900, {}, 'h3d-1440');
  await shot(b, 1440, 900, { noGL: true }, 'css-1440');
  await shot(b, 1440, 900, { reduce: true }, 'cssrm-1440');
  await shot(b, 1280, 568, {}, 'h3d-1280');
  await shot(b, 1280, 568, { noGL: true }, 'css-1280');
  await shot(b, 1440, 900, { scroll: 260 }, 'h3d-1440-s260');
  await shot(b, 1440, 900, { scroll: 520 }, 'h3d-1440-s520');
  await b.close();
})();
