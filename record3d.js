const puppeteer = require('puppeteer-core');
const fs = require('fs');
const DIR = '/tmp/frames3d';
fs.rmSync(DIR, { recursive: true, force: true });
fs.mkdirSync(DIR, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));

const FPS = 24, DUR = 6000;
const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

function stateAt(t) {
  let scroll = 0, mx = 0, my = 0;
  if (t > 1200 && t <= 2800) {                       // mouse sweep
    const u = (t - 1200) / 1600;
    mx = Math.sin(u * Math.PI * 2);
    my = Math.cos(u * Math.PI * 2) * 0.45;
  } else if (t > 2800 && t <= 4200) {                // scroll down 0 -> 300
    scroll = 300 * ease((t - 2800) / 1400);
    const u = (t - 2800) / 1400;
    mx = Math.cos(u * Math.PI) * 0.5;
  } else if (t > 4200 && t <= 5300) {                // and back to the top
    const u = (t - 4200) / 1100;
    scroll = 300 * (1 - ease(u));
    mx = -0.5 + u;
  } else if (t > 5300) {                             // settle
    const u = (t - 5300) / 700;
    mx = (1 - u) * 0.3;
  }
  return { scroll, mx, my };
}

(async () => {
  const b = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome', headless: 'new',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--hide-scrollbars',
           '--use-gl=angle', '--use-angle=swiftshader', '--force-device-scale-factor=1']
  });
  const p = await b.newPage();
  await p.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  await p.evaluateOnNewDocument(() => { window.__H3D_DEBUG = true; });
  await p.goto('http://localhost:8123/', { waitUntil: 'load' });
  await p.waitForFunction(() => window.__hero3d && window.__hero3d.step, { timeout: 15000 });
  await sleep(300);

  const total = Math.round(DUR / 1000 * FPS);
  for (let i = 0; i < total; i++) {
    const t = i * 1000 / FPS;
    const s = stateAt(t);
    await p.evaluate(([t, sy, mx, my]) => { scrollTo(0, sy); window.__hero3d.step(t, sy, mx, my); }, [t, s.scroll, s.mx, s.my]);
    await sleep(18);
    await p.screenshot({ path: `${DIR}/f${String(i).padStart(4, '0')}.png` });
  }
  console.log('captured', total, 'frames at', FPS, 'fps');
  await b.close();
})();
