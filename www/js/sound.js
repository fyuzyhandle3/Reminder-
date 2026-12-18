// Звук. Всё синтезируется Web Audio — никаких файлов, мягко и тихо.
// startup  — тёплый «запуск»: низкий толчок, раскрывающийся аккорд и пара колокольчиков
// hover    — глухой низкий отклик с вибрацией, как тактильный моторчик
// tick     — отметка выполнено / untick — снятие (щелчки из clicks.js)
// chime    — напоминание, success — все привычки дня закрыты
import { renderClick } from './clicks.js';

let cfg = () => ({ sound: true, volume: 0.7, soundHover: true, soundClick: true, soundStartup: true, soundRemind: true });
export const configureSound = (fn) => (cfg = fn);

let ctx = null;
let out, verbIn, noiseBuf;
const lastPlay = {};

const AC = () => window.AudioContext || window.webkitAudioContext;

function build() {
  if (ctx) return ctx;
  const C = AC();
  if (!C) return null;
  ctx = new C({ latencyHint: 'interactive' });

  out = ctx.createGain();
  out.gain.value = 0.8;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -20;
  comp.knee.value = 14;
  comp.ratio.value = 3;
  comp.attack.value = 0.004;
  comp.release.value = 0.3;
  // мягкий срез верха — убирает цифровую резкость
  const tone = ctx.createBiquadFilter();
  tone.type = 'highshelf';
  tone.frequency.value = 6500;
  tone.gain.value = -6;
  out.connect(tone).connect(comp).connect(ctx.destination);

  const verb = ctx.createConvolver();
  verb.buffer = impulse(3.2, 2.4);
  verbIn = ctx.createGain();
  const verbOut = ctx.createGain();
  verbOut.gain.value = 0.5;
  verbIn.connect(verb).connect(verbOut).connect(out);

  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const nd = noiseBuf.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  return ctx;
}

/** Синтетический «зал»: шум с экспоненциальным затуханием, хвост темнеет со временем */
function impulse(sec, decay) {
  const rate = ctx.sampleRate;
  const len = Math.floor(rate * sec);
  const buf = ctx.createBuffer(2, len, rate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const p = i / len;
      const a = 0.9 - p * 0.75; // фильтр закрывается к концу
      lp += (Math.random() * 2 - 1 - lp) * a;
      d[i] = lp * Math.pow(1 - p, decay) * (i < rate * 0.012 ? i / (rate * 0.012) : 1);
    }
  }
  return buf;
}

const vol = () => {
  const c = cfg();
  return c.sound ? c.volume : 0;
};

/** Запуск контекста. Возвращает true, если звук реально может играть */
export async function unlock() {
  if (!build()) return false;
  // iOS не отвечает на resume() вне настоящего жеста — не ждём вечно
  if (ctx.state !== 'running') await Promise.race([ctx.resume().catch(() => {}), new Promise((r) => setTimeout(r, 300))]);
  return ctx.state === 'running';
}
export const audioReady = () => !!ctx && ctx.state === 'running';

/** Пробуем «тихо» стартовать без жеста (в Electron и нативных обёртках сработает) */
export async function tryAutoStart() {
  if (!build()) return false;
  if (ctx.state === 'running') return true;
  const p = ctx.resume().catch(() => {});
  await Promise.race([p, new Promise((r) => setTimeout(r, 160))]);
  return ctx.state === 'running';
}

function osc({ type = 'sine', f, f2, glide = 0.1, t, a = 0.005, d = 0.3, g = 0.1, dest, detune = 0, hold = 0 }) {
  g = Math.max(g, 0.0002);
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + glide);
  o.detune.value = detune;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(g, t + a);
  if (hold) amp.gain.setValueAtTime(g, t + a + hold);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + d);
  o.connect(amp).connect(dest || out);
  o.start(t);
  o.stop(t + a + hold + d + 0.05);
  return amp;
}

function noise({ t, d = 0.05, g = 0.05, type = 'lowpass', f = 800, f2, q = 0.7, a = 0.002, dest }) {
  g = Math.max(g, 0.0002);
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf;
  s.loop = true;
  const fl = ctx.createBiquadFilter();
  fl.type = type;
  fl.frequency.setValueAtTime(f, t);
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + d);
  fl.Q.value = q;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(g, t + a);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  s.connect(fl).connect(amp).connect(dest || out);
  s.start(t, Math.random() * 0.5);
  s.stop(t + a + d + 0.05);
}

