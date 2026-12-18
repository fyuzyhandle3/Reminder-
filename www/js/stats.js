// Расчёты: расписание привычек, выполнение по дням, серии, наблюдения.
import { state, rev } from './store.js';
import { ymd, parseYmd, today, addDays, daysInMonth, avg, sum, round, hm } from './util.js';

export const activeHabits = () => state.habits.filter((h) => !h.archived);

export const isScheduled = (h, d) => h.days.includes(d.getDay()) && ymd(d) >= h.created;

/** Статус ячейки трекера */
export const cellState = (h, d, checked) => {
  const k = ymd(d);
  const t = ymd(today());
  if (checked) return 'done';
  if (!isScheduled(h, d)) return 'off';
  if (k === t) return 'due';
  if (k > t) return 'up';
  return 'miss';
};

const cache = new Map();
let cacheStamp = null;
const stamp = () => rev + ':' + new Date().getDate();

/** Выполнение за день: { done, total, pct } | null для будущих дней */
export const dayStat = (key) => {
  const st = stamp();
  if (st !== cacheStamp) {
    cache.clear();
    cacheStamp = st;
  }
  if (cache.has(key)) return cache.get(key);
  const d = parseYmd(key);
  let res = null;
  if (key <= ymd(today())) {
    const checks = state.checks[key] || {};
    let total = 0,
      done = 0;
    for (const h of activeHabits()) {
      if (!isScheduled(h, d)) continue;
      total++;
      if (checks[h.id]) done++;
    }
    res = { done, total, pct: total ? done / total : null };
  }
  cache.set(key, res);
  return res;
};
export const invalidate = () => cache.clear();

export const rangeDays = (from, to) => {
  const out = [];
  for (let d = new Date(from); d <= to; d = addDays(d, 1)) out.push(new Date(d));
  return out;
};

export const monthStat = (y, m) => {
  const n = daysInMonth(y, m);
  const days = [];
  for (let i = 1; i <= n; i++) {
    const d = new Date(y, m, i);
    const k = ymd(d);
    days.push({ d, k, s: dayStat(k), w: state.well[k] });
  }
  const past = days.filter((x) => x.s);
  const withHabits = past.filter((x) => x.s.total);
  const tracked = past.filter((x) => x.s.done > 0 || x.w).length;
  const perfect = withHabits.filter((x) => x.s.pct === 1).length;
  const doneSum = sum(withHabits.map((x) => x.s.done));
  const totalSum = sum(withHabits.map((x) => x.s.total));
  return {
    days,
    tracked,
    perfect,
    avgDone: past.length ? doneSum / past.length : 0,
    rate: totalSum ? doneSum / totalSum : null,
  };
};

/** Серии по привычке: текущая и лучшая (только по дням расписания) */
export const habitStreak = (h) => {
  const t = today();
  let d = parseYmd(h.created);
  let run = 0,
    best = 0;
  const checks = state.checks;
  // ограничим 2 годами назад для скорости
  const limit = addDays(t, -730);
  if (d < limit) d = limit;
  for (; d <= t; d = addDays(d, 1)) {
    if (!h.days.includes(d.getDay())) continue;
    const k = ymd(d);
    if (checks[k]?.[h.id]) {
      run++;
      if (run > best) best = run;
    } else if (k !== ymd(t)) run = 0;
  }
  return { cur: run, best };
};

/** Серия идеальных дней (все запланированные привычки выполнены) */
export const perfectStreak = () => {
  const t = today();
  let cur = 0;
  let d = t;
  const s0 = dayStat(ymd(t));
  if (!s0 || s0.pct !== 1) d = addDays(t, -1);
  for (let i = 0; i < 730; i++, d = addDays(d, -1)) {
    const s = dayStat(ymd(d));
    if (!s || s.total === 0) {
      if (ymd(d) < state.created) break;
      continue;
    }
    if (s.pct === 1) cur++;
    else break;
  }
  // лучшая серия за год
  let best = 0,
    run = 0;
  for (let x = addDays(t, -365); x <= t; x = addDays(x, 1)) {
    const s = dayStat(ymd(x));
    if (!s || s.total === 0) continue;
    if (s.pct === 1) best = Math.max(best, ++run);
    else if (ymd(x) !== ymd(t)) run = 0;
  }
  return { cur, best: Math.max(best, cur) };
};

/** Доля выполнения привычки за период */
export const habitRate = (h, from, to) => {
  let total = 0,
    done = 0;
  for (let d = new Date(from); d <= to; d = addDays(d, 1)) {
    if (!isScheduled(h, d) || d > today()) continue;
    total++;
    if (state.checks[ymd(d)]?.[h.id]) done++;
  }
  return { total, done, rate: total ? done / total : null };
};

