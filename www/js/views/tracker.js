// 02 — Трекер: таблица «привычки × дни месяца», как в бумажном трекере.
// Сверху прогресс по дням, внизу недели, настроение, сон и общий график самочувствия.
import { state, toggleCheck, setWell, isChecked } from '../store.js';
import { activeHabits, cellState, dayStat, monthStat, isScheduled } from '../stats.js';
import { t, monthName, monthShort, wdShort } from '../i18n.js';
import { ic } from '../icons.js';
import { meter, monoPath } from '../charts.js';
import { h, ymd, today, daysInMonth, addMonths, flash } from '../util.js';
import { editHabit, manageHabits } from '../editors.js';
import { popover, closePopover } from '../ui.js';
import * as snd from '../sound.js';

export function render(ctx) {
  const { y, m } = ctx.ui.tracker;
  const n = daysInMonth(y, m);
  const days = Array.from({ length: n }, (_, i) => new Date(y, m, i + 1));
  const tk = ymd(today());
  const ws = state.settings.weekStart;
  const habits = activeHabits();
  const ms = monthStat(y, m);
  const isNow = y === today().getFullYear() && m === today().getMonth();

  // недели внутри месяца
  const weeks = [];
  let cur = null;
  days.forEach((d, i) => {
    if (!cur || d.getDay() === ws) {
      cur = { start: i, len: 0, n: weeks.length + 1 };
      weeks.push(cur);
    }
    cur.len++;
  });

  const dcls = (d) => {
    const k = ymd(d);
    return `${d.getDay() === 0 || d.getDay() === 6 ? 'we' : ''} ${k === tk ? 'td' : ''} ${d.getDay() === ws ? 'ws' : ''}`;
  };

  // строка графика прогресса по дням
  const chart = days
    .map((d, i) => {
      const s = ms.days[i].s;
      const v = s && s.total ? s.pct : null;
      return `<div class="pc ${dcls(d)}" ${v != null ? `data-tip="${d.getDate()} ${monthShort(m).toLowerCase()} · ${Math.round(v * 100)}% · ${s.done}/${s.total}"` : ''}><i style="height:${v == null ? 0 : Math.max(3, v * 100)}%"></i></div>`;
    })
    .join('');

  // строки привычек
  const rows = habits
    .map((x) => {
      let done = 0,
        total = 0;
      const cells = days
        .map((d) => {
          const k = ymd(d);
          const on = isChecked(k, x.id);
          const st = cellState(x, d, on);
          if (isScheduled(x, d) && k <= tk) {
            total++;
            if (on) done++;
          }
          return `<button class="cell s-${st} ${dcls(d)} ${flash.key === `c:${k}:${x.id}` ? 'just' : ''}" data-a="cell" data-d="${k}" data-h="${x.id}" ${k > tk ? 'disabled' : ''} aria-label="${h(x.name)} — ${d.getDate()}" aria-pressed="${on}"></button>`;
        })
        .join('');
      return `<div class="mx-row hab">
        <div class="lc"><button class="hname" data-a="editHabit" data-id="${x.id}" title="${h(x.name)}">${ic(x.icon)}<span>${h(x.name)}</span>${x.time ? `<small>${x.time}</small>` : ''}</button></div>
        ${cells}
        <div class="rc"><span class="num">${done}<em>/${total}</em></span>${meter(total ? done / total : null)}</div>
      </div>`;
    })
    .join('');

  // недели
  const weekRow = weeks
    .map((w) => {
      const ss = ms.days.slice(w.start, w.start + w.len).map((x) => x.s).filter((s) => s && s.total);
      const d = ss.reduce((a, s) => a + s.done, 0);
      const tt = ss.reduce((a, s) => a + s.total, 0);
      const v = tt ? d / tt : null;
      return `<div class="wkp" style="grid-column:span ${w.len}"><span class="num">${v == null ? '—' : Math.round(v * 100) + '%'}</span>${meter(v)}</div>`;
    })
    .join('');

  // настроение и сон
  const moodRow = days
    .map((d) => {
      const k = ymd(d);
      const v = state.well[k]?.mood;
      return `<button class="vcell ${dcls(d)}" data-a="moodCell" data-d="${k}" ${k > tk ? 'disabled' : ''} ${v ? `data-tip="${t(`mood_${v}`)}"` : ''}>${v ? `<i class="mglyph" style="--v:${v}"></i>` : ''}</button>`;
    })
    .join('');
  const sleepRow = days
    .map((d) => {
      const k = ymd(d);
      const v = state.well[k]?.sleep;
      return `<button class="vcell ${dcls(d)}" data-a="sleepCell" data-d="${k}" ${k > tk ? 'disabled' : ''}>${v != null ? `<span class="num">${v}</span>` : ''}</button>`;
    })
    .join('');

  // общий график самочувствия: столбики сна + линия настроения
  const W = n * 10;
  const moodPts = [];
  const segs = [];
  days.forEach((d, i) => {
    const v = state.well[ymd(d)]?.mood;
    if (v) moodPts.push([i * 10 + 5, 100 - 8 - ((v - 1) / 4) * 84]);
    else if (moodPts.length) segs.push(moodPts.splice(0));
  });
  if (moodPts.length) segs.push(moodPts);
  const wellChart = `<div class="wchart" style="grid-column:span ${n}">
    ${days
      .map((d) => {
        const w = state.well[ymd(d)];
        return `<div class="wc ${dcls(d)}" ${w ? `data-tip="${d.getDate()} · ${w.mood ? t(`mood_${w.mood}`) : '—'} · ${w.sleep ?? '—'} ${t('hours')}"` : ''}>
          <i class="sl" style="height:${w?.sleep != null ? (Math.min(12, w.sleep) / 12) * 100 : 0}%"></i>
          ${w?.mood ? `<b class="md" style="bottom:${8 + ((w.mood - 1) / 4) * 84}%"></b>` : ''}
        </div>`;
      })
      .join('')}
    <svg viewBox="0 0 ${W} 100" preserveAspectRatio="none" aria-hidden="true"><path d="${segs.map(monoPath).join(' ')}" vector-effect="non-scaling-stroke"/></svg>
  </div>`;

  const legend = [
    ['done', t('legend_done')],
    ['miss', t('legend_missed')],
    ['due', t('legend_today')],
    ['up', t('legend_upcoming')],
    ['off', t('legend_off')],
  ]
    .map(([c, l]) => `<span class="lg"><i class="cell s-${c} demo"></i>${l}</span>`)
    .join('');

  return `
  <header class="vh">
    <div>
      <div class="label">02 — ${t('nav_tracker')}<i class="sep"></i>${t('year')} ${y}</div>
      <h1>${monthName(m)} <span class="dim">${y}</span></h1>
    </div>
    <div class="vh-a">
      <div class="stepper">
        <button class="icon-btn" data-a="prev" aria-label="prev">${ic('chevL')}</button>
        <button class="btn ghost sm ${isNow ? 'is-on' : ''}" data-a="now">${t('nav_today')}</button>
        <button class="icon-btn" data-a="next" aria-label="next">${ic('chevR')}</button>
      </div>
      <button class="btn ghost" data-a="manage">${ic('settings')}<span>${t('manage')}</span></button>
      <button class="btn" data-a="newHabit">${ic('plus')}<span>${t('add_habit')}</span></button>
    </div>
  </header>

  <section class="card mx-card">
    ${
      habits.length
        ? `<div class="mx-scroll" data-scroll-key="mx-${y}-${m}">
      <div class="mx" style="--n:${n}">
        <div class="mx-row chart">
          <div class="lc"><span class="label">${t('daily_progress')}</span><div class="yax"><span>100</span><span>50</span><span>0</span></div></div>
          ${chart}
          <div class="rc"><b class="num big">${ms.rate == null ? '—' : Math.round(ms.rate * 100)}<em>%</em></b><span class="label">${t('month_total')}</span></div>
        </div>
        <div class="mx-row head">
          <div class="lc lc-h"><span class="mh">${t('my_habits')}</span></div>
          ${weeks.map((w) => `<div class="wk" style="grid-column:${w.start + 2} / span ${w.len}">${t('w_week', { n: w.n })}</div>`).join('')}
          ${days.map((d, i) => `<div class="wd ${dcls(d)}" style="grid-column:${i + 2}">${wdShort(d.getDay())}</div>`).join('')}
          ${days.map((d, i) => `<div class="dn ${dcls(d)}" style="grid-column:${i + 2}">${d.getDate()}</div>`).join('')}
          <div class="rc rc-h"><span class="label">${t('month_total')}</span></div>
        </div>
        ${rows}
        <div class="mx-row weeks">
          <div class="lc"><span class="label">${t('weekly_progress')}</span></div>
          ${weekRow}
          <div class="rc"></div>
        </div>
        <div class="mx-row vals">
          <div class="lc"><span class="lbl">${ic('heart')}${t('mood')}</span></div>${moodRow}<div class="rc"></div>
        </div>
        <div class="mx-row vals">
          <div class="lc"><span class="lbl">${ic('bed')}${t('sleep_h')}</span></div>${sleepRow}<div class="rc"></div>
        </div>
        <div class="mx-row well">
          <div class="lc"><span class="label">${t('overall_wellness')}</span>
            <div class="wl"><span><i class="k-md"></i>${t('mood')}</span><span><i class="k-sl"></i>${t('sleep')}</span></div></div>
          ${wellChart}
          <div class="rc"></div>
        </div>
      </div>
    </div>
    <div class="legend">${legend}</div>`
        : `<div class="empty-box big"><p class="empty">${t('no_habits')}</p><button class="btn" data-a="newHabit">${ic('plus')}${t('create_first')}</button></div>`
    }
  </section>

  <nav class="mtabs" aria-label="${t('month')}">
    ${Array.from({ length: 12 }, (_, i) => `<button class="mtab ${i === m ? 'on' : ''} ${y === today().getFullYear() && i === today().getMonth() ? 'now' : ''}" data-a="month" data-v="${i}" data-hs="mt-${i}">${monthShort(i)}</button>`).join('')}
  </nav>`;
}

