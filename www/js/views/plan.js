// 03 — План: неделя по дням (задачи можно перетаскивать) и цели с шагами.
import { state, toggleTask, saveTask, saveGoal } from '../store.js';
import { tasksOn, goalProgress } from '../stats.js';
import { t, wdShort, fmtDateShort, monthName } from '../i18n.js';
import { ic } from '../icons.js';
import { ring } from '../charts.js';
import { h, ymd, today, addDays, startOfWeek, isoWeek, parseYmd, uid, flash } from '../util.js';
import { editTask, editGoal } from '../editors.js';
import * as snd from '../sound.js';

const taskCard = (x, key) => {
  const done = !!x.done?.[key];
  const g = x.goal ? state.goals.find((z) => z.id === x.goal) : null;
  const drag = x.repeat === 'none';
  return `<div class="tcard ${done ? 'done' : ''} prio-${x.prio || 0} ${flash.key === `t:${x.id}:${key}` ? 'just' : ''}" ${drag ? `draggable="true" data-drag="${x.id}"` : ''}>
    <button class="chk" data-a="task" data-id="${x.id}" data-d="${key}" aria-pressed="${done}" aria-label="${t('done')}">${ic('check')}</button>
    <div class="tc-b" data-a="editTask" data-id="${x.id}" role="button" tabindex="0">
      <span class="tc-t">${h(x.title)}</span>
      <small>${x.time ? `<span class="mono">${x.time}</span>` : ''}${x.repeat !== 'none' ? ic('repeat') : ''}${x.remind != null && x.time ? ic('bell') : ''}${g ? `${ic('flag')}<span class="ell">${h(g.title)}</span>` : ''}</small>
    </div>
  </div>`;
};

export function render(ctx) {
  const ws = ctx.ui.plan.ws;
  const tk = ymd(today());
  const days = Array.from({ length: 7 }, (_, i) => addDays(ws, i));
  const sel = ctx.ui.plan.sel && days.some((d) => ymd(d) === ctx.ui.plan.sel) ? ctx.ui.plan.sel : days.some((d) => ymd(d) === tk) ? tk : ymd(days[0]);
  const end = days[6];
  const range =
    ws.getMonth() === end.getMonth()
      ? `${ws.getDate()}–${end.getDate()} ${fmtDateShort(end).split(' ')[1]}`
      : `${fmtDateShort(ws)} – ${fmtDateShort(end)}`;
  const thisWeek = ymd(startOfWeek(today(), state.settings.weekStart)) === ymd(ws);

  const cols = days
    .map((d) => {
      const k = ymd(d);
      const list = tasksOn(k);
      const dn = list.filter((x) => x.done?.[k]).length;
      return `<div class="pcol ${k === tk ? 'td' : ''} ${k < tk ? 'past' : ''} ${k === sel ? 'sel' : ''}" data-drop="${k}">
        <div class="pcol-h" data-a="selDay" data-d="${k}" data-hs="pd-${k}">
          <span class="label">${wdShort(d.getDay())}</span><b class="num">${d.getDate()}</b>
          <span class="pcol-c mono">${list.length ? `${dn}/${list.length}` : ''}</span>
        </div>
        <div class="pcol-l">${list.map((x) => taskCard(x, k)).join('')}</div>
        <button class="pcol-add" data-a="addOn" data-d="${k}" aria-label="${t('new_task')}">${ic('plus')}</button>
      </div>`;
    })
    .join('');

  const goals = state.goals
    .map((g) => {
      const p = goalProgress(g);
      let dl = t('no_deadline');
      let cls = '';
      if (g.deadline) {
        const left = Math.round((parseYmd(g.deadline) - today()) / 864e5);
        dl = left < 0 ? t('overdue') : t('days_left', { n: left });
        cls = left < 0 ? 'over' : left <= 7 ? 'soon' : '';
      }
      const linked = state.tasks.filter((x) => x.goal === g.id).length;
      return `<article class="card goal">
        <div class="goal-h">
          ${ring(p, { size: 64, stroke: 7, label: `<b class="num">${Math.round(p * 100)}</b>` })}
          <div class="goal-t"><h3>${h(g.title)}</h3>
            <span class="label ${cls}">${g.deadline ? `${fmtDateShort(parseYmd(g.deadline))} · ` : ''}${dl}${linked ? `<i class="sep"></i>${t('tasks').toLowerCase()}: ${linked}` : ''}</span></div>
          <button class="icon-btn" data-a="editGoal" data-id="${g.id}" aria-label="${t('edit')}">${ic('edit')}</button>
        </div>
        <div class="steps">${g.steps
          .map(
            (s, i) => `<div class="step ${s.done ? 'done' : ''} ${flash.key === `s:${s.id}` ? 'just' : ''}" data-a="step" data-g="${g.id}" data-s="${s.id}" role="button" tabindex="0">
            <span class="step-n mono">${String(i + 1).padStart(2, '0')}</span><span class="chk sm">${ic('check')}</span><span class="step-t">${h(s.t)}</span></div>`,
          )
          .join('')}</div>
        <div class="quick sm"><span>${ic('plus')}</span><input type="text" data-enter="step" data-g="${g.id}" id="step-${g.id}" placeholder="${h(t('add_step'))}" maxlength="120"></div>
      </article>`;
    })
    .join('');

  return `
  <header class="vh">
    <div>
      <div class="label">03 — ${t('nav_plan')}<i class="sep"></i>${t('w_week', { n: isoWeek(ws) })}<i class="sep"></i>${monthName(ws.getMonth())} ${ws.getFullYear()}</div>
      <h1>${range}</h1>
    </div>
    <div class="vh-a">
      <div class="stepper">
        <button class="icon-btn" data-a="prev" aria-label="prev">${ic('chevL')}</button>
        <button class="btn ghost sm ${thisWeek ? 'is-on' : ''}" data-a="now">${t('this_week')}</button>
        <button class="icon-btn" data-a="next" aria-label="next">${ic('chevR')}</button>
      </div>
      <button class="btn ghost" data-a="newGoal">${ic('flag')}<span>${t('add_goal')}</span></button>
      <button class="btn" data-a="addOn" data-d="${sel}">${ic('plus')}<span>${t('add_task')}</span></button>
    </div>
  </header>

  <section class="board" data-scroll-key="board">${cols}</section>

  <div class="sec-h"><h2>${t('goals')}</h2><span class="label">${t('goals_hint')}</span></div>
  <section class="goals">${goals || `<div class="card empty-box"><p class="empty">${t('no_goals')}</p><button class="btn ghost sm" data-a="newGoal">${ic('plus')}${t('add_goal')}</button></div>`}</section>`;
}

