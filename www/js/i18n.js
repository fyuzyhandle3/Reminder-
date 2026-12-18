// Тексты интерфейса. Русский — основной, английский — запасной.

const ru = {
  app: 'Reminder',
  nav_today: 'Сегодня',
  nav_tracker: 'Трекер',
  nav_plan: 'План',
  nav_stats: 'Статистика',
  nav_settings: 'Настройки',

  week: 'Неделя',
  day_of_year: 'День {n} из {t}',
  w_week: 'Неделя {n}',
  habits: 'Привычки',
  my_habits: 'Мои привычки',
  tasks: 'Задачи',
  goals: 'Цели',
  today_habits: 'Привычки на сегодня',
  today_plan: 'План на день',
  no_time: 'Без времени',
  add_task: 'Задача',
  add_habit: 'Привычка',
  add_goal: 'Цель',
  new_task: 'Новая задача',
  new_habit: 'Новая привычка',
  new_goal: 'Новая цель',
  edit_task: 'Задача',
  edit_habit: 'Привычка',
  edit_goal: 'Цель',
  quick_add: 'Добавить задачу — например «09:30 Созвон»',
  done_of: '{d} из {t}',
  habits_done: 'привычек выполнено',
  tasks_done: 'задач закрыто',
  nothing_today: 'На сегодня ничего не запланировано.',
  no_habits: 'Пока нет ни одной привычки.',
  create_first: 'Создать первую',
  wellness: 'Самочувствие',
  mood: 'Настроение',
  sleep: 'Сон',
  sleep_h: 'Сон, ч',
  hours: 'ч',
  min: 'мин',
  note_day: 'Заметка дня',
  note_ph: 'Что получилось, что мешало, что завтра иначе…',
  mood_1: 'Плохо',
  mood_2: 'Так себе',
  mood_3: 'Ровно',
  mood_4: 'Хорошо',
  mood_5: 'Отлично',
  month_overview: 'Обзор месяца',
  tracked_days: 'Дней отмечено',
  perfect_days: 'Идеальных дней',
  avg_per_day: 'В среднем за день',
  active_habits: 'Активных привычек',
  best_streak: 'Лучшая серия',
  cur_streak: 'Текущая серия',
  streak: 'Серия',
  consistency: 'Динамика',
  daily_completion: 'Выполнение по дням',
  next_up: 'Ближайшее',
  nothing_soon: 'Ближайших напоминаний нет.',
  in_min: 'через {m} мин',
  in_hm: 'через {h} ч {m} мин',
  now: 'сейчас',
  tomorrow: 'завтра',
  days_short: 'дн.',
  streak_days: '{n} дн. подряд',

  daily_progress: 'Прогресс по дням',
  weekly_progress: 'Прогресс по неделям',
  overall_wellness: 'Общее самочувствие',
  month_total: 'Итог',
  manage: 'Управлять',
  year: 'Год',
  month: 'Месяц',
  legend_done: 'Выполнено',
  legend_missed: 'Пропущено',
  legend_today: 'Сегодня',
  legend_upcoming: 'Впереди',
  legend_off: 'Не по плану',

  plan_week: 'Неделя',
  this_week: 'Эта неделя',
  goals_hint: 'Большая цель — это набор маленьких шагов.',
  no_goals: 'Целей пока нет.',
  steps: 'Шаги',
  add_step: 'Добавить шаг…',
  deadline: 'Дедлайн',
  days_left: 'осталось {n} дн.',
  overdue: 'просрочено',
  no_deadline: 'без срока',
  drop_here: 'Перетащите сюда',

  period_month: 'Месяц',
  period_quarter: '3 месяца',
  period_year: 'Год',
  completion: 'Выполнение',
  avg_sleep: 'Средний сон',
  avg_mood: 'Среднее настроение',
  habit_analysis: 'Анализ привычек',
  by_weekday: 'По дням недели',
  year_map: 'Карта года',
  insights: 'Наблюдения',
  less: 'Меньше',
  more: 'Больше',
  ins_best_wd: 'Сильнейший день недели — {d}: {p}% выполнения.',
  ins_worst_wd: 'Слабее всего проходит {d} — {p}%.',
  ins_sleep: 'Когда вы спите 7 ч и больше, выполнение выше на {p} п.п.',
  ins_sleep_neg: 'Интересно: при сне меньше 7 ч выполнение выше на {p} п.п.',
  ins_mood: 'В дни с хорошим настроением выполнено {a}% против {b}% в остальные.',
  ins_top: 'Самая стабильная привычка — «{n}» ({p}%).',
  ins_weak: 'Больше всего внимания требует «{n}» ({p}%).',
  ins_empty: 'Отмечайте привычки несколько дней — здесь появятся выводы.',

  // настройки
  appearance: 'Оформление',
  theme: 'Тема',
  theme_light: 'Светлая',
  theme_dark: 'Тёмная',
  theme_auto: 'Как в системе',
  glass: 'Матовое стекло',
  glass_hint: 'Полупрозрачные панели с размытием фона.',
  backdrop: 'Фон под стеклом',
  bd_graphite: 'Графит',
  bd_night: 'Ночь',
  bd_smoke: 'Дым',
  bd_steel: 'Сталь',
  bd_desktop: 'Рабочий стол',
  bd_custom: 'Своё фото',
  pick_image: 'Выбрать изображение',
  blur: 'Размытие',
  accent: 'Акцент',
  ac_mono: 'Монохром',
  ac_custom: 'Свой цвет',
  font: 'Шрифт',
  font_system: 'Системный',
  radius: 'Скругление углов',
  density: 'Плотность',
  dens_compact: 'Компактно',
  dens_normal: 'Обычно',
  dens_airy: 'Свободно',
  sounds: 'Звук',
  sound_on: 'Звуки интерфейса',
  volume: 'Громкость',
  sound_startup: 'Звук запуска',
  sound_hover: 'Отклик при наведении',
  sound_click: 'Отклик на отметки',
  sound_remind: 'Звук напоминания',
  intro: 'Заставка при запуске',
  preview: 'Прослушать',
  notifications: 'Напоминания',
  notif_on: 'Системные уведомления',
  notif_grant: 'Разрешить',
  notif_test: 'Проверить',
  notif_granted: 'разрешены',
  notif_denied: 'запрещены в системе',
  notif_default: 'не запрошены',
  notif_unsupported: 'не поддерживаются',
  ics_export: 'Экспорт в календарь (.ics)',
  ics_hint: 'Для iPhone: календарь будет напоминать даже при закрытом приложении.',
  general: 'Общее',
  language: 'Язык',
  week_start: 'Начало недели',
  monday: 'Понедельник',
  sunday: 'Воскресенье',
  desktop: 'Компьютер',
  autostart: 'Запускать вместе с Windows',
  close_tray: 'Сворачивать в трей при закрытии',
  taskbar_progress: 'Прогресс дня на панели задач',
  taskbar_progress_hint: 'Полоса на кнопке приложения, пока привычки дня не закрыты.',
  native_glass_hint: 'Сквозь окно видно размытый рабочий стол.',
  data: 'Данные',
  export_json: 'Сохранить файл',
  import_json: 'Загрузить файл',
  defaults: 'Настройки по умолчанию',
  defaults_btn: 'Сбросить',
  defaults_hint: 'Тема, фон, звуки и остальные настройки — как при первой установке. Привычки, отметки и задачи останутся.',
  defaults_done: 'Настройки сброшены',
  transfer: 'Перенос на другое устройство',
  transfer_hint: 'Сохраните файл, отправьте его себе (Telegram, почта, облако) и на телефоне нажмите «Загрузить файл». Перенесутся привычки, отметки, задачи, цели и самочувствие.',
  import_q: 'Привычки, отметки, задачи и цели на этом устройстве заменятся данными из файла ({n}). Оформление останется как есть.',
  demo: 'Демо-история',
  demo_hint: 'Заполнит последние 60 дней случайными отметками, чтобы посмотреть статистику.',
  reset: 'Удалить всё',
  reset_q: 'Удалить все привычки, задачи, цели и историю? Это нельзя отменить.',
  imported: 'Данные загружены',
  import_bad: 'Не удалось прочитать файл',
  about: 'О приложении',
  shortcuts: 'Клавиши',

  // формы
  title: 'Название',
  name: 'Название',
  icon: 'Значок',
  schedule: 'Расписание',
  every_day: 'Каждый день',
  weekdays: 'Будни',
  weekends: 'Выходные',
  remind_at: 'Напомнить в',
  remind: 'Напоминание',
  remind_none: 'Без напоминания',
  remind_0: 'В момент начала',
  remind_5: 'За 5 минут',
  remind_15: 'За 15 минут',
  remind_30: 'За 30 минут',
  remind_60: 'За час',
  date: 'Дата',
  time: 'Время',
  duration: 'Длительность, мин',
  repeat: 'Повтор',
  rep_none: 'Не повторять',
  rep_daily: 'Каждый день',
  rep_weekdays: 'По будням',
  rep_weekly: 'Каждую неделю',
  note: 'Заметка',
  goal: 'Цель',
  goal_none: 'Без цели',
  priority: 'Приоритет',
  prio_0: 'Обычный',
  prio_1: 'Важно',
  prio_2: 'Срочно',
  save: 'Сохранить',
  cancel: 'Отмена',
  delete: 'Удалить',
  archive: 'В архив',
  restore: 'Вернуть',
  archived: 'Архив',
  close: 'Закрыть',
  confirm: 'Подтвердить',
  edit: 'Изменить',
  done: 'Готово',
  snooze: 'Через 10 мин',
  deleted: 'Удалено',
  saved: 'Сохранено',
  undo: 'Вернуть',
  name_required: 'Нужно название',

  // напоминания
  r_habit: 'Пора: {n}',
  r_task: '{n}',
  r_task_body_at: 'Начало в {t}',
  r_habit_body: 'Отметьте, когда сделаете.',
  all_done: 'Все привычки на сегодня выполнены',
  tap_start: 'Нажмите, чтобы начать',
  test_title: 'Проверка напоминания',
  test_body: 'Так будут выглядеть уведомления.',
};