/** Колокольчик: основной тон + негармонические обертона */
function bell(f, t, g, d = 1.6, dest, send = 0.6) {
  const bus = ctx.createGain();
  bus.gain.value = 1;
  bus.connect(dest || out);
  const s = ctx.createGain();
  s.gain.value = send;
  bus.connect(s).connect(verbIn);
  osc({ f, t, a: 0.004, d, g, dest: bus });
  osc({ f: f * 2.0, t, a: 0.003, d: d * 0.45, g: g * 0.22, dest: bus });
  osc({ f: f * 3.01, t, a: 0.002, d: d * 0.25, g: g * 0.08, dest: bus });
  osc({ f: f * 4.2, t, a: 0.002, d: d * 0.12, g: g * 0.04, dest: bus });
}

const throttle = (name, ms) => {
  const now = performance.now();
  if (lastPlay[name] && now - lastPlay[name] < ms) return true;
  lastPlay[name] = now;
  return false;
};

const level = (v) => {
  const g = ctx.createGain();
  g.gain.value = v;
  g.connect(out);
  return g;
};

/* ───────── публичные звуки ───────── */

export function startup() {
  const c = cfg();
  if (!c.sound || !c.soundStartup || !audioReady()) return;
  const t = ctx.currentTime + 0.04;
  const v = vol();
  const bus = level(v);

  // 1. низкий «толчок» питания
  const sub = ctx.createBiquadFilter();
  sub.type = 'lowpass';
  sub.frequency.value = 200;
  sub.connect(bus);
  osc({ f: 62, f2: 38, glide: 0.5, t, a: 0.015, d: 0.9, g: 0.5, dest: sub });

  // 2. «вдох» — фильтрованный шум, поднимающийся вверх
  noise({ t: t + 0.05, a: 0.55, d: 0.9, g: 0.035, type: 'bandpass', f: 380, f2: 2600, q: 0.8, dest: verbIn });

  // 3. раскрывающийся аккорд (D: D3 A3 D4 F#4 A4 E5)
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.Q.value = 0.5;
  lp.frequency.setValueAtTime(320, t);
  lp.frequency.exponentialRampToValueAtTime(2800, t + 1.0);
  lp.frequency.exponentialRampToValueAtTime(1100, t + 2.6);
  const padBus = ctx.createGain();
  padBus.gain.value = 0.9;
  lp.connect(padBus).connect(bus);
  const send = ctx.createGain();
  send.gain.value = 0.55 * v;
  lp.connect(send).connect(verbIn);
  const notes = [146.83, 220.0, 293.66, 369.99, 440.0, 659.25];
  notes.forEach((f, i) => {
    const st = t + 0.08 + i * 0.055;
    const g = 0.07 / (1 + i * 0.28);
    [-6, 6].forEach((dt, j) => {
      const o = ctx.createOscillator();
      o.type = j ? 'triangle' : 'sine';
      o.frequency.value = f;
      o.detune.value = dt;
      const a = ctx.createGain();
      a.gain.setValueAtTime(0.0001, st);
      a.gain.exponentialRampToValueAtTime(Math.max(g, 0.0002), st + 0.5);
      a.gain.exponentialRampToValueAtTime(g * 0.55, st + 1.3);
      a.gain.exponentialRampToValueAtTime(0.0001, st + 3.0);
      o.connect(a).connect(lp);
      o.start(st);
      o.stop(st + 3.1);
    });
  });

  // 4. два чистых колокольчика сверху
  bell(880, t + 0.5, 0.05 * v, 1.8, null, 0.9);
  bell(1318.5, t + 0.74, 0.03 * v, 1.6, null, 1);
}

/** Глухой тактильный отклик при наведении на разделы */
export function hover() {
  const c = cfg();
  if (!c.sound || !c.soundHover || !audioReady()) return;
  if (throttle('hover', 55)) return;
  const t = ctx.currentTime + 0.005;
  const v = vol() * 0.6;
  const f0 = 88 * (1 + (Math.random() - 0.5) * 0.05);

  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 520;
  lp.Q.value = 0.9;
  // амплитудная «вибрация» ~32 Гц
  const am = ctx.createGain();
  am.gain.value = 1;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 32;
  const depth = ctx.createGain();
  depth.gain.value = 0.35;
  lfo.connect(depth).connect(am.gain);
  lfo.start(t);
  lfo.stop(t + 0.25);
  am.connect(lp).connect(level(v));

  osc({ f: f0, f2: f0 * 0.6, glide: 0.11, t, a: 0.004, d: 0.17, g: 0.32, dest: am });
  osc({ f: f0 * 2.02, f2: f0 * 1.3, glide: 0.08, t, a: 0.003, d: 0.07, g: 0.07, dest: am });
  noise({ t, d: 0.035, g: 0.05, f: 280, q: 0.6, dest: am });
}