export function mount(root, ctx) {
  // при первом открытии прокручиваем таблицу к сегодняшнему дню
  const sc = root.querySelector('.mx-scroll');
  const td = root.querySelector('.dn.td');
  if (sc && td && ctx.entering) {
    const lc = root.querySelector('.lc')?.offsetWidth || 0;
    const x = td.offsetLeft - lc - sc.clientWidth / 2 + lc / 2;
    if (x > 0) sc.scrollLeft = x;
  }
}

const go = (ctx, dm) => {
  const [y, m] = addMonths(ctx.ui.tracker.y, ctx.ui.tracker.m, dm);
  ctx.ui.tracker = { y, m };
  ctx.enter();
};

export const actions = {
  cell(el) {
    flash.key = `c:${el.dataset.d}:${el.dataset.h}`;
    const now = toggleCheck(el.dataset.d, el.dataset.h);
    now ? snd.tick() : snd.untick();
    snd.haptic();
    const s = dayStat(el.dataset.d);
    if (now && s && s.total && s.done === s.total && el.dataset.d === ymd(today())) setTimeout(() => snd.success(), 180);
  },
  editHabit: (el) => editHabit(el.dataset.id),
  manage: () => manageHabits(),
  prev: (el, e, ctx) => go(ctx, -1),
  next: (el, e, ctx) => go(ctx, 1),
  now(el, e, ctx) {
    ctx.ui.tracker = { y: today().getFullYear(), m: today().getMonth() };
    ctx.enter();
  },
  month(el, e, ctx) {
    ctx.ui.tracker = { ...ctx.ui.tracker, m: +el.dataset.v };
    snd.click();
    ctx.enter();
  },
  moodCell(el) {
    const k = el.dataset.d;
    const cur = state.well[k]?.mood;
    popover(
      el,
      `<div class="pop-mood">${[1, 2, 3, 4, 5]
        .map((v) => `<button class="pm ${cur === v ? 'on' : ''}" data-v="${v}"><i class="mglyph" style="--v:${v}"></i><span>${t(`mood_${v}`)}</span></button>`)
        .join('')}
        ${cur ? `<button class="pm clr" data-v="0">${ic('x')}<span>${t('delete')}</span></button>` : ''}</div>`,
      {
        onMount(p, close) {
          p.addEventListener('click', (e) => {
            const b = e.target.closest('[data-v]');
            if (!b) return;
            setWell(k, { mood: +b.dataset.v || null });
            snd.click();
            close();
          });
        },
      },
    );
  },
  sleepCell(el) {
    const k = el.dataset.d;
    let v = state.well[k]?.sleep ?? 7;
    popover(
      el,
      `<div class="pop-sleep">
        <div class="stepper"><button class="icon-btn" data-s="-0.5">−</button><b class="num">${v}</b><span class="u">${t('hours')}</span><button class="icon-btn" data-s="0.5">+</button></div>
        <div class="chips">${[5, 6, 6.5, 7, 7.5, 8, 9].map((x) => `<button class="chip" data-q="${x}">${x}</button>`).join('')}</div>
        <div class="row-gap end"><button class="btn ghost sm" data-c>${t('delete')}</button><button class="btn sm" data-ok>${t('save')}</button></div>
      </div>`,
      {
        onMount(p, close) {
          const out = p.querySelector('.num');
          p.addEventListener('click', (e) => {
            const s = e.target.closest('[data-s]');
            const q = e.target.closest('[data-q]');
            if (s) {
              v = Math.max(0, Math.min(14, v + +s.dataset.s));
              out.textContent = v;
              snd.click();
            } else if (q) {
              setWell(k, { sleep: +q.dataset.q });
              snd.click();
              close();
            } else if (e.target.closest('[data-ok]')) {
              setWell(k, { sleep: v });
              snd.click();
              close();
            } else if (e.target.closest('[data-c]')) {
              setWell(k, { sleep: null });
              close();
            }
          });
        },
      },
    );
  },
};

export const cleanup = () => closePopover();
