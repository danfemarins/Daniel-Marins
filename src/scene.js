import {
  Scene, PerspectiveCamera, WebGLRenderer, BufferGeometry, BufferAttribute, Points, ShaderMaterial,
  AdditiveBlending, Vector2, Vector3, Raycaster, Plane, Color, Group, MathUtils, CanvasTexture,
  LineSegments, LineBasicMaterial, Fog, Float32BufferAttribute,
} from 'three';

/* =====================================================================
   Binary particle field. Every particle is a "0" or "1" glyph (or a dot
   for accent details). Shapes: face (from a luminance map of Daniel's
   photo), shield, servers, globe, padlock and a terminal prompt.
   ===================================================================== */
const rnd = (a, b) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;
const put = (a, i, x, y, z) => { a[i * 3] = x; a[i * 3 + 1] = y; a[i * 3 + 2] = z; };

function shapeBuf(n) { return { p: new Float32Array(n * 3), b: new Float32Array(n) }; }
function fillB(s, from, to, lo = 0.55, hi = 1) { for (let i = from; i < to; i++) s.b[i] = rnd(lo, hi); }

/* ---------- face from luminance map ---------- */
async function loadFaceMap(url) {
  const img = new Image();
  img.decoding = 'async';
  img.src = url;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0);
  return { w: img.width, h: img.height, data: g.getImageData(0, 0, img.width, img.height).data };
}

function faceShape(n, na, map, step) {
  const s = shapeBuf(n);
  const W = 2.6;
  const H = W * (map.h / map.w);
  const cells = [];
  const sample = (fx, fy) => {
    // bilinear sample of the luminance map
    const x0 = Math.min(map.w - 2, Math.floor(fx)), y0 = Math.min(map.h - 2, Math.floor(fy));
    const tx = fx - x0, ty = fy - y0;
    let lum = 0, al = 0;
    for (const [dx, dy, w] of [[0, 0, (1 - tx) * (1 - ty)], [1, 0, tx * (1 - ty)], [0, 1, (1 - tx) * ty], [1, 1, tx * ty]]) {
      const i = ((y0 + dy) * map.w + (x0 + dx)) * 4;
      lum += map.data[i] * w; al += map.data[i + 3] * w;
    }
    return [lum / 255, al / 255];
  };
  for (let y = 0; y < map.h - 1; y += step) {
    for (let x = 0; x < map.w - 1; x += step) {
      const [lum, al] = sample(x, y);
      if (al < 0.18) continue;
      const v = Math.pow(lum, 0.85) * al;
      if (v < 0.06) continue;
      cells.push({ x: x / map.w, y: y / map.h, v, al });
    }
  }
  // keep the brightest cells if there are more than we can hold
  const body = n - na;
  const faceMax = Math.floor(body * 0.82);
  if (cells.length > faceMax) cells.sort((a, b) => b.v - a.v).length = faceMax;
  let i = 0;
  for (const c of cells) {
    const x = (c.x - 0.5) * W;
    const y = (0.5 - c.y) * H;
    // gentle relief: brighter = closer, plus a dome so rotation reads as 3D
    const dome = 0.42 * Math.sqrt(Math.max(0, 1 - (x / 1.15) ** 2)) * (y > -0.5 ? 1 : 0.5);
    put(s.p, i, x, y, dome + (c.v - 0.4) * 0.3);
    s.b[i] = 0.12 + Math.pow(c.v, 1.15) * 1.6;
    i++;
  }
  // floating bits around the bust
  for (; i < body; i++) {
    const a = Math.random() * TAU;
    const r = rnd(1.35, 2.3);
    put(s.p, i, Math.cos(a) * r * 0.9, rnd(-1.4, 1.7), Math.sin(a) * r * 0.5 - 0.3);
    s.b[i] = rnd(0.06, 0.22);
  }
  // accent: face-recognition reticle around the head
  const x0 = -0.72, x1 = 0.52, y0 = -0.48, y1 = 1.36, arm = 0.24;
  const segs = [
    [x0, y1, x0 + arm, y1], [x0, y1, x0, y1 - arm], [x1, y1, x1 - arm, y1], [x1, y1, x1, y1 - arm],
    [x0, y0, x0 + arm, y0], [x0, y0, x0, y0 + arm], [x1, y0, x1 - arm, y0], [x1, y0, x1, y0 + arm],
    [x1 + 0.08, y1 - 0.05, x1 + 0.55, y1 - 0.05], [x1 + 0.08, y1 - 0.16, x1 + 0.38, y1 - 0.16],
  ];
  for (let k = body; k < n; k++) {
    const sg = segs[(Math.random() * segs.length) | 0];
    const t = Math.random();
    put(s.p, k, sg[0] + (sg[2] - sg[0]) * t, sg[1] + (sg[3] - sg[1]) * t, 0.5);
    s.b[k] = 1;
  }
  return s;
}

