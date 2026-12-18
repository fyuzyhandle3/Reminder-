// Окна-редакторы: привычка, задача, цель, управление списком привычек.
import { state, saveHabit, deleteHabit, moveHabit, saveTask, deleteTask, saveGoal, deleteGoal, mutate } from './store.js';
import { modal, confirmBox, toast } from './ui.js';
import { ic, HABIT_ICONS } from './icons.js';
import { t, wdShort } from './i18n.js';
import { h, todayKey, uid } from './util.js';
import * as snd from './sound.js';

const weekOrder = () => (state.settings.weekStart === 1 ? [1, 2, 3, 4, 5, 6, 0] : [0, 1, 2, 3, 4, 5, 6]);

const scheduleText = (days) => {
  const s = [...days].sort().join('');
  if (s === '0123456') return t('every_day');
  if (s === '12345') return t('weekdays');
  if (s === '06') return t('weekends');
  return weekOrder()
    .filter((d) => days.includes(d))
    .map(wdShort)
    .join(' ');
};
export { scheduleText };

/* ───────── привычка ───────── */
export function editHabit(id) {
  const src = state.habits.find((x) => x.id === id);
  const d = src ? structuredClone(src) : { name: '', icon: 'checksq', days: [0, 1, 2, 3, 4, 5, 6], time: '' };
  const body = `<div class="form">
    <label class="fld"><span class="label">${t('name')}</span>
      <input type="text" name="name" maxlength="60" value="${h(d.name)}" placeholder="${h(t('new_habit'))}" autocomplete="off"></label>
    <div class="fld"><span class="label">${t('icon')}</span>
      <div class="icon-grid">${HABIT_ICONS.map((n) => `<button type="button" class="ico ${n === d.icon ? 'on' : ''}" data-m="icon" data-v="${n}" aria-label="${n}">${ic(n)}</button>`).join('')}</div></div>
    <div class="fld"><span class="label">${t('schedule')}</span>
      <div class="days">${weekOrder().map((wd) => `<button type="button" class="dayb ${d.days.includes(wd) ? 'on' : ''}" data-m="day" data-v="${wd}">${wdShort(wd)}</button>`).join('')}</div>
      <div class="chips">
        <button type="button" class="chip" data-m="preset" data-v="0123456">${t('every_day')}</button>
        <button type="button" class="chip" data-m="preset" data-v="12345">${t('weekdays')}</button>
        <button type="button" class="chip" data-m="preset" data-v="06">${t('weekends')}</button>
      </div></div>
    <div class="fld"><span class="label">${t('remind_at')}</span>
      <div class="row-gap">
        <label class="switch"><input type="checkbox" name="hasTime" ${d.time ? 'checked' : ''}><i></i></label>
        <input type="time" name="time" value="${d.time || '08:00'}" ${d.time ? '' : 'disabled'}>
      </div></div>
  </div>`;
  const foot = `${src ? `<button class="btn ghost danger-t" data-m="del">${ic('trash')}${t('delete')}</button><button class="btn ghost" data-m="arch">${ic('archive')}${src.archived ? t('restore') : t('archive')}</button>` : ''}
    <span class="sp"></span><button class="btn ghost" data-close>${t('cancel')}</button><button class="btn" data-m="save">${t('save')}</button>`;

  modal({
    title: src ? t('edit_habit') : t('new_habit'),
    body,
    foot,
    onMount(el, api) {
      const f = (n) => el.querySelector(`[name=${n}]`);
      f('hasTime').addEventListener('change', (e) => {
        f('time').disabled = !e.target.checked;
        snd.click();
      });
      el.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-m]');
        if (!b) return;
        const m = b.dataset.m;
        if (m === 'icon') {
          d.icon = b.dataset.v;
          el.querySelectorAll('.ico').forEach((x) => x.classList.toggle('on', x === b));
          snd.click();
        } else if (m === 'day') {
          const v = +b.dataset.v;
          d.days = d.days.includes(v) ? d.days.filter((x) => x !== v) : [...d.days, v];
          b.classList.toggle('on');
          snd.click();
        } else if (m === 'preset') {
          d.days = b.dataset.v.split('').map(Number);
          el.querySelectorAll('.dayb').forEach((x) => x.classList.toggle('on', d.days.includes(+x.dataset.v)));
          snd.click();
        } else if (m === 'save') {
          const name = f('name').value.trim();
          if (!name) {
            f('name').focus();
            f('name').classList.add('err');
            return toast(t('name_required'), { icon: 'x' });
          }
          if (!d.days.length) d.days = [0, 1, 2, 3, 4, 5, 6];
          saveHabit({ ...(src ? { id: src.id } : {}), name, icon: d.icon, days: d.days.sort(), time: f('hasTime').checked ? f('time').value : '' });
          api.close();
          toast(t('saved'));
        } else if (m === 'del') {
          if (await confirmBox(`${t('delete')} «${src.name}»?`, { ok: t('delete'), danger: true })) {
            deleteHabit(src.id);
            api.close();
            toast(t('deleted'), { icon: 'trash' });
          }
        } else if (m === 'arch') {
          saveHabit({ id: src.id, archived: !src.archived });
          api.close();
        }
      });
      el.querySelector('[name=name]').addEventListener('keydown', (e) => e.key === 'Enter' && el.querySelector('[data-m=save]').click());
    },
  });
}

