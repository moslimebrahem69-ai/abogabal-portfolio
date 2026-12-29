/* hero3d — the hero as a small 3D stage.
   The CSS hero stays in the document and is the only thing that renders until
   this module has drawn its first frame; if anything here fails, the class that
   hides the CSS layers is never added and the page is the published hero. */

import {
  WebGLRenderer, Scene, PerspectiveCamera, PlaneGeometry, Mesh, ShaderMaterial,
  Texture, CanvasTexture, LinearFilter, LinearMipmapLinearFilter
} from 'three';

const BG        = '#1b1129';
const CAM_D     = 1500;          // camera distance to the photo plane (world px)
const NAME_Z    = [-265, -178];  // MAHMOUD, ABO GABAL — real depth behind the photo
const NAME_DY   = 0;             // calibration nudge for the name baseline (css px)
const ENTER_MS  = 1000;          // whole entrance, must stay under 1200
const SCROLL_MAX= 620;

const easeOut = t => 1 - Math.pow(1 - t, 3);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

const VERT = `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;

const FRAG = `
uniform sampler2D map; uniform float uOp; uniform vec2 uFade;
varying vec2 vUv;
void main(){
  vec4 c = texture2D(map, vUv);
  float ax = 1.0, ay = 1.0;
  if(uFade.x > 0.0){ ax = clamp(min(vUv.x, 1.0 - vUv.x) / uFade.x, 0.0, 1.0); }
  if(uFade.y > 0.0){ ay = clamp(vUv.y / uFade.y, 0.0, 1.0); }
  gl_FragColor = vec4(c.rgb, c.a * ax * ay * uOp);
}`;

function mat(tex, fadeX, fadeY, op) {
  return new ShaderMaterial({
    uniforms: {
      map:   { value: tex },
      uOp:   { value: op === undefined ? 1 : op },
      uFade: { value: { x: fadeX || 0, y: fadeY || 0 } }
    },
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    depthTest: false,
    depthWrite: false
  });
}

function sharpen(t) {
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.generateMipmaps = true;
  return t;
}

/* font metrics for one line, read from the page's own computed style */
function textMetrics(el, cs) {
  const fs   = parseFloat(cs.fontSize);
  const fam  = cs.fontFamily;
  const wt   = cs.fontWeight || 700;
  const ls   = cs.letterSpacing && cs.letterSpacing !== 'normal' ? cs.letterSpacing : '0px';
  const font = wt + ' ' + fs + 'px ' + fam;
  const c = document.createElement('canvas');
  const x = c.getContext('2d');
  x.font = font;
  if ('letterSpacing' in x) x.letterSpacing = ls;
  const m = x.measureText(el.textContent.trim().toUpperCase());
  const capH = x.measureText('M').actualBoundingBoxAscent || fs * 0.72;
  const asc  = m.fontBoundingBoxAscent  || fs * 0.80;
  const desc = m.fontBoundingBoxDescent || fs * 0.22;
  return { fs, fam, wt, ls, font, asc, desc, capH, inkW: m.width };
}

/* one letter -> its own canvas texture, drawn with the page's font */
function glyphTexture(ch, cs, met) {
  const dpr  = Math.min(window.devicePixelRatio || 1, 2);
  const padX = Math.ceil(met.fs * 0.14);
  const padY = Math.ceil(met.fs * 0.34);
  const c = document.createElement('canvas');
  const x = c.getContext('2d');
  x.font = met.font;
  if ('letterSpacing' in x) x.letterSpacing = met.ls;
  const gw = x.measureText(ch).width;
  const cw = Math.ceil(gw) + padX * 2;
  const chh = Math.ceil(met.asc + met.desc) + padY * 2;
  c.width  = Math.ceil(cw * dpr);
  c.height = Math.ceil(chh * dpr);
  x.scale(dpr, dpr);
  x.font = met.font;
  if ('letterSpacing' in x) x.letterSpacing = met.ls;
  x.fillStyle = cs.color || '#efeade';
  x.textAlign = 'center';
  x.textBaseline = 'alphabetic';
  const up = (ch || ' ').toUpperCase();
  x.fillText(up, cw / 2, padY + met.asc);
  x.lineWidth = Math.max(0.6, met.fs * 0.006);
  x.strokeStyle = x.fillStyle;
  x.strokeText(up, cw / 2, padY + met.asc);
  const tex = new CanvasTexture(c);
  tex.colorSpace = '';
  sharpen(tex);
  tex.anisotropy = 4;
  return { tex, w: cw, h: chh, gw: gw };
}

export function start() {
  const hero = document.querySelector('.hstage');
  if (!hero) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  let canvas = hero.querySelector('.hcanvas');
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.className = 'hcanvas';
    canvas.setAttribute('aria-hidden', 'true');
    hero.appendChild(canvas);
  }

  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch (e) { return; }

  renderer.setClearColor(BG, 1);

  const scene  = new Scene();
  const camera = new PerspectiveCamera(30, 1, 1, 6000);
  const geo    = new PlaneGeometry(1, 1);
  let meshes = [], textures = [], W = 0, H = 0;

  const st = {
    t0: 0, alive: true,
    camX: 0, camY: 0, camZ: CAM_D,
    tCamX: 0, tCamY: 0, tCamZ: CAM_D,
    scroll: 0, mx: 0, mxs: 0, dirty: true, visible: true, fps: 0, frames: 0, fFrom: 0
  };

  function rel(r, hr) { return { x: r.left - hr.left, y: r.top - hr.top, w: r.width, h: r.height }; }

  function clearScene() {
    meshes.forEach(m => { scene.remove(m); m.material.dispose(); });
    textures.forEach(t => t.dispose());
    meshes = []; textures = [];
  }

  function build(photoImg) {
    clearScene();
    const hr = hero.getBoundingClientRect();
    W = hero.clientWidth; H = hero.clientHeight;
    if (!W || !H) return false;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.fov = 2 * Math.atan(H / (2 * CAM_D)) * 180 / Math.PI;
    camera.updateProjectionMatrix();

    // --- photo: its own plane at z = 0 (geometry from the laid-out <img>, pixels from the 2x source)
    const domImg = hero.querySelector('.hfig img');
    const img = photoImg || domImg;
    if (!img || !img.complete || !img.naturalWidth) return false;
    if (!domImg) return false;
    const ir = rel(domImg.getBoundingClientRect(), hr);
    if (!ir.w || !ir.h) return false;
    const ptex = sharpen(new Texture(img));
    ptex.colorSpace = '';
    ptex.needsUpdate = true;
    textures.push(ptex);
    const pmat = mat(ptex, 30 / Math.max(ir.w, 1), 80 / Math.max(ir.h, 1), 1);
    const photo = new Mesh(geo, pmat);
    photo.scale.set(ir.w, ir.h, 1);
    photo.position.set(ir.x + ir.w / 2 - W / 2, H / 2 - (ir.y + ir.h / 2), 0);
    photo.renderOrder = 3;
    scene.add(photo); meshes.push(photo);
    photo.userData = { bw: ir.w, bh: ir.h };

    // --- name: one plane per letter, each line further back than the photo
    const lines = [hero.querySelector('.hname .l1'), hero.querySelector('.hname .l2')];
    let li = 0;
    lines.forEach((el, i) => {
      if (!el) return;
      const lr = rel(el.getBoundingClientRect(), hr);
      const z  = NAME_Z[i] || -200;
      const k  = (CAM_D - z) / CAM_D;          // keeps the projected size identical to the css line
      const cs = getComputedStyle(el);
      const met = textMetrics(el, cs);
      const spans = [].slice.call(el.querySelectorAll('.lt')).filter(sp => !sp.classList.contains('sp'));
      const items = [];
      let sumCss = 0, sumGlyph = 0;
      (spans.length ? spans : [el]).forEach(sp => {
        const sr = rel(sp.getBoundingClientRect(), hr);
        if (!sr.w) return;
        const T = glyphTexture((sp.textContent || '').trim() || ' ', cs, met);
        items.push({ sr, T });
        sumCss += sr.w; sumGlyph += T.gw;
      });
      if (!items.length) return;
      const sc = sumCss / Math.max(sumGlyph, 1);
      items.forEach(({ sr, T }) => {
        textures.push(T.tex);
        const m = mat(T.tex, 0, 0, 0);
        const mesh = new Mesh(geo, m);
        const bw = T.w * sc * k, bh = T.h * sc * k;
        mesh.scale.set(bw, bh, 1);
        const cssCX = sr.x + sr.w / 2;
        const cssCY = lr.y + lr.h / 2 + NAME_DY;
        mesh.position.set((cssCX - W / 2) * k, (H / 2 - cssCY) * k, z);
        mesh.renderOrder = 1;
        mesh.userData = { line: i, idx: li++, k, bw, bh, baseX: mesh.position.x, baseY: mesh.position.y };
        scene.add(mesh); meshes.push(mesh);
      });
    });

    st.t0 = performance.now();
    st.dirty = true;
    return true;
  }

  /* ---------- input ---------- */
  function onScroll() {
    st.scroll = clamp(window.pageYOffset || document.documentElement.scrollTop || 0, 0, SCROLL_MAX);
    st.dirty = true;
    kick();
  }

  function onMove(e) {
    const r = hero.getBoundingClientRect();
    const mx = clamp((e.clientX - r.left) / r.width, 0, 1) * 2 - 1;
    const my = clamp((e.clientY - r.top) / r.height, 0, 1) * 2 - 1;
    st.mx = mx;
    st.tCamX = -mx * 8;
    st.tCamY = -my * 6;
    st.dirty = true;
    kick();
  }

  function onLeave() { st.mx = 0; st.tCamX = 0; st.tCamY = 0; st.dirty = true; kick(); }

  /* ---------- loop ---------- */
  let raf = null;
  function kick() { if (st.frozen) return; if (raf === null && st.alive && st.visible) raf = requestAnimationFrame(frame); }

  function frame(now) {
    raf = null;
    if (!st.alive) return;

    const t  = (now - st.t0) / ENTER_MS;
    const e  = easeOut(clamp(t, 0, 1));
    const inMotion = t < 1;

    camera.position.z = CAM_D + 150 * (1 - e) - st.scroll * 0.12;
    camera.position.x += (st.tCamX - camera.position.x) * 0.12;
    camera.position.y += ((-st.scroll * 0.18) + st.tCamY - camera.position.y) * 0.12;

    st.mxs += ((st.mx || 0) - st.mxs) * 0.12;

    meshes.forEach(m => {
      const u = m.userData;
      if (u.line === undefined) {                    // the photo
        const p  = clamp((now - st.t0 - 60) / 760, 0, 1);
        const pe = easeOut(p);
        m.material.uniforms.uOp.value = pe;
        const s = 1.04 - 0.04 * pe;
        m.scale.set(u.bw * s, u.bh * s, 1);
      } else {                                       // one letter
        const p  = clamp((now - st.t0 - u.idx * 24) / 450, 0, 1);
        const pe = easeOut(p);
        m.material.uniforms.uOp.value = pe;
        const s = 0.96 + 0.04 * pe;
        m.scale.set(u.bw * s, u.bh * s, 1);
        const lineShift  = (u.line === 0 ? 1 : -1) * (st.scroll / SCROLL_MAX) * 30;
        const mouseShift = st.mxs * (2 + (u.idx % 3) * 0.5);
        m.position.x = u.baseX + (lineShift + mouseShift) * u.k;
        m.position.y = u.baseY - (1 - pe) * 40 * u.k;
      }
    });

    camera.updateMatrixWorld();
    renderer.render(scene, camera);
    st.frames++;

    const settled = !inMotion &&
      Math.abs(st.tCamX - camera.position.x) < 0.05 &&
      Math.abs((-st.scroll * 0.18 + st.tCamY) - camera.position.y) < 0.05 &&
      Math.abs((st.mx || 0) - st.mxs) < 0.002;

    if (!settled) kick();
    else st.dirty = false;
  }

  function onResize() {
    clearTimeout(onResize._t);
    onResize._t = setTimeout(() => { build(); kick(); }, 140);
  }

  /* ---------- boot ---------- */
  function go() {
    const domImg = hero.querySelector('.hfig img');
    const hiSrc  = domImg && domImg.dataset.hires ? domImg.dataset.hires : '';
    const src    = hiSrc || (domImg && domImg.currentSrc) || (domImg && domImg.src);
    const hi     = new Image();
    hi.decoding = 'sync';
    const loadHi = new Promise(res => {
      hi.onload = () => res(hi);
      hi.onerror = () => res(domImg);
      hi.src = src;
      if (hi.complete && hi.naturalWidth) res(hi);
    });
    return loadHi.then(photoImg => {
      if (!build(photoImg)) { document.documentElement.classList.remove('h3d'); return; }
      renderer.render(scene, camera);                 // first frame before the css layers go
      document.documentElement.classList.add('h3d-on');
      window.__h3dOn = true;
      st.t0 = performance.now();
      camera.position.z = CAM_D + 150;
      kick();

      addEventListener('scroll', onScroll, { passive: true });
      hero.addEventListener('mousemove', onMove, { passive: true });
      hero.addEventListener('mouseleave', onLeave, { passive: true });
      addEventListener('resize', onResize);
      addEventListener('orientationchange', onResize);
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(es => { st.visible = es[0].isIntersecting; if (st.visible) kick(); }, { threshold: 0 }).observe(hero);
      }
      const rm = window.matchMedia('(prefers-reduced-motion: reduce)');
      const onChange = () => { if (rm.matches) { st.alive = false; document.documentElement.classList.remove('h3d-on'); document.documentElement.classList.remove('h3d'); renderer.dispose(); } };
      if (rm.addEventListener) rm.addEventListener('change', onChange);

      // recording hook, only when the page asks for it
      function addStep() {
        window.__hero3d.step = function (t, sy, mx, my) {
          st.frozen = true;
          st.scroll = sy || 0;
          st.tCamX = -(mx || 0) * 8;
          st.tCamY = -(my || 0) * 6;
          camera.position.x = st.tCamX;
          camera.position.y = -st.scroll * 0.18 + st.tCamY;
          camera.position.z = CAM_D - st.scroll * 0.12;
          st.t0 = performance.now() - (t || 0);
          frame(performance.now());
        };
      }

      // small hook for measurement scripts
      window.__hero3d = {
        info: () => ({
          calls: renderer.info.render.calls,
          triangles: renderer.info.render.triangles,
          textures: renderer.info.memory.textures,
          fps: st.fps, meshes: meshes.length
        }),
        camera, scene, renderer
      };
      if (window.__H3D_DEBUG) addStep();
    });
  }

  // measure real frames for the fps figure
  let last = 0, acc = 0, cnt = 0;
  (function meter(now) {
    if (last) { acc += now - last; cnt++; if (cnt >= 30) { st.fps = Math.round(1000 / (acc / cnt)); acc = 0; cnt = 0; } }
    last = now;
    requestAnimationFrame(meter);
  })(performance.now());

  const ready = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
  ready.then(() => { try { return go(); } catch (err) {
    document.documentElement.classList.remove('h3d');
    if (window.console) console.warn('hero3d fell back:', (err && (err.stack || err.message)) || String(err));
  } })
  .catch(err => { document.documentElement.classList.remove('h3d'); if (window.console) console.warn('hero3d fell back:', (err && (err.stack || err.message)) || String(err)); });
}
