import { sound, sfx, speak, playVoice, preloadVoice } from './sound.js';
import { createTerminal } from './terminal.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const root = document.documentElement;
// The site is an animated experience, so motion always runs. When the OS asks for reduced
// motion we only soften the aggressive parts (screen shake, flashes, inverted colors).
const reduced = false;
const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (calm) root.classList.add('calm');
const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
// stacked layout = phones + portrait tablets (keep in sync with the CSS media query)
const isMobile = () => window.matchMedia('(max-width: 760px), (max-width: 1100px) and (max-aspect-ratio: 4/5)').matches;
const ss = {
  get: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* ignore */ } },
};

/* =========================================================
   Text effects
   ========================================================= */
const GLYPHS = '01<>/\\[]{}#$%&*+=?!ABCDEFXZ';
function decrypt(el, dur = 900) {
  const text = el.dataset.text || el.textContent;
  el.dataset.text = text;
  if (reduced) { el.textContent = text; return; }
  const start = performance.now();
  const at = [...text].map((_, i) => (i / text.length) * dur * 0.55 + Math.random() * dur * 0.45);
  cancelAnimationFrame(el._raf);
  const tick = (now) => {
    const t = now - start;
    let out = '';
    for (let i = 0; i < text.length; i++) out += t >= at[i] || text[i] === ' ' ? text[i] : GLYPHS[(Math.random() * GLYPHS.length) | 0];
    el.textContent = out;
    if (t < dur) el._raf = requestAnimationFrame(tick); else el.textContent = text;
  };
  el._raf = requestAnimationFrame(tick);
}
async function typeText(el, text, speed = 38, withSound = true) {
  if (reduced) { el.textContent = text; return; }
  for (let i = 1; i <= text.length; i++) {
    el.textContent = text.slice(0, i);
    if (withSound) sfx.key();
    await sleep(speed + Math.random() * 30);
  }
}

let toastT;
function toast(html, ms = 2800) {
  const t = $('#toast');
  t.innerHTML = html;
  t.classList.add('show');
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('show'), ms);
}

/* =========================================================
   Sound toggle
   ========================================================= */
const soundBtn = $('#sound-btn');
function setSound(on) {
  const v = sound.set(on);
  document.body.classList.toggle('sound-on', v);
  soundBtn.setAttribute('aria-pressed', String(v));
  soundBtn.setAttribute('aria-label', v ? 'Desligar som' : 'Ligar som');
  $('#sound-lbl').textContent = v ? 'som on' : 'som off';
  return v;
}
soundBtn.addEventListener('click', () => { const v = setSound(!sound.enabled); if (v) sfx.ok(); });
const unlock = () => sound.unlock();
window.addEventListener('pointerdown', unlock, { passive: true });
window.addEventListener('keydown', unlock);

/* hover + click blips */
if (fine) {
  document.addEventListener('pointerover', (e) => {
    const t = e.target.closest('[data-sfx]');
    if (t && !t.contains(e.relatedTarget)) sfx.blip();
  });
}
document.addEventListener('click', (e) => { if (e.target.closest('a[data-sfx], button[data-sfx]')) sfx.click(); });

/* =========================================================
   3D scene + scroll choreography
   ========================================================= */
