// Точка входа: каркас, навигация, заставка, обработка событий.
import { state, subscribe, firstRun, mutate } from './store.js';
import { t, setLang } from './i18n.js';
import { ic, mark } from './icons.js';
import { applyTheme, isDark } from './theme.js';
import { today, ymd, startOfWeek, qs, qsa, flash } from './util.js';
import { dayStat } from './stats.js';
import { initReminders } from './reminders.js';
import { initTips, hideTip, closePopover } from './ui.js';
import { editHabit, editTask } from './editors.js';
import { isElectron, isCapacitor, isTouch, native } from './platform.js';
import * as snd from './sound.js';

import * as vToday from './views/today.js';
import * as vTracker from './views/tracker.js';
import * as vPlan from './views/plan.js';
import * as vStats from './views/analytics.js';
import * as vSettings from './views/settings.js';

const VIEWS = { today: vToday, tracker: vTracker, plan: vPlan, stats: vStats, settings: vSettings };
const ORDER = ['today', 'tracker', 'plan', 'stats', 'settings'];
const NAV_ICONS = { today: 'today', tracker: 'tracker', plan: 'plan', stats: 'stats', settings: 'settings' };

snd.configureSound(() => state.settings);
setLang(state.settings.lang);

const t0 = today();
const ui = {
  route: ORDER.includes(location.hash.slice(2)) ? location.hash.slice(2) : 'today',
  tracker: { y: t0.getFullYear(), m: t0.getMonth() },
  plan: { ws: startOfWeek(t0, state.settings.weekStart), sel: null },
  stats: { period: 'month', y: t0.getFullYear(), m: t0.getMonth() },
};

let entering = true;
const viewEl = qs('#view');
const mainEl = qs('#main');

const ctx = {
  ui,
  get entering() {
    return entering;
  },
  rerender: () => schedule(),
  enter() {
    entering = true;
    schedule();
  },
  go,
};

/* ───────── отрисовка ───────── */

function renderNav() {
  const ds = dayStat(ymd(today()));
  const pct = ds && ds.total ? ds.done / ds.total : 0;
  const items = ORDER.map(
    (r, i) => `<a href="#/${r}" class="nav-i ${ui.route === r ? 'on' : ''}" data-a="nav" data-v="${r}" data-hs="nav-${r}" aria-current="${ui.route === r ? 'page' : 'false'}">
      <span class="nav-n mono">0${i + 1}</span>${ic(NAV_ICONS[r])}<span class="nav-t">${t(`nav_${r}`)}</span></a>`,
  ).join('');
  qs('#nav').innerHTML = items;
  qs('#tabbar').innerHTML = ORDER.map(
    (r) => `<a href="#/${r}" class="tab ${ui.route === r ? 'on' : ''}" data-a="nav" data-v="${r}" data-hs="tab-${r}">${ic(NAV_ICONS[r])}<span>${t(`nav_${r}`)}</span></a>`,
  ).join('');
  qs('#side-foot').innerHTML = `
    <div class="sf-day">
      <div class="sf-row"><span class="label">${t('nav_today')}</span><span class="num">${Math.round(pct * 100)}%</span></div>
      <div class="meter"><i style="width:${Math.round(pct * 100)}%"></i></div>
    </div>
    <div class="sf-btns">
      <button class="icon-btn" data-a="themeToggle" data-tip="${t('theme')}" aria-label="${t('theme')}">${ic(isDark() ? 'sun' : 'moon')}</button>
      <button class="icon-btn" data-a="soundToggle" data-tip="${t('sounds')}" aria-label="${t('sounds')}">${ic(state.settings.sound ? 'soundOn' : 'soundOff')}</button>
    </div>`;
  const tp = state.settings.taskbarProgress ? pct : 0;
  if (tp !== lastProgress) native?.setProgress?.((lastProgress = tp));
}

let lastProgress = -1;
let raf = 0;
function schedule() {
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(render);
}

