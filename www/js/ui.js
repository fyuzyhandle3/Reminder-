// Модальные окна, всплывашки, подсказки, тосты.
import { ic } from './icons.js';
import * as snd from './sound.js';
import { t } from './i18n.js';
import { h } from './util.js';

const stack = [];

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (pop) return closePopover();
  const top = stack[stack.length - 1];
  if (top) {
    e.preventDefault();
    top.close();
  }
});

/** Модальное окно (на телефоне — лист снизу) */
export function modal({ title, body, foot = '', cls = '', onMount, onClose }) {
  const root = document.getElementById('modal-root');
  const el = document.createElement('div');
  el.className = 'modal-wrap';
  el.innerHTML = `<div class="modal-bg" data-close></div>
    <div class="modal glass ${cls}" role="dialog" aria-modal="true" aria-label="${h(title)}">
      <header class="modal-h"><h3>${h(title)}</h3><button class="icon-btn" data-close aria-label="${t('close')}">${ic('x')}</button></header>
      <div class="modal-b">${body}</div>
      ${foot ? `<footer class="modal-f">${foot}</footer>` : ''}
    </div>`;
  root.append(el);
  requestAnimationFrame(() => el.classList.add('in'));
  snd.open();
  let closed = false;
  const api = {
    el: el.querySelector('.modal'),
    close() {
      if (closed) return;
      closed = true;
      stack.splice(stack.indexOf(api), 1);
      el.classList.remove('in');
      el.classList.add('out');
      snd.close();
      setTimeout(() => el.remove(), 240);
      onClose?.();
    },
  };
  stack.push(api);
  el.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) api.close();
  });
  onMount?.(api.el, api);
  const first = api.el.querySelector('input[type=text], textarea');
  if (first && matchMedia('(pointer: fine)').matches) setTimeout(() => first.focus(), 60);
  return api;
}

export const closeAllModals = () => [...stack].forEach((m) => m.close());

export function confirmBox(text, { ok = t('confirm'), danger = false } = {}) {
  return new Promise((resolve) => {
    let answered = false;
    const m = modal({
      title: t('confirm'),
      cls: 'small',
      body: `<p class="confirm-t">${h(text)}</p>`,
      foot: `<button class="btn ghost" data-close>${t('cancel')}</button><button class="btn ${danger ? 'danger' : ''}" data-ok>${h(ok)}</button>`,
      onClose: () => !answered && resolve(false),
      onMount: (el, api) =>
        el.querySelector('[data-ok]').addEventListener('click', () => {
          answered = true;
          resolve(true);
          api.close();
        }),
    });
    return m;
  });
}

/* ───────── всплывающее меню у элемента ───────── */
let pop = null;
export function popover(anchor, html, { onMount, cls = '' } = {}) {
  closePopover();
  const el = document.createElement('div');
  el.className = `popover glass ${cls}`;
  el.innerHTML = html;
  document.getElementById('popover-root').append(el);
  const r = anchor.getBoundingClientRect();
  const pw = el.offsetWidth,
    ph = el.offsetHeight;
  let x = r.left + r.width / 2 - pw / 2;
  let y = r.bottom + 8;
  if (y + ph > innerHeight - 8) y = r.top - ph - 8;
  x = Math.max(8, Math.min(innerWidth - pw - 8, x));
  el.style.left = `${x}px`;
  el.style.top = `${Math.max(8, y)}px`;
  requestAnimationFrame(() => el.classList.add('in'));
  pop = { el, anchor };
  onMount?.(el, closePopover);
  setTimeout(() => document.addEventListener('pointerdown', outside, true), 0);
  return el;
}
function outside(e) {
  if (!pop) return;
  if (pop.el.contains(e.target)) return;
  closePopover();
}
export function closePopover() {
  if (!pop) return;
  const el = pop.el;
  pop = null;
  document.removeEventListener('pointerdown', outside, true);
  el.classList.remove('in');
  setTimeout(() => el.remove(), 160);
}

/* ───────── тосты ───────── */
export function toast(msg, { action, onAction, ms = 3200, icon = 'check' } = {}) {
  const root = document.getElementById('toast-root');
  const el = document.createElement('div');
  el.className = 'toast glass';
  el.innerHTML = `${ic(icon)}<span>${h(msg)}</span>${action ? `<button class="toast-a">${h(action)}</button>` : ''}`;
  root.append(el);
  requestAnimationFrame(() => el.classList.add('in'));
  const kill = () => {
    el.classList.remove('in');
    setTimeout(() => el.remove(), 260);
  };
  const tm = setTimeout(kill, ms);
  el.querySelector('.toast-a')?.addEventListener('click', () => {
    clearTimeout(tm);
    onAction?.();
    kill();
  });
  return kill;
}

/** Карточка напоминания в приложении — висит, пока не ответишь */
export function notice({ title, body, actions = [], ms = 60000 }) {
  const root = document.getElementById('toast-root');
  const el = document.createElement('div');
  el.className = 'notice glass';
  el.innerHTML = `<div class="notice-i">${ic('bell')}</div>
    <div class="notice-c"><b>${h(title)}</b>${body ? `<span>${h(body)}</span>` : ''}
      <div class="notice-a">${actions.map((a, i) => `<button class="btn ${i ? 'ghost' : ''} sm" data-i="${i}">${h(a.label)}</button>`).join('')}</div>
    </div>
    <button class="icon-btn notice-x" aria-label="${t('close')}">${ic('x')}</button>`;
  root.append(el);
  requestAnimationFrame(() => el.classList.add('in'));
  const kill = () => {
    el.classList.remove('in');
    setTimeout(() => el.remove(), 260);
  };
  const tm = setTimeout(kill, ms);
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-i]');
    if (b) {
      clearTimeout(tm);
      actions[+b.dataset.i].fn?.();
      kill();
    } else if (e.target.closest('.notice-x')) {
      clearTimeout(tm);
      kill();
    }
  });
}

/* ───────── подсказки по data-tip ───────── */
let tipEl;
export function initTips() {
  tipEl = document.getElementById('tip');
  let cur = null;
  document.addEventListener('mouseover', (e) => {
    const el = e.target.closest?.('[data-tip]');
    if (el === cur) return;
    cur = el;
    if (!el) return tipEl.classList.remove('in');
    tipEl.textContent = el.dataset.tip;
    tipEl.classList.add('in');
  });
  document.addEventListener('mousemove', (e) => {
    if (!cur) return;
    const w = tipEl.offsetWidth;
    let x = e.clientX - w / 2;
    x = Math.max(6, Math.min(innerWidth - w - 6, x));
    let y = e.clientY - 38;
    if (y < 6) y = e.clientY + 18;
    tipEl.style.transform = `translate(${x}px, ${y}px)`;
  });
  document.addEventListener('scroll', () => tipEl.classList.remove('in'), true);
}
export const hideTip = () => tipEl?.classList.remove('in');