/* ───────── задача ───────── */
export function editTask(id, preset = {}) {
  const src = state.tasks.find((x) => x.id === id);
  const d = src ? { ...src } : { title: '', date: todayKey(), time: '', dur: 30, remind: 10, repeat: 'none', note: '', goal: '', prio: 0, ...preset };
  const opt = (v, cur, label) => `<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${h(label)}</option>`;
  const body = `<div class="form">
    <label class="fld"><span class="label">${t('title')}</span>
      <input type="text" name="title" maxlength="120" value="${h(d.title)}" placeholder="${h(t('new_task'))}" autocomplete="off"></label>
    <div class="fld-row">
      <label class="fld"><span class="label">${t('date')}</span><input type="date" name="date" value="${d.date}"></label>
      <label class="fld"><span class="label">${t('time')}</span><input type="time" name="time" value="${d.time || ''}"></label>
      <label class="fld"><span class="label">${t('duration')}</span><input type="number" name="dur" min="0" max="720" step="5" value="${d.dur || ''}"></label>
    </div>
    <div class="fld-row">
      <label class="fld"><span class="label">${t('remind')}</span><select name="remind">
        ${opt('', d.remind ?? '', t('remind_none'))}${[0, 5, 15, 30, 60].map((v) => opt(v, d.remind ?? '', t(`remind_${v}`))).join('')}
        ${d.remind != null && ![0, 5, 15, 30, 60].includes(d.remind) ? opt(d.remind, d.remind, `${d.remind} min`) : ''}
      </select></label>
      <label class="fld"><span class="label">${t('repeat')}</span><select name="repeat">
        ${['none', 'daily', 'weekdays', 'weekly'].map((v) => opt(v, d.repeat, t(`rep_${v}`))).join('')}
      </select></label>
    </div>
    <div class="fld-row">
      <label class="fld"><span class="label">${t('goal')}</span><select name="goal">
        ${opt('', d.goal, t('goal_none'))}${state.goals.map((g) => opt(g.id, d.goal, g.title)).join('')}
      </select></label>
      <div class="fld"><span class="label">${t('priority')}</span>
        <div class="seg" data-name="prio">${[0, 1, 2].map((p) => `<button type="button" class="${+d.prio === p ? 'on' : ''}" data-m="prio" data-v="${p}">${t(`prio_${p}`)}</button>`).join('')}</div></div>
    </div>
    <label class="fld"><span class="label">${t('note')}</span><textarea name="note" rows="3">${h(d.note || '')}</textarea></label>
  </div>`;
  const foot = `${src ? `<button class="btn ghost danger-t" data-m="del">${ic('trash')}${t('delete')}</button>` : ''}<span class="sp"></span>
    <button class="btn ghost" data-close>${t('cancel')}</button><button class="btn" data-m="save">${t('save')}</button>`;

  modal({
    title: src ? t('edit_task') : t('new_task'),
    body,
    foot,
    onMount(el, api) {
      const f = (n) => el.querySelector(`[name=${n}]`);
      el.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-m]');
        if (!b) return;
        if (b.dataset.m === 'prio') {
          d.prio = +b.dataset.v;
          b.parentElement.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
          snd.click();
        } else if (b.dataset.m === 'save') {
          const title = f('title').value.trim();
          if (!title) {
            f('title').classList.add('err');
            f('title').focus();
            return toast(t('name_required'), { icon: 'x' });
          }
          const r = f('remind').value;
          saveTask({
            ...(src ? { id: src.id } : {}),
            title,
            date: f('date').value || todayKey(),
            time: f('time').value || '',
            dur: +f('dur').value || 0,
            remind: r === '' ? null : +r,
            repeat: f('repeat').value,
            goal: f('goal').value,
            prio: d.prio || 0,
            note: f('note').value.trim(),
          });
          api.close();
          toast(t('saved'));
        } else if (b.dataset.m === 'del') {
          const copy = structuredClone(src);
          deleteTask(src.id);
          api.close();
          toast(t('deleted'), { icon: 'trash', action: t('undo'), onAction: () => mutate((s) => s.tasks.push(copy)) });
        }
      });
      f('title').addEventListener('keydown', (e) => e.key === 'Enter' && el.querySelector('[data-m=save]').click());
    },
  });
}