let scene = null;
const KEYS = {
  //               desktop                                                            mobile
  inicio: ['face', { x: 0.42, y: 0, z: 0, s: 1.02, fade: 1, grid: 1 }, { x: 0, y: 0.54, z: 0, s: 0.56, fade: 1, grid: 0.7 }],
  sobre: ['shield', { x: 0.74, y: -0.05, z: -1, s: 0.72, fade: 0.38, grid: 0 }, { x: 0, y: 0, z: -2, s: 0.6, fade: 0.16, grid: 0 }],
  experiencia: ['servers', { x: 0.64, y: 0, z: 0, s: 0.82, fade: 0.55, grid: 0 }, { x: 0, y: 0, z: -2, s: 0.6, fade: 0.18, grid: 0 }],
  projetos: ['globe', { x: 0, y: 0, z: -4, s: 1.7, fade: 0.22, grid: 0 }, { x: 0, y: 0, z: -4, s: 1.1, fade: 0.14, grid: 0 }],
  github: ['prompt', { x: 0.62, y: 0.05, z: 0, s: 0.72, fade: 0.5, grid: 0 }, { x: 0, y: 0, z: -2, s: 0.6, fade: 0.18, grid: 0 }],
  competencias: ['globe', { x: 0, y: 0, z: -4, s: 1.5, fade: 0.2, grid: 0 }, { x: 0, y: 0, z: -4, s: 1, fade: 0.14, grid: 0 }],
  certificacoes: ['shield', { x: 0, y: 0, z: -4, s: 1.5, fade: 0.2, grid: 0 }, { x: 0, y: 0, z: -4, s: 1, fade: 0.14, grid: 0 }],
  terminal: ['prompt', { x: 0.7, y: 0.1, z: -0.5, s: 0.68, fade: 0.45, grid: 0 }, { x: 0, y: 0, z: -2, s: 0.6, fade: 0.16, grid: 0 }],
  contato: ['padlock', { x: 0.02, y: 0, z: -3.5, s: 1.3, fade: 0.25, grid: 0.5 }, { x: 0, y: 0, z: -3, s: 0.9, fade: 0.16, grid: 0.3 }],
};
let anchors = [];
function measure() {
  anchors = $$('main > section[data-scene]').map((s) => {
    const r = s.getBoundingClientRect();
    return { id: s.dataset.scene, top: r.top + window.scrollY, c: r.top + window.scrollY + Math.min(r.height, window.innerHeight) / 2 };
  });
}
const smooth = (t) => t * t * (3 - 2 * t);
// Narrow PC window: size the binary face to the free space between the nav and the hero text
// (mirrors the html:not(.no3d) .hero-grid padding-top in style.css; fov 42 at z 7 -> half height 2.687)
function mobileHeroKey() {
  const h = window.innerHeight, w = window.innerWidth;
  const short = h <= 700;
  const textTop = Math.max(h * (short ? 0.33 : 0.4), short ? 205 : 250) - 26;
  const top = 70;
  const avail = Math.max(120, textTop - top);
  const ppu = h / 2 / 2.687;
  const s = Math.min(avail / (2.95 * ppu), (w * 0.8) / (2.6 * ppu));
  return { x: 0, y: (h / 2 - (top + avail / 2)) / (h / 2), z: 0, s, fade: 1, grid: 0.7 };
}
const keyFor = (id, m) => (id === 'inicio' && m === 2 ? mobileHeroKey() : KEYS[id][m]);
function choreograph() {
  if (!scene || !anchors.length) return;
  const c = window.scrollY + window.innerHeight / 2;
  const m = isMobile() ? 2 : 1;
  let a = anchors[0], b = anchors[0];
  for (let i = 0; i < anchors.length; i++) if (c >= anchors[i].c) { a = anchors[i]; b = anchors[i + 1] || anchors[i]; }
  const t = a === b ? 0 : smooth(Math.min(1, Math.max(0, (c - a.c) / (b.c - a.c))));
  const A = keyFor(a.id, m), B = keyFor(b.id, m);
  const out = {};
  for (const k in A) out[k] = A[k] + (B[k] - A[k]) * t;
  out.shape = KEYS[t > 0.5 ? b.id : a.id][0];
  scene.setTarget(out);
}
const themeColors = () => {
  const cs = getComputedStyle(root);
  return [cs.getPropertyValue('--c1').trim(), cs.getPropertyValue('--c2').trim()];
};

