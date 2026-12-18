// Графики на чистом SVG. Резиновые по ширине: линии через non-scaling-stroke,
// точки и подписи — HTML поверх, в процентах.
import { h } from './util.js';

let gid = 0;

/** Монотонная кубическая интерполяция (не «перелетает» за 0..100%) */
export function monoPath(pts) {
  const n = pts.length;
  if (!n) return '';
  if (n === 1) return `M${pts[0][0]},${pts[0][1]}`;
  const dx = [],
    m = [],
    t = [];
  for (let i = 0; i < n - 1; i++) {
    dx[i] = pts[i + 1][0] - pts[i][0];
    m[i] = (pts[i + 1][1] - pts[i][1]) / dx[i];
  }
  t[0] = m[0];
  t[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (m[i - 1] * m[i] <= 0) t[i] = 0;
    else t[i] = (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i]);
  }
  let d = `M${pts[0][0].toFixed(2)},${pts[0][1].toFixed(2)}`;
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    d += `C${(x0 + dx[i] / 3).toFixed(2)},${(y0 + (t[i] * dx[i]) / 3).toFixed(2)} ${(x1 - dx[i] / 3).toFixed(2)},${(y1 - (t[i + 1] * dx[i]) / 3).toFixed(2)} ${x1.toFixed(2)},${y1.toFixed(2)}`;
  }
  return d;
}

/** Разбить ряд на непрерывные сегменты (null = разрыв) */
const segments = (vals, xf, yf) => {
  const segs = [];
  let cur = [];
  vals.forEach((v, i) => {
    if (v == null) {
      if (cur.length) segs.push(cur);
      cur = [];
    } else cur.push([xf(i), yf(v)]);
  });
  if (cur.length) segs.push(cur);
  return segs;
};

/**
 * Линейный график.
 * points: [{ v: 0..1|null, tip, label }]
 */
export function lineChart(points, { height = 180, avg = null, yTicks = [0, 0.5, 1], fmt = (v) => `${Math.round(v * 100)}%`, xEvery = 0, area = true, cls = '' } = {}) {
  const n = points.length || 1;
  const W = 1000,
    H = 100;
  const xf = (i) => ((i + 0.5) / n) * W;
  const yf = (v) => H - 4 - v * (H - 8);
  const segs = segments(
    points.map((p) => p.v),
    xf,
    yf,
  );
  const id = `g${++gid}`;
  const lines = segs.map((s) => monoPath(s)).join(' ');
  const areas = area
    ? segs
        .filter((s) => s.length > 1)
        .map((s) => `${monoPath(s)}L${s[s.length - 1][0]},${H}L${s[0][0]},${H}Z`)
        .join(' ')
    : '';
  let last = -1;
  points.forEach((p, i) => p.v != null && (last = i));
  const grid = yTicks
    .map((v) => `<div class="gl" style="bottom:${((4 + v * (H - 8)) / H) * 100}%"><span>${fmt(v)}</span></div>`)
    .join('');
  const hits = points
    .map((p, i) => (p.tip ? `<i style="left:${(i / n) * 100}%;width:${100 / n}%" data-tip="${h(p.tip)}"></i>` : ''))
    .join('');
  const xl = xEvery
    ? points
        .map((p, i) => (p.label != null && (i % xEvery === 0 || i === n - 1) ? `<span style="left:${((i + 0.5) / n) * 100}%">${h(p.label)}</span>` : ''))
        .join('')
    : '';
  const avgLine =
    avg != null ? `<div class="avg" style="bottom:${((4 + avg * (H - 8)) / H) * 100}%"><span>⌀ ${fmt(avg)}</span></div>` : '';
  const dot =
    last >= 0 ? `<div class="cdot" style="left:${((last + 0.5) / n) * 100}%;bottom:${((H - yf(points[last].v)) / H) * 100}%"></div>` : '';
  return `<div class="chart line ${cls}" style="height:${height}px">
    <div class="grid">${grid}</div>${avgLine}
    <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="var(--accent)" stop-opacity=".22"/>
        <stop offset="1" stop-color="var(--accent)" stop-opacity="0"/>
      </linearGradient></defs>
      ${area ? `<path class="area" d="${areas}" fill="url(#${id})"/>` : ''}
      <path class="ln" d="${lines}" vector-effect="non-scaling-stroke"/>
    </svg>
    ${dot}<div class="hits">${hits}</div>
    ${xl ? `<div class="xl">${xl}</div>` : ''}
  </div>`;
}

