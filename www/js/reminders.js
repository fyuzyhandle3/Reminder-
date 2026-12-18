// Напоминания: расчёт ближайших событий, срабатывание, системные уведомления,
// нативное расписание на Android/iOS и экспорт в календарь (.ics).
import { state, mutate, toggleCheck, toggleTask, isChecked } from './store.js';
import { isScheduled, activeHabits, tasksOn } from './stats.js';
import { ymd, today, addDays, at, hash, debounce, pad } from './util.js';
import { t } from './i18n.js';
import * as snd from './sound.js';
import { notice } from './ui.js';
import { isElectron, native, isCapacitor, plugin, capPlatform } from './platform.js';

const SNOOZE_MIN = 10;

/** Все события в окне [from, from + hours] */
export function upcoming(from = Date.now(), hours = 48) {
  const to = from + hours * 3600e3;
  const out = [];
  const days = Math.ceil(hours / 24) + 1;
  const t0 = today();
  for (let i = -1; i <= days; i++) {
    const d = addDays(t0, i);
    const key = ymd(d);
    for (const h of activeHabits()) {
      if (!h.time || !isScheduled(h, d) || isChecked(key, h.id)) continue;
      out.push({
        key: `h:${h.id}:${key}`,
        at: at(key, h.time).getTime(),
        title: t('r_habit', { n: h.name }),
        short: h.name,
        body: t('r_habit_body'),
        kind: 'habit',
        ref: h.id,
        date: key,
        time: h.time,
      });
    }
    for (const tk of tasksOn(key)) {
      if (!tk.time || tk.remind == null || tk.done?.[key]) continue;
      out.push({
        key: `t:${tk.id}:${key}`,
        at: at(key, tk.time).getTime() - tk.remind * 60e3,
        title: tk.title,
        short: tk.title,
        body: t('r_task_body_at', { t: tk.time }),
        kind: 'task',
        ref: tk.id,
        date: key,
        time: tk.time,
      });
    }
  }
  for (const s of state.snoozes) out.push({ ...s, key: `${s.key}:z${s.at}`, base: s.key });
  return out.filter((e) => e.at >= from && e.at <= to).sort((a, b) => a.at - b.at);
}

/* ───────── срабатывание ───────── */

function markDone(ev) {
  if (ev.kind === 'habit') {
    if (!isChecked(ev.date, ev.ref)) toggleCheck(ev.date, ev.ref);
  } else {
    const tk = state.tasks.find((x) => x.id === ev.ref);
    if (tk && !tk.done?.[ev.date]) toggleTask(ev.ref, ev.date);
  }
  snd.tick();
}

function snooze(ev) {
  mutate((s) => {
    s.snoozes.push({
      key: ev.base || ev.key,
      at: Date.now() + SNOOZE_MIN * 60e3,
      title: ev.title,
      short: ev.short,
      body: ev.body,
      kind: ev.kind,
      ref: ev.ref,
      date: ev.date,
      time: ev.time,
    });
  });
}

function systemNotify(ev) {
  if (!state.settings.notify || isCapacitor) return; // на телефоне уведомления ставит нативный планировщик
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const opts = { body: ev.body, icon: 'icons/icon-192.png', tag: ev.key, silent: true };
  try {
    const n = new Notification(ev.title, opts);
    n.onclick = () => {
      window.focus();
      native?.focus();
      n.close();
    };
  } catch {
    // Android Chrome требует уведомления через service worker
    navigator.serviceWorker?.ready.then((r) => r.showNotification(ev.title, opts)).catch(() => {});
  }
}

// у задачи время уже в тексте («Начало в 18:30»), у привычки — добавляем
const noticeBody = (ev) => (ev.kind === 'habit' && ev.time ? `${ev.time} · ${ev.body}` : ev.body);

export function fire(ev) {
  mutate(
    (s) => {
      s.fired[ev.key] = Date.now();
      if (ev.base) s.snoozes = s.snoozes.filter((z) => !(z.key === ev.base && z.at === ev.at));
    },
    { silent: true },
  );
  snd.chime();
  if (document.hidden || !document.hasFocus()) systemNotify(ev);
  if (isElectron && (document.hidden || !document.hasFocus())) native.flash?.();
  notice({
    title: ev.title,
    body: noticeBody(ev),
    actions: [
      { label: t('done'), fn: () => markDone(ev) },
      { label: t('snooze'), fn: () => snooze(ev) },
    ],
  });
}

function check() {
  const now = Date.now();
  // окно в 3 минуты назад: если устройство «спало», не засыпаем пользователя старыми событиями
  const evs = upcoming(now - 3 * 60e3, 1).filter((e) => e.at <= now && !state.fired[e.key]);
  evs.forEach(fire);
  // чистим старые записи
  const old = now - 3 * 864e5;
  if (Object.values(state.fired).some((v) => v < old)) {
    mutate(
      (s) => {
        for (const k in s.fired) if (s.fired[k] < old) delete s.fired[k];
        s.snoozes = s.snoozes.filter((z) => z.at > now - 864e5);
      },
      { silent: true },
    );
  }
}

/* ───────── нативное расписание (Capacitor) ───────── */