// No 3D on touch devices (phones, tablets): the scene is never downloaded there.
// Decided by device, not window size, so a PC always keeps the 3D (snapped/short windows, OS zoom).
const no3d = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
if (no3d) root.classList.add('no3d');
const sceneReady = no3d ? Promise.resolve(null) : import('./scene.js').then(async ({ createScene }) => {
  scene = await createScene($('#webgl'), {
    mobile: isMobile(),
    reduced,
    onShape: () => sfx.whoosh(),
    onBurst: () => {
      sfx.glitch(); sfx.scan();
      const n = $('.hero-name');
      n.classList.remove('hit'); void n.offsetWidth; n.classList.add('hit');
      toast('<b>SCAN</b> identidade confirmada: DANIEL_FELIPE · acesso root');
    },
  });
  scene.setColors(...themeColors());
  if (import.meta.env.DEV) window.__scene = scene;
  measure();
  choreograph();
  return scene;
}).catch((err) => { console.warn('WebGL indisponível', err); return null; });

/* =========================================================
   Scroll: progress, nav, active tab
   ========================================================= */
const nav = $('#nav');
const bar = $('.progress span');
const tabs = $$('#tabs a');
let ticking = false;
function onScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    nav.classList.toggle('scrolled', y > 20);
    const mid = y + window.innerHeight * 0.4;
    let active = null;
    for (const a of anchors) if (mid >= a.top) active = a.id;
    tabs.forEach((t) => t.classList.toggle('active', t.hash === `#${active}`));
    choreograph();
  });
}
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', () => { measure(); onScroll(); });
new ResizeObserver(() => { measure(); choreograph(); }).observe(document.body);
measure();

const burger = $('#burger');
const setMenu = (open) => { document.body.classList.toggle('menu-open', open); burger.setAttribute('aria-expanded', String(open)); };
burger.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
tabs.forEach((t) => t.addEventListener('click', () => setMenu(false)));

/* =========================================================
   Sections: type the command, then show its output
   ========================================================= */
const headObs = new IntersectionObserver((entries) => {
  entries.forEach(async (e) => {
    if (!e.isIntersecting) return;
    const head = e.target;
    headObs.unobserve(head);
    const typed = $('.typed', head);
    head.classList.add('typing');
    await typeText(typed, typed.dataset.cmd, 34, true);
    sfx.enter();
    head.classList.remove('typing');
    head.classList.add('done');
    $$('[data-decrypt]', head).forEach((el) => decrypt(el, 700));
    const out = head.parentElement.querySelector('.sec-out');
    await sleep(140);
    out?.classList.add('run');
  });
}, { threshold: 0.6, rootMargin: '0px 0px -10% 0px' });
$$('.sec-head').forEach((h) => headObs.observe(h));

/* =========================================================
   Hero
   ========================================================= */
async function rolesLoop() {
  const roles = ['DevSecOps Engineer', 'Pentester', 'Cloud & CI/CD', 'Automação com IA', 'Infraestrutura & Segurança'];
  const el = $('#role');
  for (let i = 0; ; i++) {
    const w = roles[i % roles.length];
    await typeText(el, w, 55, false);
    await sleep(1900);
    for (let k = w.length; k >= 0; k--) { el.textContent = w.slice(0, k); await sleep(24); }
    await sleep(220);
  }
}
function startHero() {
  root.classList.add('ready');
  $$('.hero-name [data-decrypt]').forEach((el, i) => setTimeout(() => decrypt(el, 1100), i * 160));
  typeText($('#hero-cmd'), 'whoami', 90, true);
  setTimeout(rolesLoop, 900);
  const match = $('#match');
  setTimeout(() => {
    const t0 = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / 1600);
      match.textContent = `${(99.7 * (1 - Math.pow(1 - p, 3))).toFixed(1)}%`;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, 1500);
  sceneReady.then((s) => s?.intro());
}
const clock = $('#clock');
const fmt = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', second: '2-digit' });
const tickClock = () => { clock.textContent = fmt.format(new Date()); };
tickClock(); setInterval(tickClock, 1000);
$('#year').textContent = new Date().getFullYear();