/* ───────── цель ───────── */
export function editGoal(id) {
  const src = state.goals.find((x) => x.id === id);
  const d = src ? structuredClone(src) : { title: '', deadline: '', steps: [] };
  const stepRow = (s) => `<div class="step-e" data-id="${s.id}"><span class="grip">${ic('grip')}</span>
    <input type="text" value="${h(s.t)}" maxlength="120"><button type="button" class="icon-btn" data-m="rm" aria-label="${t('delete')}">${ic('x')}</button></div>`;
  const body = `<div class="form">
    <label class="fld"><span class="label">${t('title')}</span>
      <input type="text" name="title" maxlength="120" value="${h(d.title)}" placeholder="${h(t('new_goal'))}" autocomplete="off"></label>
    <label class="fld"><span class="label">${t('deadline')}</span><input type="date" name="deadline" value="${d.deadline || ''}"></label>
    <div class="fld"><span class="label">${t('steps')}</span>
      <div class="steps-e">${d.steps.map(stepRow).join('')}</div>
      <input type="text" name="newstep" placeholder="${h(t('add_step'))}" maxlength="120"></div>
    <p class="hint-t">${t('goals_hint')}</p>
  </div>`;
  const foot = `${src ? `<button class="btn ghost danger-t" data-m="del">${ic('trash')}${t('delete')}</button>` : ''}<span class="sp"></span>
    <button class="btn ghost" data-close>${t('cancel')}</button><button class="btn" data-m="save">${t('save')}</button>`;
  modal({
    title: src ? t('edit_goal') : t('new_goal'),
    body,
    foot,
    onMount(el, api) {
      const list = el.querySelector('.steps-e');
      const ns = el.querySelector('[name=newstep]');
      ns.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' || !ns.value.trim()) return;
        const s = { id: uid(), t: ns.value.trim(), done: false };
        d.steps.push(s);
        list.insertAdjacentHTML('beforeend', stepRow(s));
        ns.value = '';
        snd.click();
      });
      el.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-m]');
        if (!b) return;
        if (b.dataset.m === 'rm') {
          const row = b.closest('.step-e');
          d.steps = d.steps.filter((s) => s.id !== row.dataset.id);
          row.remove();
          snd.click();
        } else if (b.dataset.m === 'save') {
          const title = el.querySelector('[name=title]').value.trim();
          if (!title) return toast(t('name_required'), { icon: 'x' });
          // подтянуть правки текстов шагов
          el.querySelectorAll('.step-e').forEach((row) => {
            const s = d.steps.find((x) => x.id === row.dataset.id);
            if (s) s.t = row.querySelector('input').value.trim() || s.t;
          });
          if (ns.value.trim()) d.steps.push({ id: uid(), t: ns.value.trim(), done: false });
          saveGoal({ ...(src ? { id: src.id } : {}), title, deadline: el.querySelector('[name=deadline]').value, steps: d.steps });
          api.close();
          toast(t('saved'));
        } else if (b.dataset.m === 'del') {
          if (await confirmBox(`${t('delete')} «${src.title}»?`, { ok: t('delete'), danger: true })) {
            deleteGoal(src.id);
            api.close();
          }
        }
      });
    },
  });
}

/* ───────── управление привычками ───────── */
export function manageHabits() {
  const row = (x, i, n) => `<div class="mrow ${x.archived ? 'arch' : ''}">
      <span class="mrow-i">${ic(x.icon)}</span>
      <span class="mrow-n">${h(x.name)}<small>${scheduleText(x.days)}${x.time ? ` · ${x.time}` : ''}</small></span>
      ${x.archived ? '' : `<button class="icon-btn" data-m="up" data-id="${x.id}" ${i === 0 ? 'disabled' : ''} aria-label="up">${ic('up')}</button>
      <button class="icon-btn" data-m="down" data-id="${x.id}" ${i === n - 1 ? 'disabled' : ''} aria-label="down">${ic('down')}</button>`}
      <button class="icon-btn" data-m="edit" data-id="${x.id}" aria-label="${t('edit')}">${ic('edit')}</button>
    </div>`;
  const html = () => {
    const act = state.habits.filter((x) => !x.archived);
    const arc = state.habits.filter((x) => x.archived);
    return `<div class="mlist">${act.map((x, i) => row(x, i, act.length)).join('') || `<p class="empty">${t('no_habits')}</p>`}</div>
      ${arc.length ? `<div class="label mt">${t('archived')}</div><div class="mlist">${arc.map((x, i) => row(x, i, arc.length)).join('')}</div>` : ''}`;
  };
  modal({
    title: t('my_habits'),
    body: `<div class="manage">${html()}</div>`,
    foot: `<span class="sp"></span><button class="btn" data-m="new">${ic('plus')}${t('add_habit')}</button>`,
    onMount(el, api) {
      const box = el.querySelector('.manage');
      el.addEventListener('click', (e) => {
        const b = e.target.closest('[data-m]');
        if (!b) return;
        const id = b.dataset.id;
        if (b.dataset.m === 'up' || b.dataset.m === 'down') {
          // двигаем среди активных
          moveHabit(id, b.dataset.m === 'up' ? -1 : 1);
          box.innerHTML = html();
          snd.click();
        } else if (b.dataset.m === 'edit') {
          api.close();
          editHabit(id);
        } else if (b.dataset.m === 'new') {
          api.close();
          editHabit();
        }
      });
    },
  });
}
