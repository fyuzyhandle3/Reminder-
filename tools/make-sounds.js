// Звук системного уведомления для Android/iOS (chime.wav).
// Тот же колокольчик, что в приложении: две мягкие ноты + лёгкий «зал».
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const RATE = 44100;
const DUR = 2.8;
const N = Math.floor(RATE * DUR);
const dry = new Float32Array(N);

function bell(f, t0, g, d) {
  const parts = [
    [1, 1, d],
    [2.0, 0.22, d * 0.45],
    [3.01, 0.08, d * 0.25],
    [4.2, 0.04, d * 0.12],
  ];
  const s0 = Math.floor(t0 * RATE);
  for (let i = s0; i < N; i++) {
    const t = (i - s0) / RATE;
    const att = Math.min(1, t / 0.004);
    let v = 0;
    for (const [m, a, dd] of parts) v += a * Math.exp(-t / (dd / 4.6)) * Math.sin(2 * Math.PI * f * m * t);
    dry[i] += v * g * att;
  }
}
function thump(t0, g) {
  const s0 = Math.floor(t0 * RATE);
  let ph = 0;
  for (let i = s0; i < N; i++) {
    const t = (i - s0) / RATE;
    const f = 55 * Math.pow(40 / 55, Math.min(1, t / 0.4));
    ph += (2 * Math.PI * f) / RATE;
    dry[i] += Math.sin(ph) * g * Math.min(1, t / 0.02) * Math.exp(-t / 0.13);
  }
}

thump(0, 0.35);
bell(659.25, 0.0, 0.5, 1.9);
bell(987.77, 0.2, 0.38, 2.2);

// простой ревербератор Шрёдера
function reverb(x) {
  const combs = [1557, 1617, 1491, 1422].map((n) => ({ buf: new Float32Array(n), i: 0, fb: 0.78, lp: 0 }));
  const aps = [225, 556].map((n) => ({ buf: new Float32Array(n), i: 0 }));
  const y = new Float32Array(x.length);
  for (let n = 0; n < x.length; n++) {
    let s = 0;
    for (const c of combs) {
      const out = c.buf[c.i];
      c.lp = out * 0.6 + c.lp * 0.4;
      c.buf[c.i] = x[n] + c.lp * c.fb;
      c.i = (c.i + 1) % c.buf.length;
      s += out;
    }
    s *= 0.25;
    for (const a of aps) {
      const b = a.buf[a.i];
      const v = -s + b;
      a.buf[a.i] = s + b * 0.5;
      a.i = (a.i + 1) % a.buf.length;
      s = v;
    }
    y[n] = s;
  }
  return y;
}
const wet = reverb(dry);
const outF = new Float32Array(N);
let peak = 0;
for (let i = 0; i < N; i++) {
  const fade = i > N - RATE * 0.3 ? (N - i) / (RATE * 0.3) : 1;
  outF[i] = (dry[i] * 0.8 + wet[i] * 0.45) * fade;
  peak = Math.max(peak, Math.abs(outF[i]));
}

const buf = Buffer.alloc(44 + N * 2);
buf.write('RIFF', 0);
buf.writeUInt32LE(36 + N * 2, 4);
buf.write('WAVE', 8);
buf.write('fmt ', 12);
buf.writeUInt32LE(16, 16);
buf.writeUInt16LE(1, 20);
buf.writeUInt16LE(1, 22);
buf.writeUInt32LE(RATE, 24);
buf.writeUInt32LE(RATE * 2, 28);
buf.writeUInt16LE(2, 32);
buf.writeUInt16LE(16, 34);
buf.write('data', 36);
buf.writeUInt32LE(N * 2, 40);
for (let i = 0; i < N; i++) buf.writeInt16LE(Math.round((outF[i] / peak) * 0.82 * 32767), 44 + i * 2);

const targets = [path.join(root, 'build', 'chime.wav')];
const raw = path.join(root, 'android', 'app', 'src', 'main', 'res', 'raw');
if (fs.existsSync(path.join(root, 'android'))) targets.push(path.join(raw, 'chime.wav'));
const ios = path.join(root, 'ios', 'App', 'App');
if (fs.existsSync(ios)) targets.push(path.join(ios, 'chime.wav'));
for (const f of targets) {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, buf);
}
console.log('chime.wav →', targets.join(', '));
