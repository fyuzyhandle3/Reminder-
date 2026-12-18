// Мелкие помощники: даты, строки, числа.

export const pad = (n) => String(n).padStart(2, '0');

/** Date -> 'YYYY-MM-DD' в локальном времени */
export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** 'YYYY-MM-DD' -> Date (полночь, локально) */
export const parseYmd = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const today = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};
export const todayKey = () => ymd(new Date());

export const addDays = (d, n) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
export const addMonths = (y, m, n) => {
  const d = new Date(y, m + n, 1);
  return [d.getFullYear(), d.getMonth()];
};
export const daysInMonth = (y, m) => new Date(y, m + 1, 0).getDate();
export const sameDay = (a, b) => ymd(a) === ymd(b);

/** Начало недели для даты при weekStart (0 = Вс, 1 = Пн) */
export const startOfWeek = (d, weekStart = 1) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  const diff = (x.getDay() - weekStart + 7) % 7;
  return addDays(x, -diff);
};

/** Номер дня в году (1..366) */
export const dayOfYear = (d) => {
  const start = new Date(d.getFullYear(), 0, 0);
  return Math.floor((d - start) / 864e5);
};
export const daysInYear = (y) => (new Date(y, 1, 29).getMonth() === 1 ? 366 : 365);

/** ISO-неделя */
export const isoWeek = (d) => {
  const x = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = x.getUTCDay() || 7;
  x.setUTCDate(x.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(x.getUTCFullYear(), 0, 1));
  return Math.ceil(((x - y0) / 864e5 + 1) / 7);
};

/** 'HH:MM' -> минуты от полуночи */
export const hm = (s) => {
  if (!s) return null;
  const [h, m] = s.split(':').map(Number);
  return h * 60 + m;
};
export const fmtHm = (mins) => `${pad(Math.floor(mins / 60) % 24)}:${pad(mins % 60)}`;

/** Дата + 'HH:MM' -> Date */
export const at = (dateKey, time) => {
  const d = parseYmd(dateKey);
  const [h, m] = time.split(':').map(Number);
  d.setHours(h, m, 0, 0);
  return d;
};

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const round = (v, p = 0) => Math.round(v * 10 ** p) / 10 ** p;
export const sum = (arr) => arr.reduce((a, b) => a + b, 0);
export const avg = (arr) => (arr.length ? sum(arr) / arr.length : null);

export const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const h = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

export const debounce = (fn, ms) => {
  let t;
  return (...a) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...a), ms);
  };
};

/** Простой детерминированный хэш строки -> int (для id уведомлений) */
export const hash = (s) => {
  let x = 2166136261;
  for (let i = 0; i < s.length; i++) {
    x ^= s.charCodeAt(i);
    x = Math.imul(x, 16777619);
  }
  return Math.abs(x) % 2147483000;
};

/** Ключ только что переключённого элемента — для короткой анимации */
export const flash = { key: null };

export const qs = (sel, root = document) => root.querySelector(sel);
export const qsa = (sel, root = document) => [...root.querySelectorAll(sel)];