const syncNative = debounce(async () => {
  const LN = plugin('LocalNotifications');
  if (!LN) return;
  try {
    const pend = await LN.getPending();
    if (pend.notifications?.length) await LN.cancel({ notifications: pend.notifications.map((n) => ({ id: n.id })) });
    if (!state.settings.notify) return;
    const evs = upcoming(Date.now() + 15e3, 24 * 7).slice(0, 60); // у iOS лимит 64
    if (!evs.length) return;
    await LN.schedule({
      notifications: evs.map((ev) => ({
        id: hash(ev.key),
        title: ev.title,
        body: noticeBody(ev),
        schedule: { at: new Date(ev.at), allowWhileIdle: true },
        channelId: 'reminders',
        sound: capPlatform === 'ios' ? 'chime.wav' : undefined,
        smallIcon: 'ic_stat_reminder',
        iconColor: '#111111',
        extra: { key: ev.key },
      })),
    });
  } catch (e) {
    console.warn('native schedule failed', e);
  }
}, 800);

export async function initReminders(subscribe) {
  if (isCapacitor) {
    const LN = plugin('LocalNotifications');
    if (LN && capPlatform === 'android') {
      try {
        await LN.createChannel({
          id: 'reminders',
          name: 'Напоминания',
          description: 'Привычки и задачи',
          importance: 4,
          visibility: 1,
          sound: 'chime',
          vibration: true,
          lights: false,
        });
      } catch {}
    }
    subscribe(syncNative);
    syncNative();
  }
  setInterval(check, 10e3);
  document.addEventListener('visibilitychange', () => !document.hidden && check());
  setTimeout(check, 2500);
}

/* ───────── разрешения ───────── */

export function permission() {
  if (isCapacitor) return 'native';
  if (!('Notification' in window)) return 'unsupported';
  return Notification.permission; // granted | denied | default
}

export async function requestPermission() {
  if (isCapacitor) {
    const LN = plugin('LocalNotifications');
    const r = await LN?.requestPermissions();
    syncNative();
    return r?.display || 'denied';
  }
  if (!('Notification' in window)) return 'unsupported';
  return Notification.requestPermission();
}

export function testNotification() {
  const ev = {
    key: `test:${Date.now()}`,
    title: t('test_title'),
    body: t('test_body'),
    kind: 'test',
    time: '',
  };
  snd.chime();
  if (isCapacitor) {
    plugin('LocalNotifications')?.schedule({
      notifications: [{ id: hash(ev.key), title: ev.title, body: ev.body, schedule: { at: new Date(Date.now() + 1500) }, channelId: 'reminders', smallIcon: 'ic_stat_reminder' }],
    });
  } else if ('Notification' in window && Notification.permission === 'granted') {
    try {
      new Notification(ev.title, { body: ev.body, icon: 'icons/icon-192.png', silent: true });
    } catch {
      navigator.serviceWorker?.ready.then((r) => r.showNotification(ev.title, { body: ev.body, icon: 'icons/icon-192.png' }));
    }
  }
  notice({ title: ev.title, body: ev.body, actions: [{ label: t('done') }], ms: 6000 });
}

/* ───────── экспорт в календарь ───────── */

const icsEsc = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
const icsDT = (key, time) => key.replaceAll('-', '') + 'T' + time.replace(':', '') + '00';
const fold = (line) => {
  const out = [];
  while (line.length > 72) {
    out.push(line.slice(0, 72));
    line = ' ' + line.slice(72);
  }
  out.push(line);
  return out.join('\r\n');
};
const BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

export function buildIcs() {
  const now = new Date();
  const stamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}00Z`;
  const tk = ymd(today());
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Reminder//RU', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Reminder'];
  const alarm = (min, text) => [
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${icsEsc(text)}`,
    `TRIGGER:${min ? `-PT${min}M` : 'PT0M'}`,
    'END:VALARM',
  ];
  for (const h of activeHabits()) {
    if (!h.time) continue;
    L.push(
      'BEGIN:VEVENT',
      `UID:habit-${h.id}@reminder`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${icsDT(tk, h.time)}`,
      'DURATION:PT15M',
      `RRULE:FREQ=WEEKLY;BYDAY=${h.days.map((d) => BYDAY[d]).join(',')}`,
      `SUMMARY:${icsEsc(h.name)}`,
      ...alarm(0, h.name),
      'END:VEVENT',
    );
  }
  for (const x of state.tasks) {
    if (!x.time) continue;
    if (x.repeat === 'none' && x.date < tk) continue;
    const rr = { daily: 'FREQ=DAILY', weekdays: 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR', weekly: 'FREQ=WEEKLY' }[x.repeat];
    L.push(
      'BEGIN:VEVENT',
      `UID:task-${x.id}@reminder`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${icsDT(x.date, x.time)}`,
      `DURATION:PT${x.dur || 30}M`,
      ...(rr ? [`RRULE:${rr}`] : []),
      `SUMMARY:${icsEsc(x.title)}`,
      ...(x.note ? [`DESCRIPTION:${icsEsc(x.note)}`] : []),
      ...(x.remind != null ? alarm(x.remind, x.title) : []),
      'END:VEVENT',
    );
  }
  L.push('END:VCALENDAR');
  return L.map(fold).join('\r\n');
}