export function mount(root, ctx) {
  // на узком экране дни листаются — сразу показываем сегодняшний
  const board = root.querySelector('.board');
  const td = root.querySelector('.pcol.td');
  if (ctx.entering && board && td && board.scrollWidth > board.clientWidth + 4) {
    const b = board.getBoundingClientRect(), c = td.getBoundingClientRect();
    if (c.left < b.left || c.right > b.right) board.scrollLeft += c.left - b.left - 12;
  }

  // перетаскивание задач между днями (мышью)
  let dragId = null;
  root.querySelectorAll('[data-drag]').forEach((el) => {
    el.addEventListener('dragstart', (e) => {
      dragId = el.dataset.drag;
      el.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', dragId);
    });
    el.addEventListener('dragend', () => {
      el.classList.remove('dragging');
      root.querySelectorAll('.pcol.over').forEach((c) => c.classList.remove('over'));
    });
  });
  root.querySelectorAll('[data-drop]').forEach((col) => {
    col.addEventListener('dragover', (e) => {
      if (!dragId) return;
      e.preventDefault();
      if (!col.classList.contains('over')) {
        root.querySelectorAll('.pcol.over').forEach((c) => c.classList.remove('over'));
        col.classList.add('over');
        snd.hover();
      }
    });
    col.addEventListener('drop', (e) => {
      e.preventDefault();
      const id = dragId;
      dragId = null;
      const tk = state.tasks.find((x) => x.id === id);
      if (!tk || tk.date === col.dataset.drop) return;
      const done = tk.done?.[tk.date];
      saveTask({ id, date: col.dataset.drop, done: done ? { [col.dataset.drop]: 1 } : {} });
      snd.tick();
    });
  });
}

const shift = (ctx, n) => {
  ctx.ui.plan.ws = addDays(ctx.ui.plan.ws, 7 * n);
  ctx.ui.plan.sel = null;
  ctx.enter();
};

export const actions = {
  task(el) {
    flash.key = `t:${el.dataset.id}:${el.dataset.d}`;
    const now = toggleTask(el.dataset.id, el.dataset.d);
    now ? snd.tick() : snd.untick();
    snd.haptic();
  },
  editTask: (el) => editTask(el.dataset.id),
  addOn: (el) => editTask(null, { date: el.dataset.d }),
  selDay(el, e, ctx) {
    ctx.ui.plan.sel = el.dataset.d;
    snd.click();
    ctx.rerender();
  },
  prev: (el, e, ctx) => shift(ctx, -1),
  next: (el, e, ctx) => shift(ctx, 1),
  now(el, e, ctx) {
    ctx.ui.plan.ws = startOfWeek(today(), state.settings.weekStart);
    ctx.ui.plan.sel = null;
    ctx.enter();
  },
  newGoal: () => editGoal(),
  editGoal: (el) => editGoal(el.dataset.id),
  step(el) {
    flash.key = `s:${el.dataset.s}`;
    const g = state.goals.find((x) => x.id === el.dataset.g);
    if (!g) return;
    const steps = g.steps.map((s) => (s.id === el.dataset.s ? { ...s, done: !s.done } : s));
    const now = steps.find((s) => s.id === el.dataset.s).done;
    saveGoal({ id: g.id, steps });
    now ? snd.tick() : snd.untick();
    if (now && steps.every((s) => s.done)) setTimeout(() => snd.success(), 160);
  },
};

export const enters = {
  step(el) {
    const v = el.value.trim();
    if (!v) return;
    const g = state.goals.find((x) => x.id === el.dataset.g);
    if (!g) return;
    saveGoal({ id: g.id, steps: [...g.steps, { id: uid(), t: v, done: false }] });
    snd.click();
  },
};