/* =========================================================
   Boot
   ========================================================= */
async function boot() {
  const el = $('#boot');
  if (ss.get('df-booted') === '1') {
    if (sound.saved() === '1') setSound(true);
    el.remove();
    startHero();
    return;
  }
  document.body.classList.add('locked');
  const choice = await new Promise((resolve) => {
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-sound]'); if (b) resolve(b.dataset.sound === '1'); });
    const onKey = (e) => {
      const k = e.key.toLowerCase();
      if (k === 's' || k === 'enter') { window.removeEventListener('keydown', onKey); resolve(true); }
      if (k === 'n' || k === 'escape') { window.removeEventListener('keydown', onKey); resolve(false); }
    };
    window.addEventListener('keydown', onKey);
  });
  setSound(choice);
  el.classList.add('running');
  const log = $('#boot-log');
  let skip = false;
  const skipper = () => { skip = true; };
  el.addEventListener('click', skipper);
  sfx.boot();
  const lines = [
    '<span class="c1">DF-OS v3.0</span> (tty1)',
    '<span class="ok">[  OK  ]</span> kernel de segurança carregado',
    '<span class="ok">[  OK  ]</span> módulos: webgl, webaudio, crypto',
    '<span class="ok">[  OK  ]</span> firewall · IDS · WAF ativos',
    '<span class="ok">[  OK  ]</span> túnel TLS 1.3 estabelecido',
    '',
  ];
  for (const l of lines) {
    if (skip) break;
    log.innerHTML += `${l}\n`;
    sfx.line();
    await sleep(110);
  }
  if (!skip) {
    log.innerHTML += 'login: ';
    for (const ch of 'visitante') { if (skip) break; log.innerHTML += ch; sfx.key(); await sleep(55); }
    log.innerHTML += '\npassword: ';
    for (let i = 0; i < 10 && !skip; i++) { log.innerHTML += '•'; sfx.key(); await sleep(45); }
    await sleep(180);
  }
  el.classList.add('granted');
  sfx.granted();
  await sleep(skip ? 250 : 900);
  ss.set('df-booted', '1');
  el.classList.add('done');
  document.body.classList.remove('locked');
  startHero();
  setTimeout(() => el.remove(), 700);
}

/* =========================================================
   Glitch, theme, matrix
   ========================================================= */
function pageGlitch() {
  document.body.classList.remove('glitching'); void document.body.offsetWidth;
  document.body.classList.add('glitching');
  sfx.glitch();
  scene?.glitch();
  setTimeout(() => document.body.classList.remove('glitching'), 400);
}
const THEMES = { ciano: 'ciano', cyan: 'ciano', magenta: 'magenta', pink: 'magenta', amber: 'amber', ambar: 'amber', verde: 'verde', green: 'verde' };
function setTheme(name) {
  const t = THEMES[(name || '').toLowerCase()];
  if (!t) return false;
  root.dataset.theme = t;
  requestAnimationFrame(() => scene?.setColors(...themeColors()));
  pageGlitch();
  return true;
}

