const puppeteer = require('puppeteer-core');
const URL = 'https://moslimebrahem69-ai.github.io/abogabal-portfolio/';

(async () => {
  const b = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome', headless: 'new',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--hide-scrollbars',
           '--use-gl=angle', '--use-angle=swiftshader', '--force-device-scale-factor=1']
  });
  for (const [w, h, tag] of [[1440, 900, 'live-1440'], [1280, 568, 'live-1280']]) {
    const p = await b.newPage();
    await p.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
    const bad = [];
    p.on('requestfailed', r => bad.push(r.url().split('/').pop()));
    await p.goto(URL + '?v=' + Date.now(), { waitUntil: 'load' });
    await new Promise(r => setTimeout(r, 3200));
    const s = await p.evaluate(() => {
      const de = document.documentElement;
      const l1 = document.querySelector('.hstage .hname .l1');
      const img = document.querySelector('.hstage .hfig img');
      const broken = [].slice.call(document.images).filter(i => !i.complete || !i.naturalWidth).map(i => i.src.split('/').pop());
      return {
        h3d: de.classList.contains('h3d'), on: de.classList.contains('h3d-on'),
        font: l1 ? getComputedStyle(l1).fontFamily : null,
        nameW: l1 ? Math.round(l1.getBoundingClientRect().width) : null,
        heroImg: img ? img.currentSrc.split('/').pop() : null,
        scrollW: de.scrollWidth, winW: innerWidth,
        sections: document.querySelectorAll('section').length,
        broken, info: window.__hero3d ? window.__hero3d.info() : null
      };
    });
    await p.screenshot({ path: `shots/${tag}.png` });
    console.log(tag, JSON.stringify(s), bad.length ? 'failed:' + bad.join(',') : '');
    await p.close();
  }
  await b.close();
})();
