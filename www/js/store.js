// Состояние приложения: загрузка, сохранение, действия.
import { uid, todayKey, ymd, addDays, today, debounce } from './util.js';

const KEY = 'reminder.state.v1';

export const DEFAULT_SETTINGS = {
  lang: 'ru',
  theme: 'light', // light | dark | auto
  glass: true, // матовое стекло (в тёмной теме по умолчанию)
  glassLight: false,
  backdrop: 'graphite', // graphite | night | smoke | steel | desktop | custom
  wallpaper: '', // dataURL своего фона
  blur: 28,
  accent: 'mono', // mono | amber | ice | signal | moss | custom
  accentCustom: '#d4a72c',
  font: 'onest', // onest | geologica | manrope | mono | system
  radius: 8,
  density: 'normal',
  sound: true,
  volume: 0.7,
  soundStartup: true,
  soundHover: true,
  soundClick: true,
  soundRemind: true,
  intro: true,
  notify: true,
  weekStart: 1,
  autostart: false,
  closeToTray: true,
  taskbarProgress: false,
};

const blank = () => ({
  v: 1,
  created: todayKey(),
  habits: [],
  checks: {}, // { 'YYYY-MM-DD': { habitId: 1 } }
  well: {}, // { 'YYYY-MM-DD': { mood, sleep, note } }
  tasks: [],
  goals: [],
  snoozes: [], // { key, at, title, body, kind, ref, date }
  fired: {}, // key -> timestamp
  settings: { ...DEFAULT_SETTINGS },
});

/** Стартовый набор — как в таблице с фото, только без «истории» */
export const seed = (s) => {
  const d = todayKey();
  const all = [0, 1, 2, 3, 4, 5, 6];
  const H = (name, icon, time = '', days = all) => ({ id: uid(), name, icon, days, time, created: d, archived: false });
  s.habits = [
    H('Подъём в 06:00', 'alarm', '06:00'),
    H('Спорт', 'dumbbell', '07:00', [1, 3, 5, 6]),
    H('Чтение — 20 страниц', 'book', '21:30'),
    H('Планирование дня', 'calendar', '08:00'),
    H('Без соцсетей до 12:00', 'phoneoff'),
    H('Работа над проектом', 'target', '', [1, 2, 3, 4, 5]),
    H('Без алкоголя', 'ban'),
    H('Дневник целей', 'pen', '22:30'),
  ];
  const goal = {
    id: uid(),
    title: 'Пробежать 10 км без остановки',
    deadline: ymd(addDays(today(), 75)),
    created: d,
    steps: [
      { id: uid(), t: 'Бег 3 раза в неделю по 3 км', done: true },
      { id: uid(), t: 'Выйти на 5 км', done: false },
      { id: uid(), t: 'Длинная пробежка 8 км', done: false },
      { id: uid(), t: 'Забег на 10 км', done: false },
    ],
  };
  s.goals = [goal];
  s.tasks = [
    { id: uid(), title: 'Разобрать почту', date: d, time: '09:00', dur: 30, remind: 5, repeat: 'weekdays', note: '', goal: '', prio: 0, done: {} },
    { id: uid(), title: 'Пробежка 4 км', date: d, time: '18:30', dur: 40, remind: 15, repeat: 'none', note: '', goal: goal.id, prio: 1, done: {} },
    { id: uid(), title: 'Купить продукты на неделю', date: d, time: '', dur: 0, remind: null, repeat: 'none', note: '', goal: '', prio: 0, done: {} },
  ];
  return s;
};

const normalize = (s) => {
  s.settings = { ...DEFAULT_SETTINGS, ...(s.settings || {}) };
  for (const k of ['habits', 'tasks', 'goals', 'snoozes']) s[k] ||= [];
  for (const k of ['checks', 'well', 'fired']) s[k] ||= {};
  // отметка раньше даты создания = привычка ведётся с того дня (иначе она не попадает в статистику)
  for (const [d, day] of Object.entries(s.checks)) for (const hb of s.habits) if (day[hb.id] && d < hb.created) hb.created = d;
  return s;
};

const load = () => {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    return normalize(JSON.parse(raw));
  } catch (e) {
    console.warn('state load failed', e);
    return null;
  }
};

export let state = load();
export const firstRun = !state;
if (!state) state = seed(blank());

const listeners = new Set();
/** Номер ревизии — растёт при каждом изменении (для кэшей) */
export let rev = 0;
export const subscribe = (fn) => listeners.add(fn);

const persist = debounce(() => {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('save failed', e);
  }
}, 250);

/** Изменить состояние и перерисовать */
export const mutate = (fn, { silent = false } = {}) => {
  fn(state);
  rev++;
  persist();
  if (!silent) listeners.forEach((l) => l());
};

export const replaceState = (next) => {
  state = normalize(next);
  rev++;
  persist();
  listeners.forEach((l) => l());
};