const mtx = $('#matrix');
let matrixOn = false;
let stopMatrix = () => {};
function matrix(ms = 7000) {
  if (matrixOn) return Promise.resolve();
  matrixOn = true;
  let done;
  const finished = new Promise((r) => { done = r; });
  const g = mtx.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  mtx.width = innerWidth * dpr; mtx.height = innerHeight * dpr;
  g.scale(dpr, dpr);
  mtx.classList.add('on');
  const size = 16, cols = Math.ceil(innerWidth / size);
  const drops = Array.from({ length: cols }, () => Math.random() * -40);
  const chars = '01アイウエオカキクケコサシスセソタチツテトナニヌネノ0101DFSEC';
  const color = themeColors()[0];
  g.fillStyle = '#05060a'; g.fillRect(0, 0, innerWidth, innerHeight);
  let raf;
  const end = () => {
    if (!matrixOn) return;
    cancelAnimationFrame(raf); mtx.classList.remove('on'); matrixOn = false; window.removeEventListener('keydown', esc);
    stopMatrix = () => {};
    done();
  };
  stopMatrix = end;
  const esc = (e) => { if (e.key === 'Escape') end(); };
  window.addEventListener('keydown', esc);
  mtx.onclick = end;
  const t0 = performance.now();
  const draw = (now) => {
    g.fillStyle = 'rgba(5, 6, 10, 0.08)';
    g.fillRect(0, 0, innerWidth, innerHeight);
    g.font = `${size}px "JetBrains Mono", monospace`;
    for (let i = 0; i < cols; i++) {
      const ch = chars[(Math.random() * chars.length) | 0];
      const y = drops[i] * size;
      g.fillStyle = Math.random() < 0.06 ? '#ffffff' : color;
      g.fillText(ch, i * size, y);
      if (y > innerHeight && Math.random() > 0.975) drops[i] = 0;
      drops[i] += 1;
    }
    if (Math.random() < 0.3) sfx.key();
    if (now - t0 < ms) raf = requestAnimationFrame(draw); else end();
  };
  raf = requestAnimationFrame(draw);
  return finished;
}

/* =========================================================
   Red pill / blue pill
   ========================================================= */
const wake = $('#wake');
const wakeTitle = $('#wake-title');
const wakeSub = $('#wake-sub');
let pillBusy = false;

function showWake(kind, title, sub) {
  wake.className = `wake on ${kind}`;
  wakeTitle.textContent = title;
  wakeTitle.dataset.text = title;
  wakeSub.textContent = '';
  decrypt(wakeTitle, 900);
  setTimeout(() => typeText(wakeSub, sub, 32, true), 700);
}
const hideWake = () => { wake.className = 'wake'; };

const ERRORS = [
  'FATAL: reality.sys corrompido', 'KERNEL PANIC: sem chão em /dev/mundo', 'segfault em simulacao.exe',
  'ERRO 0xDEAD: matriz instável', 'perda de pacotes: 99%', 'stack overflow na percepção',
  'acesso negado a /verdade', 'firewall da realidade: offline', 'checksum inválido: tudo',
];
function errorStorm(count = 14) {
  const pops = [];
  for (let i = 0; i < count; i++) {
    setTimeout(() => {
      const p = document.createElement('div');
      p.className = 'err-pop';
      p.textContent = ERRORS[i % ERRORS.length];
      p.style.left = `${Math.random() * 70 + 4}vw`;
      p.style.top = `${Math.random() * 80 + 8}vh`;
      document.body.appendChild(p);
      pops.push(p);
      sfx.line();
      if (i % 3 === 0) sfx.glitch();
    }, i * 70);
  }
  return () => pops.forEach((p) => p.remove());
}

function collapse() {
  const vh = window.innerHeight;
  const sel = '.nav, .sec-head, .hero-text > *, .face-hud, .hero-hint, .about > *, .gitlog > li, .cases > *, .repos, .gh-all, .yaml > *, .term, .chips, .contact > *, .footer';
  const els = $$(sel).filter((el) => { const r = el.getBoundingClientRect(); return r.bottom > -50 && r.top < vh + 50; });
  els.forEach((el, i) => {
    const d = (Math.random() * 0.5 + i * 0.035).toFixed(2);
    el.style.transition = `transform ${(1 + Math.random() * 0.6).toFixed(2)}s cubic-bezier(.55,0,1,.45) ${d}s, opacity 1.2s ease ${d}s`;
    el.style.transform = `translate(${Math.round((Math.random() - 0.5) * 300)}px, ${vh + 260}px) rotate(${Math.round((Math.random() - 0.5) * 70)}deg)`;
    el.style.opacity = '0.2';
  });
  return () => {
    els.forEach((el, i) => {
      el.style.transition = `transform .9s cubic-bezier(.2,.8,.2,1) ${(i * 0.03).toFixed(2)}s, opacity .6s ease ${(i * 0.03).toFixed(2)}s`;
      el.style.transform = '';
      el.style.opacity = '';
    });
    setTimeout(() => els.forEach((el) => { el.style.transition = ''; }), 2200);
  };
}

