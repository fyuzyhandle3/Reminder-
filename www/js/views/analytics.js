// 04 — Статистика: итоги периода, динамика, разбор привычек, дни недели, сон и настроение, карта года.
import { state } from '../store.js';
import { activeHabits, periodSummary, habitRate, habitStreak, weekdayRates, insights, dayStat, perfectStreak } from '../stats.js';
import { t, monthName, monthShort, wdShort, wdIn } from '../i18n.js';
import { ic } from '../icons.js';
import { lineChart, bars, meter, heatmap } from '../charts.js';
import { h, ymd, today, addDays, daysInMonth, addMonths, round } from '../util.js';
import * as snd from '../sound.js';

const periodRange = (p) => {
  const t0 = today();
  if (p.period === 'month') {
    const from = new Date(p.y, p.m, 1);
    const to = new Date(p.y, p.m, daysInMonth(p.y, p.m));
    return [from, to > t0 ? t0 : to, to];
  }
  const days = p.period === 'quarter' ? 90 : 365;
  return [addDays(t0, -(days - 1)), t0, t0];
};

export function render(ctx) {
  const p = ctx.ui.stats;
  const [from, to, end] = periodRange(p);
  const sm = periodSummary(from, end);
  const ps = perfectStreak();
  const habits = activeHabits();
  const lbl =
    p.period === 'month' ? `${monthName(p.m)} <span class="dim">${p.y}</span>` : p.period === 'quarter' ? t('period_quarter') : t('period_year');

  // динамика
  const pts = sm.days.map((x) => ({
    v: x.s && x.s.total ? x.s.pct : null,
    tip: x.s && x.s.total ? `${x.d.getDate()} ${monthShort(x.d.getMonth()).toLowerCase()} · ${Math.round(x.s.pct * 100)}%` : '',
    label: p.period === 'month' ? x.d.getDate() : x.d.getDate() === 1 ? monthShort(x.d.getMonth()) : null,
  }));
  // для длинных периодов сглаживаем недельным средним
  let trendPts = pts;
  if (p.period !== 'month') {
    trendPts = pts.map((x, i) => {
      const win = pts.slice(Math.max(0, i - 6), i + 1).filter((z) => z.v != null);
      return { ...x, v: win.length ? win.reduce((a, z) => a + z.v, 0) / win.length : null };
    });
  }
  const xEvery = p.period === 'month' ? 5 : 1;

  // привычки
  const hr = habits
    .map((x) => ({ x, r: habitRate(x, from, to), s: habitStreak(x) }))
    .sort((a, b) => (b.r.rate ?? -1) - (a.r.rate ?? -1));
  const last14 = Array.from({ length: 14 }, (_, i) => addDays(today(), i - 13));
  const habitRows = hr
    .map(
      ({ x, r, s }) => `<div class="harow">
      <span class="ha-i">${ic(x.icon)}</span>
      <span class="ha-n">${h(x.name)}</span>
      <span class="ha-dots">${last14
        .map((d) => {
          const k = ymd(d);
          const sch = x.days.includes(d.getDay()) && k >= x.created;
          const on = !!state.checks[k]?.[x.id];
          return `<i class="${on ? 'on' : sch ? 'miss' : 'off'}"></i>`;
        })
        .join('')}</span>
      <span class="ha-m">${meter(r.rate)}</span>
      <b class="num ha-p">${r.rate == null ? '—' : Math.round(r.rate * 100)}<em>%</em></b>
      <span class="ha-s mono" data-tip="${t('cur_streak')} / ${t('best_streak')}">${s.cur} / ${s.best}</span>
    </div>`,
    )
    .join('');

  // дни недели
  const wr = weekdayRates(from, to);
  const order = state.settings.weekStart === 1 ? [1, 2, 3, 4, 5, 6, 0] : [0, 1, 2, 3, 4, 5, 6];
  const best = Math.max(...wr.filter((v) => v != null));
  const wdBars = bars(order.map((i) => ({ v: wr[i], label: wdShort(i), hl: wr[i] != null && wr[i] === best })), { height: 170 });

  // сон и настроение — по дням периода (для года — по неделям)
  const wellDays = sm.days;
  let wellCols = wellDays.map((x) => ({ d: x.d, sleep: x.w?.sleep ?? null, mood: x.w?.mood ?? null }));
  if (p.period !== 'month') {
    const step = 7;
    const g = [];
    for (let i = 0; i < wellCols.length; i += step) {
      const ch = wellCols.slice(i, i + step);
      const sl = ch.map((z) => z.sleep).filter((v) => v != null);
      const md = ch.map((z) => z.mood).filter((v) => v != null);
      g.push({ d: ch[0].d, sleep: sl.length ? sl.reduce((a, b) => a + b) / sl.length : null, mood: md.length ? md.reduce((a, b) => a + b) / md.length : null });
    }
    wellCols = g;
  }
  const moodPts = wellCols.map((z) => ({ v: z.mood == null ? null : (z.mood - 1) / 4, tip: z.mood == null ? '' : `${t('mood')}: ${round(z.mood, 1)} · ${t('sleep')}: ${z.sleep == null ? '—' : round(z.sleep, 1) + ' ' + t('hours')}` }));
  const sleepBars = `<div class="sleepbars">${wellCols.map((z) => `<i style="height:${z.sleep == null ? 0 : (Math.min(12, z.sleep) / 12) * 100}%"></i>`).join('')}</div>`;

  // карта года — последние 53 недели
  const yFrom = addDays(today(), -370);
  const cells = [];
  for (let d = yFrom; d <= today(); d = addDays(d, 1)) {
    const s = dayStat(ymd(d));
    cells.push({ d, v: s && s.total ? s.pct : null, tip: `${d.getDate()} ${monthShort(d.getMonth()).toLowerCase()} ${d.getFullYear()} · ${s && s.total ? Math.round(s.pct * 100) + '%' : '—'}` });
  }

  const ins = insights(from, to, t, wdIn);

  return `
  <header class="vh">
    <div>
      <div class="label">04 — ${t('nav_stats')}<i class="sep"></i>${from.getDate()} ${monthShort(from.getMonth()).toLowerCase()} — ${end.getDate()} ${monthShort(end.getMonth()).toLowerCase()} ${end.getFullYear()}</div>
      <h1>${lbl}</h1>
    </div>
    <div class="vh-a">
      ${
        p.period === 'month'
          ? `<div class="stepper"><button class="icon-btn" data-a="prev" aria-label="prev">${ic('chevL')}</button><button class="icon-btn" data-a="next" aria-label="next">${ic('chevR')}</button></div>`
          : ''
      }
      <div class="seg">${['month', 'quarter', 'year'].map((k) => `<button class="${p.period === k ? 'on' : ''}" data-a="period" data-v="${k}" data-hs="pr-${k}">${t(`period_${k}`)}</button>`).join('')}</div>
    </div>
  </header>

  <section class="kstrip">
    <div class="card kpi"><span class="label">${t('completion')}</span><b class="num xl">${sm.rate == null ? '—' : Math.round(sm.rate * 100)}<em>%</em></b>${meter(sm.rate)}</div>
    <div class="card kpi"><span class="label">${t('perfect_days')}</span><b class="num xl">${sm.perfect}</b></div>
    <div class="card kpi"><span class="label">${t('cur_streak')}</span><b class="num xl">${ps.cur}<em> ${t('days_short')}</em></b></div>
    <div class="card kpi"><span class="label">${t('best_streak')}</span><b class="num xl">${ps.best}<em> ${t('days_short')}</em></b></div>
    <div class="card kpi"><span class="label">${t('avg_sleep')}</span><b class="num xl">${sm.avgSleep == null ? '—' : round(sm.avgSleep, 1)}<em> ${t('hours')}</em></b></div>
    <div class="card kpi"><span class="label">${t('avg_mood')}</span><b class="num xl">${sm.avgMood == null ? '—' : round(sm.avgMood, 1)}<em>/5</em></b></div>
  </section>

  <div class="stats-grid">
    <section class="card s-trend">
      <div class="card-h"><span class="label">${t('consistency')}</span><span class="label legend-dot">${t('daily_completion')}</span></div>
      ${lineChart(trendPts, { height: 220, avg: sm.rate, xEvery, cls: p.period === 'month' ? '' : 'dense' })}
    </section>

    <section class="card s-ins">
      <div class="card-h"><span class="label">${t('insights')}</span>${ic('spark')}</div>
      <ol class="ins">${ins.map((s, i) => `<li><span class="mono">${String(i + 1).padStart(2, '0')}</span><p>${h(s)}</p></li>`).join('')}</ol>
    </section>

    <section class="card s-habits">
      <div class="card-h"><span class="label">${t('habit_analysis')}</span><span class="label mono">14 ${t('days_short')} · % · ${t('cur_streak').toLowerCase()}/${t('best_streak').toLowerCase()}</span></div>
      <div class="halist">${habitRows || `<p class="empty">${t('no_habits')}</p>`}</div>
    </section>

    <section class="card s-wd">
      <div class="card-h"><span class="label">${t('by_weekday')}</span></div>
      ${wdBars}
    </section>

    <section class="card s-well">
      <div class="card-h"><span class="label">${t('overall_wellness')}</span>
        <div class="wl"><span><i class="k-md"></i>${t('mood')}</span><span><i class="k-sl"></i>${t('sleep')}</span></div></div>
      <div class="wellwrap">${sleepBars}${lineChart(moodPts, { height: 180, yTicks: [0, 0.5, 1], fmt: (v) => String(1 + v * 4), area: false, cls: 'mood' })}</div>
    </section>

    <section class="card s-heat">
      <div class="card-h"><span class="label">${t('year_map')}</span>
        <div class="heat-k"><span>${t('less')}</span><i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i><span>${t('more')}</span></div></div>
      ${heatmap(cells, { weekStart: state.settings.weekStart, monthLabel: (m) => monthShort(m) })}
    </section>
  </div>`;
}

export function mount(root, ctx) {
  const hw = root.querySelector('.heat-wrap');
  if (hw && ctx.entering) hw.scrollLeft = hw.scrollWidth;
}

export const actions = {
  period(el, e, ctx) {
    ctx.ui.stats.period = el.dataset.v;
    snd.click();
    ctx.enter();
  },
  prev(el, e, ctx) {
    const [y, m] = addMonths(ctx.ui.stats.y, ctx.ui.stats.m, -1);
    Object.assign(ctx.ui.stats, { y, m });
    ctx.enter();
  },
  next(el, e, ctx) {
    const [y, m] = addMonths(ctx.ui.stats.y, ctx.ui.stats.m, 1);
    Object.assign(ctx.ui.stats, { y, m });
    ctx.enter();
  },
};
