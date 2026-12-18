// 01 — Сегодня: кольцо дня, привычки, план, самочувствие, обзор месяца, ближайшие напоминания.
import { state, toggleCheck, toggleTask, setWell, saveTask, isChecked, mutate } from '../store.js';
import { activeHabits, isScheduled, dayStat, monthStat, habitStreak, tasksOn, perfectStreak } from '../stats.js';
import { upcoming } from '../reminders.js';
import { t, fmtDateLong, wdShort, monthName } from '../i18n.js';
import { ic } from '../icons.js';
import { ring, lineChart, meter } from '../charts.js';
import { h, ymd, today, addDays, isoWeek, dayOfYear, daysInYear, startOfWeek, round, hm, debounce, flash } from '../util.js';
import { editHabit, editTask } from '../editors.js';
import * as snd from '../sound.js';

const moodBars = (v, attrs = '') =>
  `<div class="moodbar" ${attrs}>${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="mb ${v && n <= v ? 'on' : ''} ${v === n ? 'cur' : ''}" data-a="mood" data-v="${n}" style="--hgt:${30 + n * 14}%" aria-label="${t(`mood_${n}`)}" data-tip="${t(`mood_${n}`)}"></button>`).join('')}</div>`;

const rel = (ms) => {
  const m = Math.round(ms / 60e3);
  if (m <= 0) return t('now');
  if (m < 60) return t('in_min', { m });
  return t('in_hm', { h: Math.floor(m / 60), m: m % 60 });
};

function nextList() {
  const evs = upcoming(Date.now(), 36).slice(0, 5);
  if (!evs.length) return `<p class="empty">${t('nothing_soon')}</p>`;
  const tk = ymd(today());
  return evs
    .map(
      (e) => `<div class="nrow">
      <span class="n-time">${new Date(e.at).toTimeString().slice(0, 5)}</span>
      <span class="n-body"><b>${h(e.short)}</b><small>${e.date === tk ? '' : t('tomorrow') + ' · '}${rel(e.at - Date.now())}</small></span>
      <span class="n-kind">${ic(e.kind === 'habit' ? 'tracker' : 'plan')}</span>
    </div>`,
    )
    .join('');
}

export function render(ctx) {
  const d = today();
  const key = ymd(d);
  const habits = activeHabits().filter((x) => isScheduled(x, d));
  const ds = dayStat(key) || { done: 0, total: 0, pct: null };
  const tasks = tasksOn(key);
  const tDone = tasks.filter((x) => x.done?.[key]).length;
  const w = state.well[key] || {};
  const ms = monthStat(d.getFullYear(), d.getMonth());
  const ps = perfectStreak();
  const pct = ds.total ? ds.done / ds.total : 0;

  // неделя — мини-столбики
  const ws = startOfWeek(d, state.settings.weekStart);
  const week = Array.from({ length: 7 }, (_, i) => {
    const x = addDays(ws, i);
    const s = dayStat(ymd(x));
    return { x, s, cur: ymd(x) === key };
  });

  // таймлайн с линией «сейчас»
  const nowM = new Date().getHours() * 60 + new Date().getMinutes();
  const timed = tasks.filter((x) => x.time);
  const untimed = tasks.filter((x) => !x.time);
  let nowPlaced = false;
  const taskRow = (x) => {
    const done = !!x.done?.[key];
    const meta = [x.dur ? `${x.dur} ${t('min')}` : '', x.remind != null ? `${ic('bell')}${x.remind ? `−${x.remind}` : ''}` : '', x.repeat !== 'none' ? ic('repeat') : '', x.goal ? `${ic('flag')}${h(state.goals.find((g) => g.id === x.goal)?.title || '')}` : '']
      .filter(Boolean)
      .map((s) => `<span class="mi">${s}</span>`)
      .join('<i class="sep"></i>');
    return `<div class="trow ${done ? 'done' : ''} prio-${x.prio || 0} ${flash.key === `t:${x.id}:${key}` ? 'just' : ''}">
      <span class="t-time">${x.time || '—'}</span>
      <button class="chk" data-a="task" data-id="${x.id}" aria-label="${t('done')}" aria-pressed="${done}">${ic('check')}</button>
      <div class="t-body" data-a="editTask" data-id="${x.id}" role="button" tabindex="0"><span class="t-title">${h(x.title)}</span>${meta ? `<small>${meta}</small>` : ''}</div>
    </div>`;
  };
  let timeline = '';
  for (const x of timed) {
    if (!nowPlaced && hm(x.time) > nowM) {
      timeline += `<div class="now-line"><span>${new Date().toTimeString().slice(0, 5)}</span></div>`;
      nowPlaced = true;
    }
    timeline += taskRow(x);
  }
  if (!nowPlaced && timed.length) timeline += `<div class="now-line"><span>${new Date().toTimeString().slice(0, 5)}</span></div>`;

  const trend = ms.days.map((x) => ({
    v: x.s && x.s.total ? x.s.pct : null,
    tip: x.s && x.s.total ? `${x.d.getDate()} · ${Math.round(x.s.pct * 100)}% (${x.s.done}/${x.s.total})` : '',
    label: x.d.getDate(),
  }));
  const avgPct = ms.rate;

  return `
  <header class="vh">
    <div>
      <div class="label">01 — ${t('nav_today')}<i class="sep"></i>${t('w_week', { n: isoWeek(d) })}<i class="sep"></i>${t('day_of_year', { n: dayOfYear(d), t: daysInYear(d.getFullYear()) })}</div>
      <h1>${fmtDateLong(d)}</h1>
    </div>
    <div class="vh-a">
      <button class="btn ghost" data-a="newHabit">${ic('plus')}<span>${t('add_habit')}</span></button>
      <button class="btn" data-a="newTask">${ic('plus')}<span>${t('add_task')}</span></button>
    </div>
  </header>

  <div class="today-grid">
    <section class="card c-ring">
      <div class="card-h"><span class="label">${t('nav_today')}</span><span class="label mono">${new Date().toTimeString().slice(0, 5)}</span></div>
      <div class="ring-box">
        ${ring(pct, { size: 168, stroke: 5, animate: ctx.entering, label: `<b class="num">${ds.total ? Math.round(pct * 100) : '—'}<em>%</em></b>`, sub: t('done_of', { d: ds.done, t: ds.total }) })}
      </div>
      <div class="kv">
        <div><span class="label">${t('habits')}</span><b class="num">${ds.done}<em>/${ds.total}</em></b></div>
        <div><span class="label">${t('tasks')}</span><b class="num">${tDone}<em>/${tasks.length}</em></b></div>
        <div><span class="label">${t('streak')}</span><b class="num">${ps.cur}<em> ${t('days_short')}</em></b></div>
      </div>
      <div class="weekbars">${week
        .map(
          ({ x, s, cur }) => `<div class="wb ${cur ? 'cur' : ''} ${s ? '' : 'fut'}" data-tip="${wdShort(x.getDay())} ${x.getDate()} · ${s && s.total ? Math.round(s.pct * 100) + '%' : '—'}">
          <div class="wb-c"><i style="height:${s && s.total ? Math.max(4, s.pct * 100) : 0}%"></i></div><span>${wdShort(x.getDay())}</span></div>`,
        )
        .join('')}</div>
    </section>

    <section class="card c-habits">
      <div class="card-h"><span class="label">${t('today_habits')}</span><span class="label mono">${ds.done}/${ds.total}</span></div>
      ${
        habits.length
          ? `<div class="hlist">${habits
              .map((x) => {
                const on = isChecked(key, x.id);
                const st = habitStreak(x);
                return `<div class="hrow ${on ? 'on' : ''} ${flash.key === `h:${x.id}` ? 'just' : ''}" data-a="habit" data-id="${x.id}" role="button" tabindex="0" aria-pressed="${on}">
                <span class="hrow-i">${ic(x.icon)}</span>
                <span class="hrow-n"><span class="hrow-t">${h(x.name)}</span><small>${x.time ? `${ic('bell')}${x.time}` : ''}${st.cur > 1 ? `<i class="sep"></i>${t('streak_days', { n: st.cur })}` : ''}</small></span>
                <button class="icon-btn hrow-e" data-a="editHabit" data-id="${x.id}" aria-label="${t('edit')}">${ic('edit')}</button>
                <span class="chk lg">${ic('check')}</span>
              </div>`;
              })
              .join('')}</div>`
          : `<div class="empty-box"><p class="empty">${state.habits.length ? t('nothing_today') : t('no_habits')}</p><button class="btn ghost sm" data-a="newHabit">${ic('plus')}${t('create_first')}</button></div>`
      }
    </section>

    <section class="card c-plan">
      <div class="card-h"><span class="label">${t('today_plan')}</span><button class="icon-btn" data-a="newTask" aria-label="${t('new_task')}">${ic('plus')}</button></div>
      <div class="timeline">${timeline || (untimed.length ? '' : `<p class="empty">${t('nothing_today')}</p>`)}</div>
      ${untimed.length ? `<div class="label sub">${t('no_time')}</div><div class="timeline">${untimed.map(taskRow).join('')}</div>` : ''}
      <div class="quick"><span>${ic('plus')}</span><input type="text" id="quick-task" data-enter="quick" placeholder="${h(t('quick_add'))}" autocomplete="off" maxlength="120"></div>
    </section>

    <section class="card c-well">
      <div class="card-h"><span class="label">${t('wellness')}</span><span class="label mono">${w.mood ? t(`mood_${w.mood}`) : ''}</span></div>
      <div class="well-row">
        <div class="well-m"><span class="label">${t('mood')}</span>${moodBars(w.mood)}</div>
        <div class="well-s"><span class="label">${t('sleep')}</span>
          <div class="stepper"><button class="icon-btn" data-a="sleep" data-v="-0.5" aria-label="−">−</button>
          <b class="num">${w.sleep != null ? w.sleep : '—'}<em>${t('hours')}</em></b>
          <button class="icon-btn" data-a="sleep" data-v="0.5" aria-label="+">+</button></div>
        </div>
      </div>
      <label class="note"><span class="label">${t('note_day')}</span>
        <textarea id="day-note" data-in="note" rows="3" placeholder="${h(t('note_ph'))}">${h(w.note || '')}</textarea></label>
    </section>

    <section class="card c-month">
      <div class="card-h"><span class="label">${t('month_overview')}</span><span class="label mono">${monthName(d.getMonth())} ${d.getFullYear()}</span></div>
      <div class="kpis">
        <div class="kpi"><span class="label">${t('completion')}</span><b class="num">${avgPct == null ? '—' : Math.round(avgPct * 100)}<em>%</em></b>${meter(avgPct)}</div>
        <div class="kpi"><span class="label">${t('tracked_days')}</span><b class="num">${ms.tracked}<em>/${d.getDate()}</em></b></div>
        <div class="kpi"><span class="label">${t('perfect_days')}</span><b class="num">${ms.perfect}</b></div>
        <div class="kpi"><span class="label">${t('avg_per_day')}</span><b class="num">${round(ms.avgDone, 1)}</b></div>
        <div class="kpi"><span class="label">${t('active_habits')}</span><b class="num">${activeHabits().length}</b></div>
        <div class="kpi"><span class="label">${t('best_streak')}</span><b class="num">${ps.best}<em> ${t('days_short')}</em></b></div>
      </div>
    </section>

    <section class="card c-trend">
      <div class="card-h"><span class="label">${t('consistency')}</span><span class="label legend-dot">${t('daily_completion')}</span></div>
      ${lineChart(trend, { height: 150, avg: avgPct, xEvery: 5 })}
    </section>

    <section class="card c-next">
      <div class="card-h"><span class="label">${t('next_up')}</span>${ic('bell')}</div>
      <div class="nlist" id="next-list">${nextList()}</div>
    </section>
  </div>`;
}

// заметку сохраняем «тихо», без перерисовки — чтобы не сбивать набор текста
const saveNote = debounce(
  (v) =>
    mutate(
      (s) => {
        const k = ymd(today());
        const w = (s.well[k] ||= {});
        if (v.trim()) w.note = v;
        else delete w.note;
        if (!Object.keys(w).length) delete s.well[k];
      },
      { silent: true },
    ),
  400,
);

export const actions = {
  habit(el) {
    flash.key = `h:${el.dataset.id}`;
    const now = toggleCheck(ymd(today()), el.dataset.id);
    now ? snd.tick() : snd.untick();
    snd.haptic();
    const s = dayStat(ymd(today()));
    if (now && s && s.total && s.done === s.total) setTimeout(() => snd.success(), 180);
  },
  editHabit: (el) => editHabit(el.dataset.id),
  task(el) {
    flash.key = `t:${el.dataset.id}:${ymd(today())}`;
    const now = toggleTask(el.dataset.id, ymd(today()));
    now ? snd.tick() : snd.untick();
    snd.haptic();
  },
  editTask: (el) => editTask(el.dataset.id),
  mood(el) {
    const k = ymd(today());
    const v = +el.dataset.v;
    setWell(k, { mood: state.well[k]?.mood === v ? null : v });
    snd.click();
  },
  sleep(el) {
    const k = ymd(today());
    const cur = state.well[k]?.sleep ?? 7;
    const v = Math.max(0, Math.min(14, (state.well[k]?.sleep == null ? 7 : cur + +el.dataset.v)));
    setWell(k, { sleep: v });
    snd.click();
  },
};

export const inputs = {
  note: (el) => saveNote(el.value),
};

export const enters = {
  quick(el) {
    const v = el.value.trim();
    if (!v) return;
    const m = v.match(/^(\d{1,2})[:.](\d{2})\s+(.+)$/);
    let time = '',
      title = v;
    if (m && +m[1] < 24 && +m[2] < 60) {
      time = `${m[1].padStart(2, '0')}:${m[2]}`;
      title = m[3];
    }
    saveTask({ title, date: ymd(today()), time, remind: time ? 10 : null, dur: time ? 30 : 0 });
    el.value = '';
    snd.tick();
  },
};

/** Обновление «ближайшего» раз в полминуты без полной перерисовки */
export function tick(root) {
  const el = root.querySelector('#next-list');
  if (el) el.innerHTML = nextList();
}
