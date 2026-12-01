// Tiny synthesized sound kit: no audio files, everything generated with WebAudio.
let ctx = null;
let master = null;
let noiseBuf = null;
let enabled = false;
const last = {};

function init() {
  if (ctx) return true;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.22;
  const comp = ctx.createDynamicsCompressor();
  master.connect(comp);
  comp.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return true;
}

const throttle = (key, ms) => {
  const now = performance.now();
  if (last[key] && now - last[key] < ms) return false;
  last[key] = now;
  return true;
};

function tone({ freq = 440, type = 'sine', dur = 0.1, vol = 0.5, slide = 0, delay = 0, attack = 0.003 }) {
  if (!enabled || !ctx) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function noise({ dur = 0.2, vol = 0.3, freq = 1200, q = 1, type = 'bandpass', sweep = 0, delay = 0 }) {
  if (!enabled || !ctx) return;
  const t = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(freq, t);
  if (sweep) f.frequency.exponentialRampToValueAtTime(freq * sweep, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + Math.min(0.05, dur / 3));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f);
  f.connect(g);
  g.connect(master);
  src.start(t, Math.random() * 0.5);
  src.stop(t + dur + 0.05);
}

export const sound = {
  get enabled() { return enabled; },
  set(on) {
    enabled = !!on;
    if (enabled && init()) ctx.resume?.();
    try { localStorage.setItem('df-sound', enabled ? '1' : '0'); } catch { /* ignore */ }
    return enabled;
  },
  saved() { try { return localStorage.getItem('df-sound'); } catch { return null; } },
  unlock() { if (enabled && init()) ctx.resume?.(); },
};

/* Pre-rendered cinematic voice lines (public/audio/*.mp3) */
const voiceBufs = {};
const voiceLoads = {};
export function preloadVoice(name) {
  if (voiceLoads[name]) return voiceLoads[name];
  voiceLoads[name] = fetch(`/audio/${name}.mp3`)
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status))))
    .then((buf) => { voiceLoads[name].raw = buf; return buf; })
    .catch(() => null);
  return voiceLoads[name];
}
export async function playVoice(name) {
  if (!enabled || !init()) return null;
  await ctx.resume?.();
  if (!voiceBufs[name]) {
    const raw = await preloadVoice(name);
    if (!raw) return null;
    try { voiceBufs[name] = await ctx.decodeAudioData(raw.slice(0)); } catch { return null; }
  }
  const src = ctx.createBufferSource();
  src.buffer = voiceBufs[name];
  const g = ctx.createGain();
  g.gain.value = 0.95;
  src.connect(g);
  g.connect(ctx.destination);
  src.start();
  return {
    duration: src.buffer.duration,
    stop(fade = 0.8) {
      const t = ctx.currentTime;
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(g.gain.value, t);
      g.gain.linearRampToValueAtTime(0.0001, t + fade);
      src.stop(t + fade + 0.05);
    },
  };
}

/* Speech synthesis fallback (browser voice, Portuguese when available) */
let voices = [];
const loadVoices = () => { if ('speechSynthesis' in window) voices = window.speechSynthesis.getVoices(); };
if ('speechSynthesis' in window) { loadVoices(); window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices); }
export function speak(text, { pitch = 0.6, rate = 0.9 } = {}) {
  if (!enabled || !('speechSynthesis' in window)) return false;
  if (!voices.length) loadVoices();
  const pt = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith('pt'));
  const voice = pt.find((v) => /br/i.test(v.lang) && /google|microsoft/i.test(v.name)) || pt.find((v) => /br/i.test(v.lang)) || pt[0];
  const u = new SpeechSynthesisUtterance(text);
  u.lang = voice?.lang || 'pt-BR';
  if (voice) u.voice = voice;
  u.pitch = pitch;
  u.rate = rate;
  u.volume = 1;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
  return true;
}

export const sfx = {
  key() { if (throttle('key', 28)) tone({ freq: 1500 + Math.random() * 900, type: 'square', dur: 0.016, vol: 0.06 }); },
  blip() { if (throttle('blip', 70)) tone({ freq: 1250, type: 'sine', dur: 0.06, vol: 0.12, slide: 1.6 }); },
  click() { tone({ freq: 700, type: 'square', dur: 0.04, vol: 0.08 }); },
  enter() { tone({ freq: 520, type: 'square', dur: 0.05, vol: 0.08 }); tone({ freq: 780, type: 'square', dur: 0.06, vol: 0.08, delay: 0.05 }); },
  ok() { tone({ freq: 880, type: 'triangle', dur: 0.09, vol: 0.12 }); },
  line() { if (throttle('line', 50)) tone({ freq: 300 + Math.random() * 60, type: 'square', dur: 0.025, vol: 0.05 }); },
  granted() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.45, vol: 0.16, delay: i * 0.08 }));
    noise({ dur: 0.5, vol: 0.05, freq: 3000, sweep: 0.3, delay: 0.05 });
  },
  denied() { tone({ freq: 240, type: 'sawtooth', dur: 0.28, vol: 0.12, slide: 0.45 }); tone({ freq: 180, type: 'square', dur: 0.3, vol: 0.06, delay: 0.05, slide: 0.5 }); },
  whoosh() { if (throttle('whoosh', 400)) noise({ dur: 0.9, vol: 0.09, freq: 250, q: 0.8, sweep: 9 }); },
  glitch() {
    noise({ dur: 0.12, vol: 0.18, freq: 2400, q: 3, type: 'bandpass' });
    for (let i = 0; i < 5; i++) tone({ freq: 80 + Math.random() * 1800, type: 'square', dur: 0.025, vol: 0.07, delay: i * 0.025 });
  },
  boot() {
    tone({ freq: 55, type: 'sine', dur: 1.2, vol: 0.3, slide: 2.2 });
    noise({ dur: 0.7, vol: 0.06, freq: 6000, type: 'highpass' });
  },
  scan() { tone({ freq: 400, type: 'sine', dur: 1.1, vol: 0.08, slide: 3 }); noise({ dur: 1.1, vol: 0.04, freq: 800, sweep: 4 }); },
  alarm() { for (let i = 0; i < 6; i++) tone({ freq: i % 2 ? 620 : 880, type: 'square', dur: 0.12, vol: 0.09, delay: i * 0.14 }); },
  crash() {
    noise({ dur: 1.6, vol: 0.35, freq: 900, q: 0.6, sweep: 0.15 });
    tone({ freq: 160, type: 'sawtooth', dur: 1.8, vol: 0.22, slide: 0.18 });
    tone({ freq: 55, type: 'sine', dur: 2.2, vol: 0.4, slide: 0.5 });
    for (let i = 0; i < 14; i++) tone({ freq: 100 + Math.random() * 2400, type: 'square', dur: 0.03, vol: 0.08, delay: Math.random() * 1.2 });
  },
  fall() { noise({ dur: 1.4, vol: 0.14, freq: 2600, q: 1.2, sweep: 0.08 }); tone({ freq: 900, type: 'triangle', dur: 1.3, vol: 0.06, slide: 0.12 }); },
  drone() { tone({ freq: 48, type: 'sawtooth', dur: 4, vol: 0.12, attack: 0.6 }); tone({ freq: 72, type: 'sine', dur: 4, vol: 0.18, attack: 0.6 }); },
  transmit() { for (let i = 0; i < 10; i++) tone({ freq: 600 + i * 90, type: 'square', dur: 0.03, vol: 0.05, delay: i * 0.07 }); },
};