function render() {
  const v = VIEWS[ui.route];
  // сохранить прокрутку и фокус
  const scrolls = {};
  qsa('[data-scroll-key]', viewEl).forEach((el) => (scrolls[el.dataset.scrollKey] = [el.scrollLeft, el.scrollTop]));
  const a = document.activeElement;
  const focus = a && a.id && viewEl.contains(a) ? { id: a.id, s: a.selectionStart, e: a.selectionEnd } : null;

  applyTheme();
  hideTip();
  viewEl.innerHTML = v.render(ctx);
  viewEl.dataset.route = ui.route;
  // анимация появления — только при переходе в раздел, не при каждой отметке
  viewEl.classList.remove('enter');
  if (entering) {
    void viewEl.offsetWidth;
    viewEl.classList.add('enter');
  }
  qsa('[data-scroll-key]', viewEl).forEach((el) => {
    const s = scrolls[el.dataset.scrollKey];
    if (s) [el.scrollLeft, el.scrollTop] = s;
  });
  if (focus) {
    const el = document.getElementById(focus.id);
    if (el) {
      el.focus({ preventScroll: true });
      try {
        el.setSelectionRange(focus.s, focus.e);
      } catch {}
    }
  }
  v.mount?.(viewEl, ctx);
  renderNav();
  entering = false;
  flash.key = null;
}

function go(route) {
  if (!VIEWS[route] || route === ui.route) return;
  VIEWS[ui.route].cleanup?.();
  closePopover();
  ui.route = route;
  history.replaceState(null, '', `#/${route}`);
  entering = true;
  mainEl.scrollTo({ top: 0 });
  render();
}

/* ───────── события ───────── */

const global = {
  nav(el, e) {
    e.preventDefault();
    go(el.dataset.v);
  },
  newTask: () => editTask(null, ui.route === 'plan' && ui.plan.sel ? { date: ui.plan.sel } : {}),
  newHabit: () => editHabit(),
  themeToggle() {
    mutate((s) => (s.settings.theme = isDark() ? 'light' : 'dark'));
    snd.click();
  },
  soundToggle() {
    mutate((s) => (s.settings.sound = !s.settings.sound));
    snd.unlock().then(() => snd.click());
  },
};

const lookup = (kind, name) => VIEWS[ui.route][kind]?.[name] || (kind === 'actions' ? global[name] : null);

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-a]');
  if (!el || el.disabled) return;
  if (el.closest('.modal, .popover')) return;
  const fn = lookup('actions', el.dataset.a);
  if (!fn) return;
  if (el.tagName === 'A') e.preventDefault();
  fn(el, e, ctx);
});

document.addEventListener('change', (e) => {
  const el = e.target.closest('[data-ch]');
  if (!el || el.closest('.modal')) return;
  lookup('changes', el.dataset.ch)?.(el, e, ctx);
});

document.addEventListener('input', (e) => {
  const el = e.target.closest('[data-in]');
  if (!el || el.closest('.modal')) return;
  lookup('inputs', el.dataset.in)?.(el, e, ctx);
});

document.addEventListener('keydown', (e) => {
  const tg = e.target;
  // Enter в полях быстрого ввода
  if (e.key === 'Enter' && tg.dataset?.enter && !e.isComposing) {
    e.preventDefault();
    lookup('enters', tg.dataset.enter)?.(tg, e, ctx);
    return;
  }
  // «кнопки» из div с role=button
  if ((e.key === 'Enter' || e.key === ' ') && tg.getAttribute?.('role') === 'button') {
    e.preventDefault();
    tg.click();
    return;
  }
  const typing = /INPUT|TEXTAREA|SELECT/.test(tg.tagName) || tg.isContentEditable;
  if (typing || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.modal-wrap')) return;
  const k = e.key.toLowerCase();
  if (k >= '1' && k <= '5') go(ORDER[+k - 1]);
  else if (k === 'n' || k === 'т') global.newTask();
  else if (k === 'h' || k === 'р') global.newHabit();
  else if (k === 'd' || k === 'в') global.themeToggle();
  else if (k === 'm' || k === 'ь') global.soundToggle();
});

/* Глухой отклик при наведении на разделы и категории */
let lastHs = null;
document.addEventListener('pointerover', (e) => {
  if (e.pointerType && e.pointerType !== 'mouse') return;
  const el = e.target.closest?.('[data-hs]');
  const key = el?.dataset.hs || null;
  if (key && key !== lastHs) snd.hover();
  lastHs = key;
});
document.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse') return;
  const el = e.target.closest?.('[data-hs]');
  if (el) {
    snd.hover();
    snd.haptic();
  }
});