const en = {
  nav_today: 'Today', nav_tracker: 'Tracker', nav_plan: 'Plan', nav_stats: 'Statistics', nav_settings: 'Settings',
  week: 'Week', day_of_year: 'Day {n} of {t}', w_week: 'Week {n}', habits: 'Habits', my_habits: 'My habits',
  tasks: 'Tasks', goals: 'Goals', today_habits: "Today's habits", today_plan: 'Plan for the day', no_time: 'Anytime',
  add_task: 'Task', add_habit: 'Habit', add_goal: 'Goal', new_task: 'New task', new_habit: 'New habit', new_goal: 'New goal',
  edit_task: 'Task', edit_habit: 'Habit', edit_goal: 'Goal', quick_add: 'Add a task — e.g. “09:30 Call”',
  done_of: '{d} of {t}', habits_done: 'habits done', tasks_done: 'tasks closed', nothing_today: 'Nothing planned for today.',
  no_habits: 'No habits yet.', create_first: 'Create the first one', wellness: 'Wellness', mood: 'Mood', sleep: 'Sleep',
  sleep_h: 'Sleep, h', hours: 'h', min: 'min', note_day: 'Note of the day', note_ph: 'What worked, what got in the way…',
  mood_1: 'Bad', mood_2: 'Meh', mood_3: 'Okay', mood_4: 'Good', mood_5: 'Great',
  month_overview: 'Month overview', tracked_days: 'Days tracked', perfect_days: 'Perfect days', avg_per_day: 'Avg done / day',
  active_habits: 'Active habits', best_streak: 'Best streak', cur_streak: 'Current streak', streak: 'Streak', consistency: 'Consistency trend',
  daily_completion: 'Daily completion', next_up: 'Next up', nothing_soon: 'No upcoming reminders.',
  in_min: 'in {m} min', in_hm: 'in {h} h {m} min', now: 'now', tomorrow: 'tomorrow', days_short: 'd', streak_days: '{n} days in a row',
  daily_progress: 'Daily progress', weekly_progress: 'Weekly progress', overall_wellness: 'Overall wellness', month_total: 'Total',
  manage: 'Manage', year: 'Year', month: 'Month', legend_done: 'Completed', legend_missed: 'Missed', legend_today: 'Today',
  legend_upcoming: 'Upcoming', legend_off: 'Not scheduled', plan_week: 'Week', this_week: 'This week',
  goals_hint: 'A big goal is a set of small steps.', no_goals: 'No goals yet.', steps: 'Steps', add_step: 'Add a step…',
  deadline: 'Deadline', days_left: '{n} days left', overdue: 'overdue', no_deadline: 'no deadline', drop_here: 'Drop here',
  period_month: 'Month', period_quarter: '3 months', period_year: 'Year', completion: 'Completion', avg_sleep: 'Avg sleep',
  avg_mood: 'Avg mood', habit_analysis: 'Habit analysis', by_weekday: 'By weekday', year_map: 'Year map', insights: 'Insights',
  less: 'Less', more: 'More', ins_best_wd: 'Strongest weekday — {d}: {p}% completion.', ins_worst_wd: 'Weakest is {d} — {p}%.',
  ins_sleep: 'With 7+ hours of sleep your completion is {p} pp higher.', ins_sleep_neg: 'Curious: with under 7 h of sleep completion is {p} pp higher.',
  ins_mood: 'On good-mood days you complete {a}% vs {b}% otherwise.', ins_top: 'Most consistent habit — “{n}” ({p}%).',
  ins_weak: '“{n}” needs the most attention ({p}%).', ins_empty: 'Track for a few days — insights will appear here.',
  appearance: 'Appearance', theme: 'Theme', theme_light: 'Light', theme_dark: 'Dark', theme_auto: 'System', glass: 'Frosted glass',
  glass_hint: 'Translucent panels with a blurred backdrop.', backdrop: 'Backdrop', bd_graphite: 'Graphite', bd_night: 'Night',
  bd_smoke: 'Smoke', bd_steel: 'Steel', bd_desktop: 'Desktop', bd_custom: 'Own photo', pick_image: 'Choose image', blur: 'Blur', accent: 'Accent',
  ac_mono: 'Mono', ac_custom: 'Custom', font: 'Font', font_system: 'System', radius: 'Corner radius', density: 'Density',
  dens_compact: 'Compact', dens_normal: 'Normal', dens_airy: 'Airy', sounds: 'Sound', sound_on: 'Interface sounds', volume: 'Volume',
  sound_startup: 'Startup sound', sound_hover: 'Hover feedback', sound_click: 'Check feedback', sound_remind: 'Reminder sound',
  intro: 'Intro on launch', preview: 'Preview', notifications: 'Reminders', notif_on: 'System notifications', notif_grant: 'Allow',
  notif_test: 'Test', notif_granted: 'allowed', notif_denied: 'blocked by system', notif_default: 'not requested', notif_unsupported: 'not supported',
  ics_export: 'Export to calendar (.ics)', ics_hint: 'For iPhone: the calendar reminds you even when the app is closed.',
  general: 'General', language: 'Language', week_start: 'Week starts on', monday: 'Monday', sunday: 'Sunday', desktop: 'Desktop',
  autostart: 'Launch with Windows', close_tray: 'Minimize to tray on close', taskbar_progress: 'Day progress on the taskbar', taskbar_progress_hint: 'A bar on the app button until the day is done.',
  native_glass_hint: 'The blurred desktop shows through the window.', data: 'Data', export_json: 'Save file', import_json: 'Load file',
  defaults: 'Default settings', defaults_btn: 'Reset', defaults_hint: 'Theme, backdrop, sounds and other settings go back to how they were on install. Habits, checks and tasks stay.', defaults_done: 'Settings reset',
  transfer: 'Move to another device', transfer_hint: 'Save the file, send it to yourself (Telegram, email, cloud) and tap “Load file” on your phone. Habits, checks, tasks, goals and wellness move over.',
  import_q: 'Habits, checks, tasks and goals on this device will be replaced with the file ({n}). Appearance stays as it is.',
  demo: 'Demo history', demo_hint: 'Fills the last 60 days with random checks to preview statistics.', reset: 'Delete everything',
  reset_q: 'Delete all habits, tasks, goals and history? This cannot be undone.', imported: 'Data imported', import_bad: 'Could not read the file',
  about: 'About', shortcuts: 'Shortcuts', title: 'Title', name: 'Name', icon: 'Icon', schedule: 'Schedule', every_day: 'Every day',
  weekdays: 'Weekdays', weekends: 'Weekends', remind_at: 'Remind at', remind: 'Reminder', remind_none: 'No reminder', remind_0: 'At start',
  remind_5: '5 min before', remind_15: '15 min before', remind_30: '30 min before', remind_60: '1 hour before', date: 'Date', time: 'Time',
  duration: 'Duration, min', repeat: 'Repeat', rep_none: 'Never', rep_daily: 'Every day', rep_weekdays: 'Weekdays', rep_weekly: 'Every week',
  note: 'Note', goal: 'Goal', goal_none: 'No goal', priority: 'Priority', prio_0: 'Normal', prio_1: 'Important', prio_2: 'Urgent',
  save: 'Save', cancel: 'Cancel', delete: 'Delete', archive: 'Archive', restore: 'Restore', archived: 'Archived', close: 'Close',
  confirm: 'Confirm', edit: 'Edit', done: 'Done', snooze: 'In 10 min', deleted: 'Deleted', saved: 'Saved', undo: 'Undo',
  name_required: 'A name is required', r_habit: 'Time for: {n}', r_task: '{n}', r_task_body_at: 'Starts at {t}',
  r_habit_body: 'Check it off when done.', all_done: 'All habits for today are done', tap_start: 'Tap to begin',
  test_title: 'Reminder test', test_body: 'This is how reminders will look.',
};