/* ---------- geometric shapes ---------- */
function globe(n, na) {
  const s = shapeBuf(n);
  const R = 1.55, body = n - na, shell = Math.floor(body * 0.62), g = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < shell; i++) {
    const y = 1 - (i / (shell - 1)) * 2, r = Math.sqrt(1 - y * y), t = i * g;
    put(s.p, i, Math.cos(t) * r * R, y * R, Math.sin(t) * r * R);
  }
  for (let i = shell; i < body; i++) {
    const t = Math.random() * TAU;
    if (Math.random() < 0.5) {
      const lat = [-60, -30, 0, 30, 60][(Math.random() * 5) | 0] * (Math.PI / 180);
      put(s.p, i, Math.cos(t) * Math.cos(lat) * R, Math.sin(lat) * R, Math.sin(t) * Math.cos(lat) * R);
    } else {
      const lon = ((Math.random() * 6) | 0) * (Math.PI / 6);
      put(s.p, i, Math.cos(t) * Math.cos(lon) * R, Math.sin(t) * R, Math.cos(t) * Math.sin(lon) * R);
    }
  }
  for (let i = body; i < n; i++) {
    const v = new Vector3().randomDirection().multiplyScalar(Math.cbrt(Math.random()) * 0.45);
    put(s.p, i, v.x, v.y, v.z);
  }
  fillB(s, 0, n);
  return s;
}

function shield(n, na) {
  const s = shapeBuf(n);
  const W = 1.12, TOP = 1.3, MID = 0.2, TIP = -1.55;
  const hw = (y) => (y >= MID ? W : W * Math.cos(((MID - y) / (MID - TIP)) * (Math.PI / 2)));
  const top = (x) => TOP - 0.16 * (1 - (x / W) ** 2);
  const bulge = (x, y) => 0.38 * Math.sqrt(Math.max(0, 1 - (x / W) ** 2)) * (0.6 + 0.4 * Math.min(1, (y - TIP) / 1.2));
  const inside = () => { for (;;) { const x = rnd(-W, W), y = rnd(TIP, TOP); if (Math.abs(x) <= hw(y) && y <= top(x)) return [x, y]; } };
  const body = n - na;
  for (let i = 0; i < body; i++) {
    const r = Math.random();
    if (r < 0.5) { const [x, y] = inside(); put(s.p, i, x, y, bulge(x, y)); }
    else if (r < 0.66) { const [x, y] = inside(); put(s.p, i, x, y, -bulge(x, y) * 0.35); }
    else {
      let x, y;
      if (Math.random() < 0.28) { x = rnd(-W, W); y = top(x); } else { y = rnd(TIP, MID + (TOP - MID) * 0.8); x = hw(y) * (Math.random() < 0.5 ? -1 : 1); }
      put(s.p, i, x * 1.01, y, rnd(-0.12, 0.12));
    }
  }
  const p0 = [-0.5, -0.02], p1 = [-0.12, -0.42], p2 = [0.55, 0.42];
  const l1 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), l2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
  for (let i = body; i < n; i++) {
    const d = Math.random() * (l1 + l2);
    let x, y;
    if (d < l1) { const t = d / l1; x = p0[0] + (p1[0] - p0[0]) * t; y = p0[1] + (p1[1] - p0[1]) * t; }
    else { const t = (d - l1) / l2; x = p1[0] + (p2[0] - p1[0]) * t; y = p1[1] + (p2[1] - p1[1]) * t; }
    x += rnd(-0.06, 0.06); y += rnd(-0.06, 0.06);
    put(s.p, i, x, y, bulge(x, y) + 0.1);
  }
  fillB(s, 0, n, 0.45, 1);
  return s;
}