export const weekdayRates = (from, to) => {
  const acc = Array.from({ length: 7 }, () => []);
  for (const d of rangeDays(from, to)) {
    const s = dayStat(ymd(d));
    if (s && s.total) acc[d.getDay()].push(s.pct);
  }
  return acc.map((a) => avg(a));
};

export const periodSummary = (from, to) => {
  const days = rangeDays(from, to).map((d) => ({ d, k: ymd(d), s: dayStat(ymd(d)), w: state.well[ymd(d)] }));
  const valid = days.filter((x) => x.s && x.s.total);
  const doneSum = sum(valid.map((x) => x.s.done));
  const totalSum = sum(valid.map((x) => x.s.total));
  const sleeps = days.map((x) => x.w?.sleep).filter((v) => v != null);
  const moods = days.map((x) => x.w?.mood).filter((v) => v != null);
  return {
    days,
    rate: totalSum ? doneSum / totalSum : null,
    perfect: valid.filter((x) => x.s.pct === 1).length,
    avgSleep: avg(sleeps),
    avgMood: avg(moods),
    sleeps,
    moods,
  };
};

/** Наблюдения на основе данных — только если данных достаточно */
export const insights = (from, to, t, wdIn) => {
  const out = [];
  const sm = periodSummary(from, to);
  const valid = sm.days.filter((x) => x.s && x.s.total);
  if (valid.length < 5) return [t('ins_empty')];

  const wr = weekdayRates(from, to);
  const ranked = wr.map((v, i) => [v, i]).filter((x) => x[0] != null).sort((a, b) => b[0] - a[0]);
  if (ranked.length >= 3) {
    out.push(t('ins_best_wd', { d: wdIn(ranked[0][1]), p: Math.round(ranked[0][0] * 100) }));
    const w = ranked[ranked.length - 1];
    if (ranked[0][0] - w[0] > 0.08) out.push(t('ins_worst_wd', { d: wdIn(w[1]), p: Math.round(w[0] * 100) }));
  }

  const withSleep = valid.filter((x) => x.w?.sleep != null);
  const hi = withSleep.filter((x) => x.w.sleep >= 7).map((x) => x.s.pct);
  const lo = withSleep.filter((x) => x.w.sleep < 7).map((x) => x.s.pct);
  if (hi.length >= 3 && lo.length >= 3) {
    const diff = Math.round((avg(hi) - avg(lo)) * 100);
    if (diff >= 3) out.push(t('ins_sleep', { p: diff }));
    else if (diff <= -3) out.push(t('ins_sleep_neg', { p: -diff }));
  }

  const withMood = valid.filter((x) => x.w?.mood != null);
  const good = withMood.filter((x) => x.w.mood >= 4).map((x) => x.s.pct);
  const rest = withMood.filter((x) => x.w.mood < 4).map((x) => x.s.pct);
  if (good.length >= 3 && rest.length >= 3) {
    out.push(t('ins_mood', { a: Math.round(avg(good) * 100), b: Math.round(avg(rest) * 100) }));
  }

  const hr = activeHabits()
    .map((h) => ({ h, r: habitRate(h, from, to) }))
    .filter((x) => x.r.total >= 4)
    .sort((a, b) => b.r.rate - a.r.rate);
  if (hr.length >= 2) {
    out.push(t('ins_top', { n: hr[0].h.name, p: Math.round(hr[0].r.rate * 100) }));
    const last = hr[hr.length - 1];
    if (last.r.rate < 0.75) out.push(t('ins_weak', { n: last.h.name, p: Math.round(last.r.rate * 100) }));
  }
  return out.length ? out : [t('ins_empty')];
};

/* ───────── задачи ───────── */

export const occursOn = (task, key) => {
  if (key < task.date) return false;
  switch (task.repeat) {
    case 'daily':
      return true;
    case 'weekdays': {
      const wd = parseYmd(key).getDay();
      return wd >= 1 && wd <= 5;
    }
    case 'weekly':
      return parseYmd(key).getDay() === parseYmd(task.date).getDay();
    default:
      return key === task.date;
  }
};

export const tasksOn = (key) =>
  state.tasks
    .filter((tk) => occursOn(tk, key))
    .sort((a, b) => {
      if (!a.time && !b.time) return (b.prio || 0) - (a.prio || 0);
      if (!a.time) return 1;
      if (!b.time) return -1;
      return hm(a.time) - hm(b.time);
    });

export const goalProgress = (g) => {
  if (!g.steps.length) return 0;
  return g.steps.filter((s) => s.done).length / g.steps.length;
};

export const pctText = (v) => (v == null ? '—' : `${Math.round(v * 100)}`);
export { round };
