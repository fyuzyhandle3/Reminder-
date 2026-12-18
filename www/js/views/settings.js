// 05 — Настройки: оформление, звук, напоминания, общее, данные.
import { state, setting, mutate, replaceState, resetAll, fillDemo, DEFAULT_SETTINGS } from '../store.js';
import { t, setLang } from '../i18n.js';
import { ic, mark } from '../icons.js';
import { h, todayKey } from '../util.js';
import { ACCENTS, FONTS, applyTheme, isDark } from '../theme.js';
import { permission, requestPermission, testNotification, buildIcs } from '../reminders.js';
import { isElectron, isCapacitor, native, download } from '../platform.js';
import { toast, confirmBox, modal } from '../ui.js';
import * as snd from '../sound.js';

const VERSION = '1.0.0';

const sw = (k, on, extra = '') =>
  `<label class="switch"><input type="checkbox" data-ch="toggle" data-k="${k}" ${on ? 'checked' : ''} ${extra}><i></i></label>`;
const seg = (k, cur, opts) =>
  `<div class="seg">${opts.map(([v, l]) => `<button class="${String(cur) === String(v) ? 'on' : ''}" data-a="set" data-k="${k}" data-v="${v}" data-hs="s-${k}-${v}">${l}</button>`).join('')}</div>`;
const row = (label, control, hint = '') =>
  `<div class="srow"><div class="srow-l"><span>${label}</span>${hint ? `<small>${hint}</small>` : ''}</div><div class="srow-c">${control}</div></div>`;
const play = (fn) => `<button class="icon-btn" data-a="play" data-v="${fn}" aria-label="${t('preview')}" data-tip="${t('preview')}">${ic('play')}</button>`;