function padlock(n, na) {
  const s = shapeBuf(n);
  const BW = 1.0, BY0 = -1.35, BY1 = 0.1, BD = 0.42;
  const body = n - na, shackle = Math.floor(body * 0.26), box = body - shackle;
  const faces = [
    { w: 2 * BW * (BY1 - BY0), f: () => [rnd(-BW, BW), rnd(BY0, BY1), BD] },
    { w: 2 * BW * (BY1 - BY0) * 0.6, f: () => [rnd(-BW, BW), rnd(BY0, BY1), -BD] },
    { w: 2 * BD * (BY1 - BY0), f: () => [BW * (Math.random() < 0.5 ? -1 : 1), rnd(BY0, BY1), rnd(-BD, BD)] },
    { w: 2 * BW * 2 * BD, f: () => [rnd(-BW, BW), Math.random() < 0.5 ? BY0 : BY1, rnd(-BD, BD)] },
  ];
  const tw = faces.reduce((a, f) => a + f.w, 0);
  for (let i = 0; i < box; i++) {
    let r = Math.random() * tw, f = faces[0];
    for (const fc of faces) { if (r < fc.w) { f = fc; break; } r -= fc.w; }
    const [x, y, z] = f.f();
    const ky = y + 0.62;
    if (z === BD && (x * x + ky * ky < 0.05 || (Math.abs(x) < 0.07 && ky < 0 && ky > -0.42))) { i--; continue; }
    put(s.p, i, x, y, z);
  }
  const SR = 0.64, TR = 0.12;
  for (let i = box; i < body; i++) {
    let cx, cy, nx, ny;
    if (Math.random() < 0.72) { const t = Math.random() * Math.PI; nx = Math.cos(t); ny = Math.sin(t); cx = nx * SR; cy = BY1 + 0.4 + ny * SR; }
    else { const sg = Math.random() < 0.5 ? -1 : 1; cx = sg * SR; cy = rnd(BY1, BY1 + 0.4); nx = sg; ny = 0; }
    const ph = Math.random() * TAU;
    put(s.p, i, cx + nx * Math.cos(ph) * TR, cy + ny * Math.cos(ph) * TR, Math.sin(ph) * TR);
  }
  for (let i = body; i < n; i++) {
    if (Math.random() < 0.62) { const t = Math.random() * TAU, r = 0.22; put(s.p, i, Math.cos(t) * r, -0.62 + Math.sin(t) * r, BD + 0.03); }
    else put(s.p, i, rnd(-0.08, 0.08), rnd(-1.08, -0.84), BD + 0.03);
  }
  fillB(s, 0, n, 0.45, 1);
  return s;
}

function servers(n, na) {
  const s = shapeBuf(n);
  const W = 1.3, D = 0.72, H = 0.4, ys = [0.78, 0, -0.78], body = n - na;
  for (let i = 0; i < body; i++) {
    const y0 = ys[(Math.random() * 3) | 0], r = Math.random();
    let x, y, z;
    if (r < 0.55) {
      const e = (Math.random() * 12) | 0, sx = e & 1 ? 1 : -1, sy = e & 2 ? 1 : -1;
      if (e < 4) { x = rnd(-W, W); y = (sy * H) / 2; z = sx * D; }
      else if (e < 8) { x = sx * W; y = rnd(-H / 2, H / 2); z = sy * D; }
      else { x = sx * W; y = (sy * H) / 2; z = rnd(-D, D); }
    } else if (r < 0.85) { x = rnd(-W, W); y = rnd(-H / 2, H / 2); z = D; }
    else { x = rnd(-W, W); y = (H / 2) * (Math.random() < 0.5 ? 1 : -1); z = rnd(-D, D); }
    put(s.p, i, x, y0 + y, z);
  }
  for (let i = body; i < n; i++) {
    if (Math.random() < 0.7) { const y0 = ys[(Math.random() * 3) | 0], led = (Math.random() * 4) | 0; put(s.p, i, -W + 0.25 + led * 0.16 + rnd(-0.03, 0.03), y0 + rnd(-0.04, 0.04), D + 0.03); }
    else put(s.p, i, W - 0.3 + rnd(-0.015, 0.015), rnd(-1.2, 1.2), D + 0.03);
  }
  fillB(s, 0, n, 0.45, 1);
  return s;
}