export const resetAll = () => {
  const keep = state.settings;
  replaceState({ ...blank(), settings: keep });
};

export const flush = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {}
};
window.addEventListener('beforeunload', flush);
document.addEventListener('visibilitychange', () => document.hidden && flush());

/* ───────── действия ───────── */

export const isChecked = (date, hid) => !!state.checks[date]?.[hid];

export const toggleCheck = (date, hid) => {
  let now;
  mutate((s) => {
    const day = (s.checks[date] ||= {});
    now = !day[hid];
    if (now) day[hid] = 1;
    else delete day[hid];
    if (!Object.keys(day).length) delete s.checks[date];
    const hb = s.habits.find((x) => x.id === hid);
    if (now && hb && date < hb.created) hb.created = date;
  });
  return now;
};

export const setWell = (date, patch) =>
  mutate((s) => {
    const w = (s.well[date] ||= {});
    Object.assign(w, patch);
    for (const k of Object.keys(w)) if (w[k] === null || w[k] === '' || w[k] === undefined) delete w[k];
    if (!Object.keys(w).length) delete s.well[date];
  });

export const saveHabit = (h) =>
  mutate((s) => {
    const i = s.habits.findIndex((x) => x.id === h.id);
    if (i >= 0) s.habits[i] = { ...s.habits[i], ...h };
    else s.habits.push({ id: uid(), created: todayKey(), archived: false, ...h });
  });

export const deleteHabit = (id) =>
  mutate((s) => {
    s.habits = s.habits.filter((x) => x.id !== id);
    for (const d in s.checks) {
      delete s.checks[d][id];
      if (!Object.keys(s.checks[d]).length) delete s.checks[d];
    }
  });

export const moveHabit = (id, dir) =>
  mutate((s) => {
    const i = s.habits.findIndex((x) => x.id === id);
    if (i < 0) return;
    let j = i + dir;
    while (j >= 0 && j < s.habits.length && !!s.habits[j].archived !== !!s.habits[i].archived) j += dir;
    if (j < 0 || j >= s.habits.length) return;
    [s.habits[i], s.habits[j]] = [s.habits[j], s.habits[i]];
  });

export const saveTask = (t) =>
  mutate((s) => {
    const i = s.tasks.findIndex((x) => x.id === t.id);
    if (i >= 0) s.tasks[i] = { ...s.tasks[i], ...t };
    else s.tasks.push({ id: uid(), dur: 0, remind: null, repeat: 'none', note: '', goal: '', prio: 0, done: {}, ...t });
  });

export const deleteTask = (id) => mutate((s) => void (s.tasks = s.tasks.filter((x) => x.id !== id)));

export const toggleTask = (id, date) => {
  let now;
  mutate((s) => {
    const tk = s.tasks.find((x) => x.id === id);
    if (!tk) return;
    tk.done ||= {};
    now = !tk.done[date];
    if (now) tk.done[date] = 1;
    else delete tk.done[date];
  });
  return now;
};

export const saveGoal = (g) =>
  mutate((s) => {
    const i = s.goals.findIndex((x) => x.id === g.id);
    if (i >= 0) s.goals[i] = { ...s.goals[i], ...g };
    else s.goals.push({ id: uid(), created: todayKey(), steps: [], ...g });
  });

export const deleteGoal = (id) =>
  mutate((s) => {
    s.goals = s.goals.filter((x) => x.id !== id);
    s.tasks.forEach((t) => t.goal === id && (t.goal = ''));
  });

export const setting = (k, v) => mutate((s) => void (s.settings[k] = v));

/** Демо-история: случайные отметки за 60 дней с реалистичной «характерностью» */
export const fillDemo = () =>
  mutate((s) => {
    const t0 = today();
    const start = addDays(t0, -60);
    s.habits.forEach((h) => {
      if (h.created > ymd(start)) h.created = ymd(start);
    });
    const bias = Object.fromEntries(s.habits.map((h) => [h.id, 0.55 + Math.random() * 0.4]));
    for (let i = 60; i >= 1; i--) {
      const d = addDays(t0, -i);
      const k = ymd(d);
      const sleep = Math.round((5.5 + Math.random() * 3.2) * 2) / 2;
      const energy = (sleep - 5.5) / 3.2; // 0..1
      const mood = Math.max(1, Math.min(5, Math.round(2 + energy * 2.4 + (Math.random() - 0.5) * 1.6)));
      s.well[k] = { ...(s.well[k] || {}), mood, sleep };
      const day = {};
      s.habits.forEach((h) => {
        if (!h.days.includes(d.getDay())) return;
        const p = bias[h.id] * (0.75 + energy * 0.35) - (d.getDay() === 0 ? 0.12 : 0);
        if (Math.random() < p) day[h.id] = 1;
      });
      if (Object.keys(day).length) s.checks[k] = day;
      else delete s.checks[k];
    }
  });