/** Кольцо прогресса */
export function ring(p, { size = 156, stroke = 6, label = '', sub = '', animate = false } = {}) {
  const r = 50 - stroke / 2 - 1;
  const v = Math.max(0, Math.min(1, p || 0)) * 100;
  return `<div class="ring ${animate ? 'anim' : ''}" style="width:${size}px;height:${size}px;--p:${v.toFixed(2)}">
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <circle class="trk" cx="50" cy="50" r="${r}" stroke-width="${stroke}" pathLength="100"/>
      <circle class="arc" cx="50" cy="50" r="${r}" stroke-width="${stroke}" pathLength="100" stroke-dasharray="${v.toFixed(2)} 100" transform="rotate(-90 50 50)"/>
      ${Array.from({ length: 4 }, (_, i) => `<line class="tk" x1="50" y1="${stroke + 3}" x2="50" y2="${stroke + 6}" transform="rotate(${i * 90} 50 50)"/>`).join('')}
    </svg>
    <div class="ring-c">${label}${sub ? `<small>${sub}</small>` : ''}</div>
  </div>`;
}

/** Вертикальные столбики: [{ v: 0..1|null, label, tip, hl }] */
export function bars(items, { height = 140, fmt = (v) => `${Math.round(v * 100)}%`, showVal = true } = {}) {
  return `<div class="chart bars" style="height:${height}px">
    ${items
      .map(
        (it) => `<div class="bar ${it.hl ? 'hl' : ''}" ${it.tip ? `data-tip="${h(it.tip)}"` : ''}>
        <div class="bar-t">${showVal && it.v != null ? fmt(it.v) : ''}</div>
        <div class="bar-c"><i style="height:${it.v == null ? 0 : Math.max(2, it.v * 100)}%"></i></div>
        <div class="bar-l">${h(it.label)}</div>
      </div>`,
      )
      .join('')}
  </div>`;
}

/** Горизонтальная полоса процента */
export const meter = (v, cls = '') =>
  `<div class="meter ${cls}"><i style="width:${v == null ? 0 : Math.round(v * 100)}%"></i></div>`;

/** Мини-спарклайн */
export function spark(vals, { w = 120, hgt = 28 } = {}) {
  const n = vals.length;
  if (!n) return '';
  const xf = (i) => (n === 1 ? w / 2 : (i / (n - 1)) * w);
  const yf = (v) => hgt - 2 - v * (hgt - 4);
  const segs = segments(vals, xf, yf);
  return `<svg class="spark" viewBox="0 0 ${w} ${hgt}" width="${w}" height="${hgt}" aria-hidden="true"><path d="${segs.map(monoPath).join(' ')}"/></svg>`;
}

/** Карта года — недели столбцами */
export function heatmap(cells, { weekStart = 1, monthLabel } = {}) {
  // cells: [{ d: Date, v: 0..1|null, tip }]
  if (!cells.length) return '';
  const first = cells[0].d;
  const offset = (first.getDay() - weekStart + 7) % 7;
  const cols = Math.ceil((cells.length + offset) / 7);
  let html = '';
  const months = [];
  cells.forEach((c, i) => {
    const idx = i + offset;
    const col = Math.floor(idx / 7);
    const row = idx % 7;
    if (c.d.getDate() === 1) months.push([col, c.d.getMonth()]);
    const lvl = c.v == null ? 'n' : c.v === 0 ? 0 : c.v < 0.34 ? 1 : c.v < 0.67 ? 2 : c.v < 1 ? 3 : 4;
    html += `<i class="l${lvl}" style="grid-column:${col + 1};grid-row:${row + 1}" ${c.tip ? `data-tip="${h(c.tip)}"` : ''}></i>`;
  });
  const ml = months.map(([c, m]) => `<span style="grid-column:${c + 1}">${monthLabel(m)}</span>`).join('');
  return `<div class="heat-wrap" data-scroll-key="heat"><div class="heat-m" style="grid-template-columns:repeat(${cols},var(--hc))">${ml}</div>
    <div class="heat" style="grid-template-columns:repeat(${cols},var(--hc))">${html}</div></div>`;
}