function prompt(n, na) {
  const s = shapeBuf(n);
  const body = n - na, T = 0.3, Z = 0.16;
  const a = [-1.05, 0.8], b = [-0.1, 0], c = [-1.05, -0.8];
  for (let i = 0; i < body; i++) {
    const [p, q] = Math.random() < 0.5 ? [a, b] : [b, c];
    const t = Math.random();
    const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy);
    const nx = -dy / len, ny = dx / len, o = rnd(-T / 2, T / 2);
    const face = Math.random();
    const z = face < 0.42 ? Z : face < 0.62 ? -Z : rnd(-Z, Z);
    const off = face >= 0.62 ? (Math.random() < 0.5 ? -T / 2 : T / 2) : o;
    put(s.p, i, p[0] + dx * t + nx * off + 0.35, p[1] + dy * t + ny * off, z);
  }
  for (let i = body; i < n; i++) {
    const face = Math.random();
    put(s.p, i, rnd(0.25, 1.25), face < 0.8 ? rnd(-0.86, -0.6) : (Math.random() < 0.5 ? -0.86 : -0.6), face < 0.5 ? Z : rnd(-Z, Z));
  }
  fillB(s, 0, n, 0.5, 1);
  return s;
}

/* ---------- glyph atlas: 0 | 1 | dot ---------- */
function atlas() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '700 54px "JetBrains Mono", ui-monospace, monospace';
  g.fillText('0', 32, 35);
  g.fillText('1', 96, 35);
  g.beginPath(); g.arc(160, 32, 13, 0, TAU); g.fill();
  const grd = g.createRadialGradient(224, 32, 0, 224, 32, 30);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(192, 0, 64, 64);
  const t = new CanvasTexture(c);
  t.needsUpdate = true;
  return t;
}

const vertex = /* glsl */ `
  attribute vec3 aFrom; attribute vec3 aTo;
  attribute float aFromB; attribute float aToB;
  attribute float aRand; attribute float aAccent;
  uniform float uTime, uMorph, uIntro, uSize, uPixelRatio, uScale, uBurst, uScan, uGlitch, uGlitchY, uBlink, uMouseStrength;
  uniform vec3 uMouse;
  varying float vAlpha; varying float vAccent; varying float vGlyph; varying float vB; varying float vScan;

  void main() {
    float t = clamp((uMorph - aRand * 0.4) / 0.6, 0.0, 1.0);
    t = t * t * (3.0 - 2.0 * t);
    vec3 dir = normalize(vec3(sin(aRand * 91.7), cos(aRand * 47.3), sin(aRand * 13.1 + 1.0)));
    vec3 p = mix(aFrom, aTo, t);
    float b = mix(aFromB, aToB, t);
    p += dir * sin(t * 3.14159) * (0.35 + aRand * 0.5);
    p += 0.008 * vec3(sin(uTime * 1.2 + aRand * 40.0), cos(uTime * 1.05 + aRand * 31.0), sin(uTime * 0.9 + aRand * 22.0));
    p += dir * uBurst * (0.6 + aRand * 1.6);

    // glitch: shift a horizontal slice
    float slice = 1.0 - step(0.11, abs(p.y - uGlitchY));
    p.x += slice * uGlitch * (0.18 + aRand * 0.2) * sign(sin(aRand * 50.0));

    float it = clamp((uIntro - aRand * 0.35) / 0.65, 0.0, 1.0);
    it = 1.0 - pow(1.0 - it, 3.0);
    p = mix(dir * (3.0 + aRand * 5.0) + vec3(0.0, 2.5, 0.0), p, it);

    vec4 world = modelMatrix * vec4(p, 1.0);
    vec2 d = world.xy - uMouse.xy;
    float f = (1.0 - smoothstep(0.0, 0.9, length(d))) * uMouseStrength;
    world.xy += normalize(d + 0.0001) * f * 0.35;
    world.z += f * 0.3;

    vec4 mv = viewMatrix * world;
    gl_Position = projectionMatrix * mv;

    float scan = 1.0 - smoothstep(0.0, 0.09, abs(p.y - uScan));
    vScan = scan;
    float accentSize = aAccent > 0.5 ? 0.75 : 1.0;
    gl_PointSize = uSize * uScale * accentSize * (0.85 + aRand * 0.3) * uPixelRatio * (7.0 / -mv.z) * (1.0 + scan * 0.35);

    vAccent = aAccent;
    vB = b * (1.0 + scan * 1.4);
    float blink = aAccent > 0.5 ? mix(1.0, step(0.5, fract(uTime * 1.2)), uBlink) : 1.0;
    vAlpha = mix(1.0, 0.25, smoothstep(5.8, 9.0, -mv.z)) * it * blink;
    float flip = floor(aRand * 9.0 + uTime * (0.4 + aRand * 1.8));
    vGlyph = aAccent > 0.5 ? 2.0 : mod(flip, 2.0);
  }
`;