async function redPill() {
  closeConsole();
  await sleep(350);
  sfx.alarm();
  document.body.classList.add('crash');
  scene?.glitch();
  const clearErrors = errorStorm();
  await sleep(1100);
  sfx.crash();
  sfx.fall();
  const restore = collapse();
  await sleep(1500);
  clearErrors();
  document.body.classList.remove('crash');
  const voice = await voiceOrFallback('red', 'Acorde. Nada aqui era real. Você escolheu a verdade.');
  showWake('red', 'ACORDE!', 'nada aqui era real. você escolheu a verdade.');
  const skip = () => stopMatrix();
  wake.addEventListener('click', skip, { once: true });
  await matrix(voice ? Math.max(7500, voice.duration * 1000 - 1200) : 7500);
  wake.removeEventListener('click', skip);
  voice?.stop(1.2);
  hideWake();
  window.speechSynthesis?.cancel();
  sfx.boot();
  restore();
  toast('<b>SISTEMA RECONSTRUÍDO</b> · bem-vindo ao mundo real');
}

async function bluePill() {
  closeConsole();
  await sleep(300);
  scene?.glitch();
  const voice = await voiceOrFallback('blue', 'Acesso concedido. Bem-vindo ao sistema, visitante.');
  if (!voice) sfx.granted();
  showWake('blue', 'ACESSO CONCEDIDO!', 'você escolheu ficar. aproveite a simulação.');
  await new Promise((r) => {
    const t = setTimeout(r, voice ? Math.max(4200, voice.duration * 1000 - 1600) : 4200);
    wake.addEventListener('click', () => { clearTimeout(t); r(); }, { once: true });
  });
  voice?.stop(1);
  hideWake();
}

// cinematic pre-rendered voice; browser speech only if the file can't play
async function voiceOrFallback(name, text) {
  if (!sound.enabled) { toast('ligue o <b>som</b> para ouvir a voz'); return null; }
  const v = await playVoice(name);
  if (v) return v;
  speak(text, { pitch: 0.9, rate: 0.9 });
  return null;
}

async function pill(color) {
  if (pillBusy) return;
  pillBusy = true;
  try { if (color === 'red') await redPill(); else await bluePill(); }
  finally { pillBusy = false; }
}

/* =========================================================
   Terminals (section + quake console)
   ========================================================= */
const consoleEl = $('#console');
const goto = (id) => {
  closeConsole();
  setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }), 250);
};
const hooks = {
  goto,
  burst: () => scene?.burst(),
  glitch: pageGlitch,
  matrix: () => { closeConsole(); setTimeout(() => matrix(), 300); },
  pill,
  preloadVoices: () => { preloadVoice('red'); preloadVoice('blue'); },
  theme: setTheme,
  sound: (on) => setSound(on === null ? !sound.enabled : on),
  close: () => { if (consoleEl.classList.contains('open')) { closeConsole(); return true; } return false; },
};
const sectionTerm = createTerminal({ body: $('#term-body'), form: $('#term-form'), input: $('#term-in'), shortcuts: $('#term-chips'), hooks });
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { sectionTerm.boot(); o.disconnect(); } }, { threshold: 0.35 }).observe($('#term'));

