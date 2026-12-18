// Щелчок отметки — как у физической кнопки: короткий удар возбуждает
// несколько затухающих резонансов корпуса. Отметка — «нажал-отпустил»,
// снятие — один короткий щелчок ниже. Всё пропущено через мягкий фильтр,
// чтобы звук был приглушённым, без звона.

// [частота, громкость, затухание до −60 дБ в секундах]
const PRESS = [
  [1180, 1, 0.016],
  [1650, 0.45, 0.012],
  [2380, 0.14, 0.008],
  [3950, 0.06, 0.005],
  [610, 0.04, 0.035],
  [185, 0.22, 0.022],
];
const RELEASE = [
  [1480, 1, 0.012],
  [1960, 0.4, 0.01],
  [3300, 0.1, 0.006],
  [700, 0.035, 0.03],
  [230, 0.16, 0.018],
];

function hit(d, sr, at, modes, gain, pitch, rnd) {
  const i0 = Math.round(at * sr);
  const att = sr * 0.00035; // мягкая атака — без цифрового «тика»
  for (const [f, a, t60] of modes) {
    const w = (2 * Math.PI * f * pitch) / sr;
    const k = 6.9078 / (t60 * sr); // ln(1000)
    const ph = rnd() * 2 * Math.PI;
    const n = Math.min(d.length - i0, Math.round(t60 * sr));
    for (let i = 0; i < n; i++) d[i0 + i] += gain * a * Math.exp(-k * i) * Math.sin(w * i + ph) * Math.min(1, i / att);
  }
  // сам удар: доля миллисекунды шума
  const nl = Math.round(sr * 0.0012);
  for (let i = 0; i < nl && i0 + i < d.length; i++) d[i0 + i] += gain * 0.45 * (rnd() * 2 - 1) * (1 - i / nl) * Math.min(1, i / att);
}

function lowpass(d, sr, fc) {
  const a = 1 - Math.exp((-2 * Math.PI * fc) / sr);
  for (let pass = 0; pass < 2; pass++) {
    let y = 0;
    for (let i = 0; i < d.length; i++) d[i] = y += (d[i] - y) * a;
  }
}

/** Отрисовать щелчок в массив. kind: 'tick' | 'untick' */
export function renderClick(sr, kind = 'tick', rnd = Math.random) {
  const tick = kind === 'tick';
  const d = new Float32Array(Math.round(sr * (tick ? 0.12 : 0.06)));
  const j = () => 1 + (rnd() - 0.5) * 0.05;
  if (tick) {
    hit(d, sr, 0, PRESS, 1, j(), rnd);
    hit(d, sr, 0.06 + (rnd() - 0.5) * 0.008, RELEASE, 0.75, j(), rnd);
  } else {
    hit(d, sr, 0, RELEASE, 1, 0.8 * j(), rnd);
  }
  lowpass(d, sr, tick ? 3300 : 2800);
  let pk = 0;
  for (const v of d) pk = Math.max(pk, Math.abs(v));
  for (let i = 0; i < d.length; i++) d[i] /= pk || 1;
  return d;
}
