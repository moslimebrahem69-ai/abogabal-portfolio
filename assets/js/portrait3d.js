/* Portrait relief hero.
   One displaced plane built from his own photo: the depth comes from the picture,
   so the face is unmistakably his. A single soft light follows the pointer (or the
   phone's tilt) and sweeps across the face. Guards: dpr cap, off-screen pause,
   reduced-motion still, automatic fallback to the plain photo. */
import * as THREE from '../vendor/three.module.min.js';

const wrap = document.getElementById('p3dwrap');
const canvas = document.getElementById('p3d');
const fallback = document.getElementById('p3dfallback');

if (wrap && canvas) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FORCE = new URLSearchParams(location.search).get('force') === '1';

  /* crop: head and shoulders, square, from the 1072x1072 original */
  const CROP = { x: 366, y: 66, w: 508, h: 508 };

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearAlpha(0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  const DPR = Math.min(window.devicePixelRatio || 1, 1.5);
  renderer.setPixelRatio(DPR);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
  camera.position.set(0, 0, 3.05);

  const root = new THREE.Group();
  scene.add(root);

  const amb = new THREE.AmbientLight(0xffffff, 0.36);
  scene.add(amb);
  const key = new THREE.DirectionalLight(0xfff1e0, 2.35);
  key.position.set(-2.2, 0.9, 1.2);
  scene.add(key);
  const warm = new THREE.PointLight(0xff6a2a, 5, 8, 2);
  warm.position.set(1.5, -0.7, 1.4);
  scene.add(warm);
  const fill = new THREE.DirectionalLight(0x9fb6d8, 0.30);
  fill.position.set(1.6, -0.5, 1.2);
  scene.add(fill);
  /* a warm rim from behind separates the head from the page */
  const rim = new THREE.PointLight(0xff7a33, 9, 7, 2);
  rim.position.set(1.7, 0.9, -1.1);
  scene.add(rim);

  let state = 'load';
  let mesh = null;

  function drawCrop(size, blur) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    /* flatten the photo's own lighting first: the relief and the moving light
       have to be what models the face, not the sun that was there that day. */
    if (blur) g.filter = 'blur(' + blur + 'px)';
    else g.filter = 'contrast(.74) brightness(1.10) saturate(.55)';
    g.drawImage(img, CROP.x, CROP.y, CROP.w, CROP.h, 0, 0, size, size);
    g.filter = 'none';
    if (blur) return c;

    /* melt the edges into the page instead of cutting a rectangle:
       a vignette in the page's own colour, then an alpha falloff. */
    const v = g.createRadialGradient(size * 0.5, size * 0.44, size * 0.08,
                                     size * 0.5, size * 0.44, size * 0.46);
    v.addColorStop(0, 'rgba(8,8,7,0)');
    v.addColorStop(0.34, 'rgba(8,8,7,.22)');
    v.addColorStop(0.62, 'rgba(8,8,7,.72)');
    v.addColorStop(0.85, 'rgba(8,8,7,.97)');
    v.addColorStop(1, 'rgba(8,8,7,1)');
    g.fillStyle = v;
    g.fillRect(0, 0, size, size);

    const a = g.createRadialGradient(size * 0.5, size * 0.44, size * 0.19,
                                     size * 0.5, size * 0.44, size * 0.43);
    a.addColorStop(0, 'rgba(0,0,0,1)');
    a.addColorStop(0.55, 'rgba(0,0,0,.86)');
    a.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalCompositeOperation = 'destination-in';
    g.fillStyle = a;
    g.fillRect(0, 0, size, size);
    g.globalCompositeOperation = 'source-over';
    return c;
  }

  function heightFrom(colorCanvas, size) {
    const src = document.createElement('canvas');
    src.width = src.height = size;
    const sg = src.getContext('2d');
    sg.filter = 'blur(2.5px)';
    sg.drawImage(colorCanvas, 0, 0, size, size);
    const data = sg.getImageData(0, 0, size, size);
    const d = data.data;
    for (let i = 0; i < d.length; i += 4) {
      const l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
      /* lift the mid-tones so the face is a smooth hill rather than a stepped plateau */
      const v = Math.pow(l / 255, 0.85) * 255;
      d[i] = d[i + 1] = d[i + 2] = v;
    }
    sg.putImageData(data, 0, 0);
    return src;
  }

  function build() {
    const colorCanvas = drawCrop(768, 0);
    const heightCanvas = heightFrom(colorCanvas, 256);

    const map = new THREE.CanvasTexture(colorCanvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    const disp = new THREE.CanvasTexture(heightCanvas);
    disp.colorSpace = THREE.NoColorSpace;

    /* 110 x 110 segments: 24,200 triangles, one draw call.
       The height is baked into the vertices and the normals are recomputed on the CPU:
       a shader-side displacement would move the surface but leave the shading flat,
       and flat shading is exactly what makes a relief read as a photograph. */
    const SEG = 110, HS = 256;
    const geo = new THREE.PlaneGeometry(1.0, 1.0, SEG, SEG);
    const hd = heightCanvas.getContext('2d').getImageData(0, 0, HS, HS).data;
    const pos = geo.attributes.position;
    const DEPTH = 0.30;
    for (let i = 0; i < pos.count; i++) {
      const u = Math.min(0.999, Math.max(0, pos.getX(i) + 0.5));
      const v = Math.min(0.999, Math.max(0, 0.5 - pos.getY(i)));
      const hx = Math.floor(u * HS), hy = Math.floor(v * HS);
      const h = hd[(hy * HS + hx) * 4] / 255;
      pos.setZ(i, (h - 0.40) * DEPTH);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      map,
      roughness: 0.86,
      metalness: 0.0,
      transparent: true,
      depthWrite: true
    });
    mesh = new THREE.Mesh(geo, mat);
    root.add(mesh);

    /* the plane fills the stage; the CSS mask feathers it into the page */
    root.scale.setScalar(1.62);
    root.position.y = 0.012;
    root.rotation.set(0.02, -0.17, 0);

    state = 'live';
    canvas.classList.add('ready');
    if (fallback) fallback.classList.add('hidden');
    resize();

    if (reduce) {
      key.position.set(-1.1, 0.9, 1.7);
      renderer.render(scene, camera);
      state = 'still';
      return;
    }
    pointer();
    start();
  }

  /* ---------- pointer and tilt ---------- */
  let tx = 0, ty = 0, px = 0, py = 0, hasPointer = false;
  function pointer() {
    addEventListener('pointermove', (e) => {
      hasPointer = true;
      px = (e.clientX / innerWidth - 0.5) * 2;
      py = (e.clientY / innerHeight - 0.5) * 2;
    }, { passive: true });
    addEventListener('deviceorientation', (e) => {
      if (e.gamma == null) return;
      hasPointer = true;
      px = Math.max(-1, Math.min(1, e.gamma / 26));
      py = Math.max(-1, Math.min(1, (e.beta - 45) / 34));
    }, { passive: true });
  }

  /* ---------- sizing ---------- */
  function resize() {
    const r = wrap.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', () => { if (state === 'live' || state === 'still') resize(); });

  /* ---------- loop ---------- */
  let raf = 0, running = false, t0 = 0, lastT = 0;
  const deltas = [];
  function frame(t) {
    raf = requestAnimationFrame(frame);
    if (!t0) t0 = t;
    const dt = lastT ? t - lastT : 16.7; lastT = t;
    const time = (t - t0) / 1000;

    tx += (px - tx) * 0.06;
    ty += (py - ty) * 0.06;

    const drift = hasPointer ? 0 : Math.sin(time * 0.35) * 0.18;
    const ax = (hasPointer ? tx : drift);
    const ay = (hasPointer ? ty : Math.cos(time * 0.28) * 0.1);

    root.rotation.y = -0.17 + ax * 0.22;
    root.rotation.x = -ay * 0.13;
    root.rotation.z = Math.sin(time * 0.21) * 0.006;

    /* the light travels further than the head turns: that is what reads as a sweep */
    key.position.set(-1.5 - ax * 2.4, 1.0 - ay * 1.5, 1.7);
    key.intensity = 1.35 + Math.abs(ax) * 0.25;

    renderer.render(scene, camera);

    deltas.push(dt); if (deltas.length > 90) deltas.shift();
    if (!FORCE && state === 'live' && deltas.length >= 55) {
      const s = deltas.slice(-45).sort((a, b) => a - b);
      if (s[Math.floor(s.length / 2)] > 33.3) fallbackToPhoto();
    }
  }
  function start() { if (running || state !== 'live') return; running = true; lastT = 0; raf = requestAnimationFrame(frame); }
  function stop() { running = false; cancelAnimationFrame(raf); }

  function fallbackToPhoto() {
    state = 'poster';
    cancelAnimationFrame(raf); running = false;
    canvas.classList.remove('ready');
    if (fallback) fallback.classList.remove('hidden');
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver((es) => { es.forEach(e => e.isIntersecting ? start() : stop()); }, { threshold: 0.01 }).observe(wrap);
  }

  const img = new Image();
  img.decoding = 'async';
  img.onload = build;
  img.onerror = () => { state = 'poster'; if (fallback) fallback.classList.remove('hidden'); };
  img.src = 'assets/photos/portrait-sun.jpg';

  window.__portrait = {
    get state() { return state; },
    get tris() { return mesh ? mesh.geometry.index.count / 3 : 0; },
    dpr: DPR,
    measure(ms = 2000) {
      return new Promise(res => { const d = []; let l = 0; const t0 = performance.now();
        function f(t) { if (l) d.push(t - l); l = t; if (t - t0 < ms) requestAnimationFrame(f);
          else { const s = d.slice(5).sort((a, b) => a - b);
            res({ frames: s.length, median: +s[Math.floor(s.length / 2)].toFixed(2) }); } }
        requestAnimationFrame(f); });
    }
  };
}