const consoleTerm = createTerminal({ body: $('#console-body'), form: $('#console-form'), input: $('#console-in'), hooks });
function openConsole() {
  if (consoleEl.classList.contains('open')) return;
  consoleEl.classList.add('open');
  consoleEl.setAttribute('aria-hidden', 'false');
  sfx.whoosh();
  consoleTerm.boot('console aberto. digite <span class="c2">help</span>. <span class="dim">esc ou ~ fecha.</span>');
  setTimeout(() => consoleTerm.focus(), 300);
}
function closeConsole() {
  if (!consoleEl.classList.contains('open')) return;
  consoleEl.classList.remove('open');
  consoleEl.setAttribute('aria-hidden', 'true');
  $('#console-in').blur();
}
$$('[data-open-console]').forEach((b) => b.addEventListener('click', openConsole));
$('[data-close-console]').addEventListener('click', closeConsole);

const KONAMI = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
let kIdx = 0;
window.addEventListener('keydown', (e) => {
  const inField = e.target.closest('input, textarea');
  // US layout: Backquote key; Brazilian ABNT2: the "~" dead key (code Quote) or the key left of 1
  const toggle = e.code === 'Backquote' || e.key === '`' || e.key === '~' || (e.key === 'Dead' && (e.code === 'Quote' || e.code === 'Backquote'));
  if (toggle && !inField) {
    e.preventDefault();
    if (consoleEl.classList.contains('open')) closeConsole(); else openConsole();
    return;
  }
  if (e.key === 'Escape') { closeConsole(); setMenu(false); }
  if (inField) return;
  const k = e.key.toLowerCase();
  kIdx = k === KONAMI[kIdx] ? kIdx + 1 : k === KONAMI[0] ? 1 : 0;
  if (kIdx === KONAMI.length) { kIdx = 0; const order = ['ciano', 'magenta', 'amber', 'verde']; setTheme(order[(order.indexOf(root.dataset.theme) + 1) % order.length]); matrix(4000); toast('<b>KONAMI</b> modo secreto desbloqueado'); }
});

/* =========================================================
   Secure contact form (Netlify Forms, no email on the page)
   ========================================================= */
const form = $('#contact-form');
const out = $('#secure-out');
form.addEventListener('input', (e) => e.target.closest('.f')?.classList.remove('bad'));
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = new FormData(form);
  const bad = [];
  if (!String(data.get('name')).trim()) bad.push('name');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(data.get('email')).trim())) bad.push('email');
  if (String(data.get('message')).trim().length < 5) bad.push('message');
  if (bad.length) {
    bad.forEach((n) => form.elements[n].closest('.f').classList.add('bad'));
    out.innerHTML = '<span class="err">[x] preencha nome, um email válido e a mensagem.</span>';
    sfx.denied();
    form.elements[bad[0]].focus();
    return;
  }
  const btn = $('button[type="submit"]', form);
  btn.disabled = true;
  const say = async (html, ms = 380) => { out.innerHTML += `${html}\n`; sfx.line(); await sleep(ms); };
  out.innerHTML = '';
  await say('<span class="c1">[*]</span> gerando chave efêmera…');
  await say('<span class="c1">[*]</span> criptografando pacote (AES-256-GCM)…');
  sfx.transmit();
  await say('<span class="c1">[*]</span> transmitindo ████████████ 100%', 700);
  let ok = false;
  try {
    if (import.meta.env.DEV) { await sleep(300); ok = true; }
    else {
      const res = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(data).toString() });
      ok = res.ok;
    }
  } catch { ok = false; }
  if (ok) {
    await say('<span class="ok">[✓] mensagem entregue. respondo em até 24h.</span>', 0);
    sfx.granted();
    toast('<b>TRANSMITIDO</b> mensagem recebida com sucesso');
    form.reset();
  } else {
    await say('<span class="err">[x] falha na transmissão. tente de novo ou fale comigo pelo LinkedIn.</span>', 0);
    sfx.denied();
  }
  btn.disabled = false;
});

/* GitHub repo count (live, optional) */
fetch('https://api.github.com/users/danfemarins')
  .then((r) => (r.ok ? r.json() : null))
  .then((u) => { if (u?.public_repos) $('#repo-count').textContent = `(${u.public_repos})`; })
  .catch(() => {});

onScroll();
boot();