/* Разблокировка звука первым касанием (браузеры) */
const UNLOCK = ['pointerdown', 'keydown', 'touchend', 'click'];
const unlockOnce = async () => {
  // на iPhone pointerdown ещё не жест для звука — снимаем слушатели, только когда звук реально включился
  if (!(await snd.unlock())) return;
  UNLOCK.forEach((n) => document.removeEventListener(n, unlockOnce, true));
};
UNLOCK.forEach((n) => document.addEventListener(n, unlockOnce, true));

window.addEventListener('hashchange', () => {
  const r = location.hash.slice(2);
  if (VIEWS[r] && r !== ui.route) go(r);
});

/* ───────── заставка ───────── */

async function intro(replay = false) {
  let el = qs('#intro');
  if (replay) {
    el = document.createElement('div');
    el.id = 'intro';
    el.className = 'intro';
    document.body.append(el);
  }
  el.innerHTML = `<div class="intro-c">${mark('intro-m')}<div class="intro-w">Reminder</div><div class="intro-tap mono">${t('tap_start')}</div></div>`;
  const s = state.settings;
  if (!s.intro && !replay) {
    el.remove();
    document.body.classList.add('ready');
    snd.tryAutoStart();
    return;
  }
  const ok = replay ? await snd.unlock() : await snd.tryAutoStart();
  const needTap = !ok && s.sound && s.soundStartup;
  const play = () => {
    el.classList.add('go');
    setTimeout(() => snd.startup(), 60);
    setTimeout(() => {
      el.classList.add('out');
      document.body.classList.add('ready');
    }, 1650);
    setTimeout(() => el.remove(), 2500);
  };
  if (needTap) {
    el.classList.add('wait');
    const start = async () => {
      el.removeEventListener('click', start);
      document.removeEventListener('keydown', start);
      await snd.unlock();
      el.classList.remove('wait');
      play();
    };
    // click, а не pointerdown: на iPhone звук разрешается только по завершённому касанию
    el.addEventListener('click', start);
    document.addEventListener('keydown', start);
  } else play();
}
window.__replayIntro = () => intro(true);

/* ───────── старт ───────── */

function boot() {
  document.documentElement.classList.toggle('is-electron', isElectron);
  document.documentElement.classList.toggle('is-native', isCapacitor);
  document.documentElement.classList.toggle('touch', isTouch);
  if (isElectron) {
    native.setAutostart?.(state.settings.autostart);
    native.setCloseToTray?.(state.settings.closeToTray);
    native.onCommand?.((cmd) => {
      if (cmd === 'new-task') global.newTask();
      else if (VIEWS[cmd]) go(cmd);
    });
  }
  qs('#brand').innerHTML = `${mark()}<span>Reminder</span>`;
  applyTheme();
  render();
  initTips();
  subscribe(schedule);
  initReminders(subscribe);
  intro();

  // обновлять «ближайшее» и смену суток
  let day = ymd(today());
  setInterval(() => {
    const d = ymd(today());
    if (d !== day) {
      day = d;
      schedule();
    } else VIEWS[ui.route].tick?.(viewEl, ctx);
  }, 30e3);

  // service worker для PWA (кроме Electron и нативных обёрток)
  if ('serviceWorker' in navigator && !isElectron && !isCapacitor && location.protocol.startsWith('http') && location.hostname !== 'localhost') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  if (firstRun) console.info('Reminder: first run, seeded');
}

boot();