const dicts = { ru, en };
let lang = 'ru';

export const setLang = (l) => {
  lang = dicts[l] ? l : 'ru';
  document.documentElement.lang = lang;
};
export const getLang = () => lang;

export const t = (key, vars) => {
  let s = dicts[lang][key] ?? ru[key] ?? key;
  if (vars) for (const k in vars) s = s.replaceAll(`{${k}}`, vars[k]);
  return s;
};

const locale = () => (lang === 'ru' ? 'ru-RU' : 'en-GB');

export const monthName = (m, form = 'nominative') => {
  const d = new Date(2026, m, 1);
  if (lang === 'ru' && form === 'nominative') {
    const s = d.toLocaleString('ru-RU', { month: 'long' });
    return s[0].toUpperCase() + s.slice(1);
  }
  if (lang === 'ru' && form === 'genitive') {
    return new Date(2026, m, 5).toLocaleString('ru-RU', { day: 'numeric', month: 'long' }).replace(/^\d+\s/, '');
  }
  const s = d.toLocaleString(locale(), { month: 'long' });
  return s[0].toUpperCase() + s.slice(1);
};
export const monthShort = (m) => {
  const s = new Date(2026, m, 1).toLocaleString(locale(), { month: 'short' }).replace('.', '');
  return s[0].toUpperCase() + s.slice(1);
};

/** Короткое название дня недели по getDay() (0 = Вс) */
export const wdShort = (wd) => {
  const ruS = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
  const enS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
  return (lang === 'ru' ? ruS : enS)[wd];
};
export const wdLong = (wd) => {
  const s = new Date(2026, 0, 4 + wd).toLocaleString(locale(), { weekday: 'long' });
  return s[0].toUpperCase() + s.slice(1);
};
/** Для фраз «во вторник»: в RU берём винительный падеж */
export const wdIn = (wd) => {
  if (lang !== 'ru') return wdLong(wd);
  return ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'][wd];
};

export const fmtDateLong = (d) => {
  const wd = wdLong(d.getDay());
  if (lang === 'ru') return `${wd}, ${d.getDate()} ${monthName(d.getMonth(), 'genitive')}`;
  return `${wd}, ${d.getDate()} ${monthName(d.getMonth())}`;
};
export const fmtDateShort = (d) => `${d.getDate()} ${monthShort(d.getMonth()).toLowerCase()}`;