/* Щелчки отметок считаются один раз (по 4 варианта, чтобы не звучали одинаково) */
const clickPool = { tick: [], untick: [] };
function clickBuf(kind) {
  const pool = clickPool[kind];
  if (pool.length < 4) {
    const data = renderClick(ctx.sampleRate, kind);
    const b = ctx.createBuffer(1, data.length, ctx.sampleRate);
    b.copyToChannel(data, 0);
    pool.push(b);
    return b;
  }
  return pool[(Math.random() * pool.length) | 0];
}
function playBuf(buf, g, send = 0) {
  const s = ctx.createBufferSource();
  s.buffer = buf;
  const a = ctx.createGain();
  a.gain.value = g;
  s.connect(a).connect(out);
  if (send) {
    const v = ctx.createGain();
    v.gain.value = send;
    a.connect(v).connect(verbIn);
  }
  s.start(ctx.currentTime + 0.002);
}

/** Отметка выполнено — приглушённое «нажал-отпустил» */
export function tick() {
  const c = cfg();
  if (!c.sound || !c.soundClick || !audioReady()) return;
  if (throttle('tick', 30)) return;
  playBuf(clickBuf('tick'), 0.2 * vol(), 0.05);
}

/** Снятие отметки — один короткий щелчок ниже */
export function untick() {
  const c = cfg();
  if (!c.sound || !c.soundClick || !audioReady()) return;
  if (throttle('tick', 30)) return;
  playBuf(clickBuf('untick'), 0.16 * vol(), 0.03);
}

/** Тихий щелчок для переключателей и кнопок */
export function click() {
  const c = cfg();
  if (!c.sound || !c.soundClick || !audioReady()) return;
  if (throttle('click', 25)) return;
  const t = ctx.currentTime + 0.002;
  const bus = level(vol() * 0.8);
  osc({ f: 1100, f2: 800, glide: 0.02, t, a: 0.001, d: 0.03, g: 0.04, dest: bus });
  osc({ f: 140, f2: 90, glide: 0.04, t, a: 0.002, d: 0.05, g: 0.07, dest: bus });
}

/** Открытие окна/листа — мягкий «вдох» */
export function open() {
  const c = cfg();
  if (!c.sound || !c.soundClick || !audioReady()) return;
  const t = ctx.currentTime + 0.003;
  const bus = level(vol());
  noise({ t, a: 0.04, d: 0.18, g: 0.035, type: 'bandpass', f: 300, f2: 1400, q: 0.9, dest: bus });
  osc({ f: 150, f2: 100, glide: 0.12, t, a: 0.006, d: 0.16, g: 0.08, dest: bus });
}
export function close() {
  const c = cfg();
  if (!c.sound || !c.soundClick || !audioReady()) return;
  const t = ctx.currentTime + 0.003;
  const bus = level(vol());
  noise({ t, a: 0.02, d: 0.12, g: 0.025, type: 'bandpass', f: 1200, f2: 300, q: 0.9, dest: bus });
}

/** Напоминание: две мягкие ноты с хвостом, повтор тише */
export function chime() {
  const c = cfg();
  if (!c.sound || !c.soundRemind || !audioReady()) return;
  const t = ctx.currentTime + 0.05;
  const v = vol();
  const bus = level(1);
  osc({ f: 55, f2: 40, glide: 0.4, t, a: 0.02, d: 0.6, g: 0.18 * v, dest: bus });
  bell(659.25, t, 0.09 * v, 1.9, bus, 0.7);
  bell(987.77, t + 0.2, 0.07 * v, 2.2, bus, 0.8);
  bell(659.25, t + 1.1, 0.04 * v, 1.6, bus, 0.8);
  bell(987.77, t + 1.3, 0.03 * v, 2.0, bus, 0.9);
}

/** Все привычки дня выполнены */
export function success() {
  const c = cfg();
  if (!c.sound || !audioReady()) return;
  const t = ctx.currentTime + 0.05;
  const v = vol();
  [587.33, 739.99, 880, 1174.66].forEach((f, i) => bell(f, t + i * 0.085, (0.055 - i * 0.007) * v, 1.6, null, 0.8));
  osc({ f: 73.4, f2: 73.4, t, a: 0.05, d: 1.2, g: 0.1 * v });
}

/* ───────── тактильный отклик ───────── */
export function haptic(kind = 'light') {
  try {
    const H = window.Capacitor?.Plugins?.Haptics;
    if (H && window.Capacitor.isNativePlatform?.()) {
      H.impact({ style: kind === 'medium' ? 'MEDIUM' : 'LIGHT' });
      return;
    }
    if (navigator.vibrate && matchMedia('(pointer: coarse)').matches) navigator.vibrate(kind === 'medium' ? 14 : 7);
  } catch {}
}