const fragment = /* glsl */ `
  uniform sampler2D uAtlas;
  uniform vec3 uColor; uniform vec3 uAccent; uniform vec3 uHot; uniform float uFade;
  varying float vAlpha; varying float vAccent; varying float vGlyph; varying float vB; varying float vScan;
  void main() {
    vec2 uv = vec2((gl_PointCoord.x + vGlyph) * 0.25, 1.0 - gl_PointCoord.y);
    float a = texture2D(uAtlas, uv).a;
    if (a < 0.08) discard;
    vec3 c = mix(uColor, uAccent, vAccent);
    c = mix(c, uHot, clamp(vScan * 0.8, 0.0, 1.0));
    gl_FragColor = vec4(c, a * vAlpha * clamp(vB, 0.0, 1.4) * uFade);
  }
`;

export const SHAPE_IDS = ['face', 'shield', 'servers', 'globe', 'padlock', 'prompt'];

export async function createScene(canvas, opts = {}) {
  const { mobile = false, reduced = false, onShape = () => {}, onBurst = () => {} } = opts;
  const renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  let dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.6 : 1.75);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x05060a, 1);

  const scene = new Scene();
  scene.fog = new Fog(0x05060a, 6, 26);
  const camera = new PerspectiveCamera(mobile ? 42 : 34, 1, 0.1, 80);
  camera.position.set(0, 0, 7);

  const N = mobile ? 5000 : 9000;
  const NA = Math.floor(N * 0.07);
  let faceMap = null;
  try { faceMap = await loadFaceMap('/img/face-map.png'); } catch { faceMap = null; }
  const builders = {
    face: () => (faceMap ? faceShape(N, NA, faceMap, mobile ? 1.9 : 1.4) : globe(N, NA)),
    shield: () => shield(N, NA),
    servers: () => servers(N, NA),
    globe: () => globe(N, NA),
    padlock: () => padlock(N, NA),
    prompt: () => prompt(N, NA),
  };
  const shapes = {};
  for (const id of SHAPE_IDS) shapes[id] = builders[id]();

  const from = new Float32Array(shapes.face.p), to = new Float32Array(shapes.face.p);
  const fromB = new Float32Array(shapes.face.b), toB = new Float32Array(shapes.face.b);
  const rand = new Float32Array(N), accent = new Float32Array(N);
  for (let i = 0; i < N; i++) { rand[i] = Math.random(); accent[i] = i >= N - NA ? 1 : 0; }

  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(N * 3), 3));
  geo.setAttribute('aFrom', new BufferAttribute(from, 3));
  geo.setAttribute('aTo', new BufferAttribute(to, 3));
  geo.setAttribute('aFromB', new BufferAttribute(fromB, 1));
  geo.setAttribute('aToB', new BufferAttribute(toB, 1));
  geo.setAttribute('aRand', new BufferAttribute(rand, 1));
  geo.setAttribute('aAccent', new BufferAttribute(accent, 1));

  const uniforms = {
    uTime: { value: 0 }, uMorph: { value: 1 }, uIntro: { value: reduced ? 1 : 0 },
    uSize: { value: mobile ? 6.4 : 6.2 }, uPixelRatio: { value: dpr }, uScale: { value: 1 },
    uBurst: { value: 0 }, uScan: { value: -9 }, uGlitch: { value: 0 }, uGlitchY: { value: 0 }, uBlink: { value: 0 },
    uMouse: { value: new Vector3(99, 99, 0) }, uMouseStrength: { value: 0 },
    uAtlas: { value: atlas() },
    uColor: { value: new Color('#19e6ff') }, uAccent: { value: new Color('#ff2e88') }, uHot: { value: new Color('#ffffff') },
    uFade: { value: 1 },
  };
  const mat = new ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms, transparent: true, depthWrite: false, blending: AdditiveBlending });
  const points = new Points(geo, mat);
  points.frustumCulled = false;
  const group = new Group();
  group.add(points);
  scene.add(group);

  /* ---------- neon grid floor ---------- */
  const gridPos = [];
  const GX = 22, GZ0 = -40, GZ1 = 8;
  for (let x = -GX; x <= GX; x += 1) gridPos.push(x, 0, GZ0, x, 0, GZ1);
  for (let z = GZ0; z <= GZ1; z += 1) gridPos.push(-GX, 0, z, GX, 0, z);
  const gridGeo = new BufferGeometry();
  gridGeo.setAttribute('position', new Float32BufferAttribute(gridPos, 3));
  const gridMat = new LineBasicMaterial({ color: '#ff2e88', transparent: true, opacity: 0.35, blending: AdditiveBlending, depthWrite: false });
  const grid = new LineSegments(gridGeo, gridMat);
  grid.position.y = -2.6;
  scene.add(grid);

  /* ---------- state ---------- */
  let currentId = 'face';
  let queued = null;
  let morphing = false;
  const MORPH = reduced ? 0.01 : 1.6;
  const state = { x: 0.5, y: 0, z: 0, s: 1, fade: 1, grid: 1 };
  const target = { ...state };
  const view = { w: 1, h: 1, halfW: 1, halfH: 1 };

  function morphTo(id) {
    if (!shapes[id] || id === currentId && !morphing) { queued = null; return; }
    if (morphing) { queued = id; return; }
    from.set(to); fromB.set(toB);
    to.set(shapes[id].p); toB.set(shapes[id].b);
    for (const k of ['aFrom', 'aTo', 'aFromB', 'aToB']) geo.attributes[k].needsUpdate = true;
    uniforms.uMorph.value = 0;
    morphing = true;
    currentId = id;
    uniforms.uBlink.value = 0;
    onShape(id);
  }

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    if (Math.abs(w - view.w) < 1 && Math.abs(h - view.h) < 120) return;
    view.w = w; view.h = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    view.halfH = Math.tan(MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    view.halfW = view.halfH * camera.aspect;
  }
  view.w = 0;
  resize();
  window.addEventListener('resize', resize);

  /* ---------- pointer ---------- */
  const ndc = new Vector2();
  const raycaster = new Raycaster();
  const plane = new Plane(new Vector3(0, 0, 1), 0);
  const hit = new Vector3();
  const wp = new Vector3();
  let drag = null, rotY = 0, rotX = 0, velY = 0, velX = 0, pointerIn = false;
  const px = { x: 0, y: 0, tx: 0, ty: 0 };

  function project(cx, cy) {
    ndc.set((cx / view.w) * 2 - 1, -(cy / view.h) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    raycaster.ray.intersectPlane(plane, hit);
    group.getWorldPosition(wp);
    return hit.distanceTo(wp) < 1.7 * state.s;
  }
  const isUI = (t) => t.closest && t.closest('a,button,input,textarea,label,select,.term,.case,.panel,.nav,.console,form');

  window.addEventListener('pointermove', (e) => {
    px.tx = (e.clientX / view.w) * 2 - 1;
    px.ty = -((e.clientY / view.h) * 2 - 1);
    const over = project(e.clientX, e.clientY);
    uniforms.uMouse.value.copy(hit);
    pointerIn = e.pointerType === 'mouse';
    document.body.classList.toggle('over-core', over && state.fade > 0.6 && !isUI(e.target));
    if (drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.x = e.clientX; drag.y = e.clientY;
      drag.moved += Math.abs(dx) + Math.abs(dy);
      rotY += dx * 0.007; rotX += dy * 0.004;
      velY = dx * 0.007; velX = dy * 0.004;
    }
  }, { passive: true });
  document.addEventListener('pointerleave', () => { pointerIn = false; });
  window.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || isUI(e.target) || state.fade < 0.6) return;
    if (!project(e.clientX, e.clientY)) return;
    drag = { x: e.clientX, y: e.clientY, moved: 0, t: performance.now() };
  });
  window.addEventListener('pointerup', () => {
    if (drag && drag.moved < 8 && performance.now() - drag.t < 450) burst();
    drag = null;
  });
  window.addEventListener('pointercancel', () => { drag = null; });

  function burst() {
    uniforms.uBurst.value = 1;
    glitchT = 0.35;
    onBurst();
  }

  /* ---------- loop ---------- */
  let last = performance.now(), elapsed = 0, running = true, introStart = -1;
  let scanT = 2.5, glitchT = 0, nextGlitch = 3;
  let frames = 0, slow = 0, checked = false;

  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000 || 0.016, 0.05);
    last = now;
    elapsed += dt;
    uniforms.uTime.value = elapsed;

    if (!checked) {
      frames++; if (dt > 1 / 35) slow++;
      if (frames > 120) { checked = true; if (slow > 70 && dpr > 1) { dpr = 1; renderer.setPixelRatio(1); uniforms.uPixelRatio.value = 1; view.w = 0; resize(); } }
    }

    if (introStart >= 0 && uniforms.uIntro.value < 1) uniforms.uIntro.value = Math.min(1, (elapsed - introStart) / 2.6);

    if (morphing) {
      uniforms.uMorph.value = Math.min(1, uniforms.uMorph.value + dt / MORPH);
      if (uniforms.uMorph.value >= 1) {
        morphing = false;
        if (currentId === 'prompt') uniforms.uBlink.value = 1;
        if (queued) { const q = queued; queued = null; morphTo(q); }
      }
    }

    // periodic scan sweep + random glitch slices
    if (!reduced) {
      scanT -= dt;
      if (scanT <= 0) scanT = currentId === 'face' ? 3.6 : 6;
      const sp = 1 - scanT / (currentId === 'face' ? 3.6 : 6);
      uniforms.uScan.value = sp < 0.4 ? MathUtils.lerp(1.8, -1.8, sp / 0.4) : -9;
      nextGlitch -= dt;
      if (nextGlitch <= 0) { glitchT = 0.18; nextGlitch = rnd(2.5, 6); uniforms.uGlitchY.value = rnd(-1.2, 1.3); }
    }
    if (glitchT > 0) {
      glitchT -= dt;
      uniforms.uGlitch.value = glitchT > 0 ? (Math.random() < 0.5 ? 1 : -0.6) : 0;
      if (Math.random() < 0.3) uniforms.uGlitchY.value = rnd(-1.2, 1.3);
    }
    uniforms.uBurst.value *= Math.pow(0.012, dt);

    const k = 1 - Math.exp(-dt * 2.6);
    for (const key in state) state[key] += (target[key] - state[key]) * k;
    group.position.set(state.x * view.halfW, state.y * view.halfH, state.z);
    group.scale.setScalar(state.s);
    uniforms.uScale.value = state.s;
    uniforms.uFade.value = state.fade;
    gridMat.opacity = 0.32 * state.grid;
    grid.visible = state.grid > 0.02;
    grid.position.z = (elapsed * 1.2) % 1;

    uniforms.uMouseStrength.value += ((pointerIn && !drag ? 1 : 0) - uniforms.uMouseStrength.value) * (1 - Math.exp(-dt * 5));
    px.x += (px.tx - px.x) * (1 - Math.exp(-dt * 3));
    px.y += (px.ty - px.y) * (1 - Math.exp(-dt * 3));

    if (!drag) {
      velY *= Math.pow(0.02, dt); velX *= Math.pow(0.02, dt);
      rotY += velY; rotX += velX;
      rotY += -rotY * (1 - Math.exp(-dt * 0.7));
      rotX += -rotX * (1 - Math.exp(-dt * 1.2));
    }
    const faceLike = currentId === 'face' && !morphing;
    const swayAmp = reduced ? 0 : faceLike ? 0.32 : 0.5;
    group.rotation.y = Math.sin(elapsed * 0.35) * swayAmp + rotY + px.x * 0.25;
    group.rotation.x = 0.05 + Math.sin(elapsed * 0.27) * 0.06 + rotX - px.y * 0.12;

    camera.position.x = px.x * 0.25;
    camera.position.y = px.y * 0.15;
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) running = false;
    else if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
  });

  return {
    intro() { introStart = elapsed; },
    setTarget(t) { if (t.shape) morphTo(t.shape); const { shape, ...rest } = t; Object.assign(target, rest); },
    burst,
    setColors(primary, accent) { uniforms.uColor.value.set(primary); uniforms.uAccent.value.set(accent); gridMat.color.set(accent); },
    glitch() { glitchT = 0.3; },
    current: () => currentId,
    skipIntro() { uniforms.uIntro.value = 1; introStart = -1; },
  };
}