export function render() {
  const s = state.settings;
  const dark = isDark();
  const glassKey = dark ? 'glass' : 'glassLight';
  const glassOn = !!s[glassKey];
  const perm = permission();
  const permText = { granted: t('notif_granted'), denied: t('notif_denied'), default: t('notif_default'), unsupported: t('notif_unsupported'), native: t('notif_granted') }[perm];

  const backdrops = ['graphite', 'night', 'smoke', 'steel', ...(isElectron && native?.supportsMaterial ? ['desktop'] : []), 'custom'];
  const accents = Object.keys(ACCENTS);

  return `
  <header class="vh">
    <div>
      <div class="label">05 — ${t('nav_settings')}</div>
      <h1>${t('nav_settings')}</h1>
    </div>
  </header>

  <div class="settings">
    <section class="card sset">
      <div class="card-h"><span class="label">${t('appearance')}</span>${ic('sun')}</div>
      ${row(t('theme'), seg('theme', s.theme, [['light', t('theme_light')], ['dark', t('theme_dark')], ['auto', t('theme_auto')]]))}
      ${row(t('glass'), sw(glassKey, glassOn), t('glass_hint'))}
      ${
        glassOn
          ? `<div class="srow col"><div class="srow-l"><span>${t('backdrop')}</span></div>
        <div class="bd-tiles">${backdrops
          .map(
            (b) => `<button class="bd-tile bd-${b} ${s.backdrop === b ? 'on' : ''}" data-a="set" data-k="backdrop" data-v="${b}" data-hs="bd-${b}" ${b === 'custom' && s.wallpaper ? `style="background-image:url('${s.wallpaper}')"` : ''}>
              <span>${t(`bd_${b}`)}</span></button>`,
          )
          .join('')}</div>
        ${s.backdrop === 'custom' ? `<button class="btn ghost sm" data-a="pickWall">${ic('upload')}${t('pick_image')}</button>` : ''}
        ${s.backdrop === 'desktop' ? `<small class="hint-t">${t('native_glass_hint')}</small>` : ''}
      </div>
      ${s.backdrop === 'desktop' ? '' : row(t('blur'), `<input type="range" min="6" max="60" step="1" value="${s.blur}" data-in="range" data-k="blur"><span class="rv mono">${s.blur}</span>`)}`
          : ''
      }
      <div class="srow col"><div class="srow-l"><span>${t('accent')}</span></div>
        <div class="swatches">
          ${accents
            .map((a) => {
              const c = ACCENTS[a] ? ACCENTS[a][dark ? 1 : 0] : dark ? '#f2f2f0' : '#0b0b0b';
              return `<button class="swatch ${s.accent === a ? 'on' : ''}" data-a="set" data-k="accent" data-v="${a}" style="--c:${c}" ${a === 'mono' ? `data-tip="${t('ac_mono')}"` : ''} aria-label="${a}"></button>`;
            })
            .join('')}
          <label class="swatch custom ${s.accent === 'custom' ? 'on' : ''}" style="--c:${s.accentCustom}" data-tip="${t('ac_custom')}">
            <input type="color" value="${s.accentCustom}" data-in="accentCustom"></label>
        </div></div>
      <div class="srow col"><div class="srow-l"><span>${t('font')}</span></div>
        <div class="font-tiles">${Object.keys(FONTS)
          .map(
            (f) => `<button class="ftile ${s.font === f ? 'on' : ''}" data-a="set" data-k="font" data-v="${f}" data-hs="f-${f}" style="font-family:${FONTS[f]}, system-ui">
            <b>Аа</b><span>${f === 'system' ? t('font_system') : FONTS[f].replace(/'|Variable/g, '').trim()}</span></button>`,
          )
          .join('')}</div></div>
      ${row(t('radius'), `<input type="range" min="0" max="18" step="1" value="${s.radius}" data-in="range" data-k="radius"><span class="rv mono">${s.radius}</span>`)}
      ${row(t('density'), seg('density', s.density, [['compact', t('dens_compact')], ['normal', t('dens_normal')], ['airy', t('dens_airy')]]))}
    </section>

    <section class="card sset">
      <div class="card-h"><span class="label">${t('sounds')}</span>${ic(s.sound ? 'soundOn' : 'soundOff')}</div>
      ${row(t('sound_on'), sw('sound', s.sound))}
      ${row(t('volume'), `<input type="range" min="0" max="1" step="0.05" value="${s.volume}" data-in="range" data-k="volume" ${s.sound ? '' : 'disabled'}><span class="rv mono">${Math.round(s.volume * 100)}</span>`)}
      ${row(t('sound_startup'), `${play('startup')}${sw('soundStartup', s.soundStartup)}`)}
      ${row(t('sound_hover'), `${play('hover')}${sw('soundHover', s.soundHover)}`)}
      ${row(t('sound_click'), `${play('tick')}${sw('soundClick', s.soundClick)}`)}
      ${row(t('sound_remind'), `${play('chime')}${sw('soundRemind', s.soundRemind)}`)}
      ${row(t('intro'), `${play('intro')}${sw('intro', s.intro)}`)}
    </section>

    <section class="card sset">
      <div class="card-h"><span class="label">${t('notifications')}</span>${ic('bell')}</div>
      ${row(t('notif_on'), `${perm === 'default' ? `<button class="btn ghost sm" data-a="grant">${t('notif_grant')}</button>` : ''}${sw('notify', s.notify)}`, `<span class="mono">${permText}</span>`)}
      ${row(t('notif_test'), `<button class="btn ghost sm" data-a="testNotif">${ic('bell')}${t('notif_test')}</button>`)}
      ${row(t('ics_export'), `<button class="btn ghost sm" data-a="ics">${ic('calPlus')}.ics</button>`, t('ics_hint'))}
    </section>

    <section class="card sset">
      <div class="card-h"><span class="label">${t('general')}</span>${ic('settings')}</div>
      ${row(t('language'), seg('lang', s.lang, [['ru', 'Русский'], ['en', 'English']]))}
      ${row(t('week_start'), seg('weekStart', s.weekStart, [[1, t('monday')], [0, t('sunday')]]))}
      ${
        isElectron
          ? `${row(t('autostart'), sw('autostart', s.autostart))}${row(t('close_tray'), sw('closeToTray', s.closeToTray))}${row(t('taskbar_progress'), sw('taskbarProgress', s.taskbarProgress), t('taskbar_progress_hint'))}`
          : ''
      }
      ${row(t('defaults'), `<button class="btn ghost sm" data-a="resetSettings">${t('defaults_btn')}</button>`, t('defaults_hint'))}
    </section>

    <section class="card sset">
      <div class="card-h"><span class="label">${t('data')}</span>${ic('archive')}</div>
      <div class="srow stack"><div class="srow-l"><span>${t('transfer')}</span><small>${t('transfer_hint')}</small><small class="mono">${counts(state)}</small></div>
        <div class="srow-c"><button class="btn ghost sm" data-a="export">${ic('download')}${t('export_json')}</button><button class="btn ghost sm" data-a="import">${ic('upload')}${t('import_json')}</button></div></div>
      ${row(t('demo'), `<button class="btn ghost sm" data-a="demo">${ic('spark')}${t('demo')}</button>`, t('demo_hint'))}
      ${row(t('reset'), `<button class="btn ghost sm danger-t" data-a="reset">${ic('trash')}${t('reset')}</button>`)}
    </section>

    <section class="card sset about">
      <div class="card-h"><span class="label">${t('about')}</span><span class="label mono">v${VERSION}</span></div>
      <div class="about-b">${mark('about-m')}<div><b>Reminder</b><small>${isElectron ? 'Windows' : isCapacitor ? window.Capacitor.getPlatform() : 'Web / PWA'}</small></div></div>
      <div class="kbd-list">
        <span><kbd>1</kbd>–<kbd>5</kbd> ${t('nav_today').toLowerCase()} … ${t('nav_settings').toLowerCase()}</span>
        <span><kbd>N</kbd> ${t('new_task').toLowerCase()}</span>
        <span><kbd>H</kbd> ${t('new_habit').toLowerCase()}</span>
        <span><kbd>D</kbd> ${t('theme').toLowerCase()}</span>
        <span><kbd>M</kbd> ${t('sounds').toLowerCase()}</span>
      </div>
    </section>
  </div>`;
}

const pickFile = (accept) =>
  new Promise((resolve) => {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = accept;
    inp.onchange = () => resolve(inp.files[0] || null);
    inp.click();
  });

const loadWallpaper = async () => {
  const f = await pickFile('image/*');
  if (!f) return;
  const url = URL.createObjectURL(f);
  const img = new Image();
  img.onload = () => {
    const k = Math.min(1, 1920 / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k);
    c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const data = c.toDataURL('image/jpeg', 0.82);
    URL.revokeObjectURL(url);
    mutate((s) => {
      s.settings.wallpaper = data;
      s.settings.backdrop = 'custom';
    });
  };
  img.src = url;
};

const applySettings = (next) => {
  mutate((s) => void (s.settings = next));
  setLang(next.lang);
  native?.setAutostart?.(next.autostart);
  native?.setCloseToTray?.(next.closeToTray);
};

const counts = (s) => `${s.habits.length} ${t('habits').toLowerCase()} · ${(s.tasks || []).length} ${t('tasks').toLowerCase()} · ${Object.keys(s.checks).length} ${t('days_short')}`;

const exportJson = () => {
  const text = JSON.stringify(state, null, 2);
  if (isCapacitor) {
    modal({
      title: t('export_json'),
      body: `<textarea class="code" rows="12" readonly>${h(text)}</textarea>`,
      foot: `<span class="sp"></span><button class="btn" data-m="copy">${t('done')}</button>`,
      onMount(el, api) {
        el.querySelector('[data-m=copy]').onclick = () => {
          navigator.clipboard?.writeText(text);
          api.close();
        };
      },
    });
  } else download(`reminder-${todayKey()}.json`, text);
};

export const actions = {
  set(el) {
    const k = el.dataset.k;
    let v = el.dataset.v;
    if (k === 'weekStart') v = +v;
    setting(k, v);
    if (k === 'lang') setLang(v);
    if (k === 'backdrop' && v === 'custom' && !state.settings.wallpaper) loadWallpaper();
    snd.click();
  },
  play(el) {
    const v = el.dataset.v;
    if (v === 'intro') return window.__replayIntro?.();
    snd.unlock().then(() => {
      const prev = { ...state.settings };
      // прослушивание работает даже при выключенном переключателе
      const map = { startup: 'soundStartup', hover: 'soundHover', tick: 'soundClick', chime: 'soundRemind' };
      state.settings[map[v]] = true;
      state.settings.sound = true;
      snd[v]();
      Object.assign(state.settings, { sound: prev.sound, [map[v]]: prev[map[v]] });
    });
  },
  pickWall: () => loadWallpaper(),
  async grant() {
    await requestPermission();
    mutate(() => {});
  },
  testNotif: () => testNotification(),
  ics: () => download('reminder.ics', buildIcs(), 'text/calendar'),
  export: exportJson,
  async import() {
    // без фильтра: на телефоне файл из Telegram/почты часто приходит без типа json
    const f = await pickFile('');
    if (!f) return;
    let data;
    try {
      data = JSON.parse(await f.text());
      if (!Array.isArray(data.habits) || !data.checks || typeof data.checks !== 'object') throw new Error('bad');
    } catch {
      return toast(t('import_bad'), { icon: 'x' });
    }
    if (!(await confirmBox(t('import_q', { n: counts(data) }), { ok: t('import_json') }))) return;
    const prev = state;
    // оформление у каждого устройства своё — переносим только данные
    replaceState({ ...data, settings: state.settings });
    toast(t('imported'), { action: t('undo'), onAction: () => replaceState(prev), ms: 8000 });
  },
  resetSettings() {
    const prev = { ...state.settings };
    applySettings({ ...DEFAULT_SETTINGS });
    toast(t('defaults_done'), { action: t('undo'), onAction: () => applySettings(prev), ms: 8000 });
  },
  demo() {
    fillDemo();
    snd.success();
    toast(t('demo'));
  },
  async reset() {
    if (await confirmBox(t('reset_q'), { ok: t('reset'), danger: true })) resetAll();
  },
};

export const changes = {
  toggle(el) {
    const k = el.dataset.k;
    setting(k, el.checked);
    if (k === 'autostart') native?.setAutostart?.(el.checked);
    if (k === 'closeToTray') native?.setCloseToTray?.(el.checked);
    if (k === 'notify' && el.checked && permission() === 'default') requestPermission();
    snd.click();
  },
};

export const inputs = {
  range(el) {
    const k = el.dataset.k;
    const v = +el.value;
    // во время перетаскивания — без перерисовки, только живое применение
    mutate((s) => void (s.settings[k] = v), { silent: true });
    const rv = el.parentElement.querySelector('.rv');
    if (rv) rv.textContent = k === 'volume' ? Math.round(v * 100) : v;
    applyTheme();
    if (k === 'volume') snd.click();
  },
  accentCustom(el) {
    mutate(
      (s) => {
        s.settings.accentCustom = el.value;
        s.settings.accent = 'custom';
      },
      { silent: true },
    );
    el.parentElement.style.setProperty('--c', el.value);
    applyTheme();
  },
};
