// Линейные иконки 24×24. Нарисованы вручную, одна толщина линии.

const P = {
  // интерфейс
  today: '<circle cx="12" cy="12" r="4"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>',
  tracker: '<rect x="3.5" y="3.5" width="7" height="7"/><rect x="13.5" y="3.5" width="7" height="7"/><rect x="3.5" y="13.5" width="7" height="7"/><path d="m14.2 17.2 2.1 2.1 3.9-4.4"/>',
  plan: '<rect x="3.5" y="5" width="17" height="15.5" rx="1.2"/><path d="M3.5 9.5h17M8 3v4M16 3v4M7.5 13.5h4M7.5 17h7"/>',
  stats: '<path d="M3.5 20.5h17M6.5 17v-4.5M11.5 17V7M16.5 17v-7.5"/>',
  settings: '<path d="M4 7h9.5M18.5 7H20M4 17h3.5M12.5 17H20"/><circle cx="16" cy="7" r="2.3"/><circle cx="10" cy="17" r="2.3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  chevL: '<path d="m14.5 5.5-6.5 6.5 6.5 6.5"/>',
  chevR: '<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>',
  chevD: '<path d="m6 9.5 6 6 6-6"/>',
  bell: '<path d="M6 16v-5a6 6 0 1 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>',
  archive: '<rect x="3.5" y="4" width="17" height="5"/><path d="M5 9v11h14V9M10 13h4"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  repeat: '<path d="M4 11V9.5a3 3 0 0 1 3-3h12M16 3.5l3 3-3 3M20 13v1.5a3 3 0 0 1-3 3H5M8 20.5l-3-3 3-3"/>',
  flag: '<path d="M5.5 21V3.5M5.5 4.5h12l-2.5 4 2.5 4h-12"/>',
  up: '<path d="M12 19V5M6.5 10.5 12 5l5.5 5.5"/>',
  down: '<path d="M12 5v14M6.5 13.5 12 19l5.5-5.5"/>',
  soundOn: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
  soundOff: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/>',
  moon: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>',
  download: '<path d="M12 4v11M7 10.5l5 5 5-5M4.5 20h15"/>',
  upload: '<path d="M12 15.5V4.5M7 9l5-5 5 5M4.5 20h15"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z"/>',
  calPlus: '<rect x="3.5" y="5" width="17" height="15.5" rx="1.2"/><path d="M3.5 9.5h17M8 3v4M16 3v4M12 12.5v5M9.5 15h5"/>',
  more: '<path d="M6 12h.01M12 12h.01M18 12h.01" stroke-width="2.6"/>',
  grip: '<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" stroke-width="2.4"/>',
  spark: '<path d="M12 3.5v4M12 16.5v4M3.5 12h4M16.5 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
  dot: '<circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/>',

  // привычки
  alarm: '<circle cx="12" cy="13" r="7"/><path d="M12 9.5V13l2.5 1.5M4.5 5.5 7 3.5M19.5 5.5 17 3.5"/>',
  dumbbell: '<path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>',
  stopwatch: '<circle cx="12" cy="13.5" r="7"/><path d="M12 13.5V10M10 3.5h4M18 7l1.5-1.5"/>',
  book: '<path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5c-3.5-.5-6.5 0-8.5 1.5zM12 6.5v13"/>',
  pen: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="1.2"/><path d="M3.5 9.5h17M8 3v4M16 3v4M7.5 13.5h4M7.5 17h7"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  code: '<path d="m8.5 7.5-5 4.5 5 4.5M15.5 7.5l5 4.5-5 4.5M13.5 5l-3 14"/>',
  bulb: '<path d="M9 17.5h6M10 20.5h4M8.5 14.5a6 6 0 1 1 7 0c-.7.6-1 1.3-1 2v1h-5v-1c0-.7-.3-1.4-1-2z"/>',
  drop: '<path d="M12 3.5s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  leaf: '<path d="M5 19c0-8 5-13.5 15-14-.5 10-6 15-14 15M5 19l7-7"/>',
  snow: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5"/>',
  heart: '<path d="M12 19.5s-7.5-4.6-7.5-10A4 4 0 0 1 12 7a4 4 0 0 1 7.5 2.5c0 5.4-7.5 10-7.5 10z"/>',
  ban: '<circle cx="12" cy="12" r="8.5"/><path d="m6 6 12 12"/>',
  phoneoff: '<rect x="7" y="3.5" width="10" height="17" rx="2"/><path d="M11 17.5h2M4 4l16 16"/>',
  wine: '<path d="M8 3.5h8l-.5 5a3.5 3.5 0 0 1-7 0zM12 12v8M8.5 20.5h7"/>',
  coffee: '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10.5h1.5a2.5 2.5 0 0 1 0 5H16M8.5 3.5V6M12 3.5V6"/>',
  music: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
  coin: '<circle cx="12" cy="12" r="8.5"/><path d="M14.5 9c-.5-1-1.5-1.5-2.5-1.5-1.5 0-2.5.8-2.5 2 0 2.8 5 1.7 5 4.5 0 1.2-1.1 2-2.5 2-1.2 0-2.2-.6-2.6-1.6M12 6v1.5M12 16.5V18"/>',
  bed: '<path d="M3.5 19V6M3.5 15h17v4M20.5 15v-3a3 3 0 0 0-3-3h-7v6"/><circle cx="7" cy="11.5" r="1.8"/>',
  lotus: '<circle cx="12" cy="5.5" r="2"/><path d="M4.5 19.5c2-1 4.5-1.5 7.5-1.5s5.5.5 7.5 1.5M7.5 16.5l2-5.5h5l2 5.5M9.5 11l-3.5 2.5M14.5 11l3.5 2.5"/>',
  lang: '<path d="M4 5.5h9M8.5 3.5v2M6 5.5c.5 3 2.5 5.5 5 7M11 5.5c-.5 3-3 6-6 7.5M12.5 20.5l4-9.5 4 9.5M14 17h5"/>',
  pill: '<path d="M10.2 5.3a4.2 4.2 0 0 1 6 0l2.5 2.5a4.2 4.2 0 0 1 0 6l-4.9 4.9a4.2 4.2 0 0 1-6 0l-2.5-2.5a4.2 4.2 0 0 1 0-6zM7.8 7.8l8.4 8.4"/>',
  sun2: '<path d="M3.5 17.5h17M7 17.5a5 5 0 0 1 10 0M12 7.5V5M5.8 10.3 4 8.5M18.2 10.3 20 8.5M7 21h10"/>',
  walk: '<circle cx="13" cy="4.5" r="1.7"/><path d="m9 21 2.5-6.5 2.5 2.5v4M10 11l1.5-3.5L15 9l1.5 3M11.5 7.5 8 9.5 7 12.5"/>',
  checksq: '<rect x="4" y="4" width="16" height="16" rx="1.5"/><path d="m8 12 3 3 5-6"/>',
};

export const HABIT_ICONS = [
  'alarm', 'sun2', 'dumbbell', 'walk', 'stopwatch', 'book', 'pen', 'calendar', 'target', 'code', 'bulb', 'lang',
  'drop', 'leaf', 'snow', 'heart', 'lotus', 'bed', 'ban', 'phoneoff', 'wine', 'coffee', 'music', 'coin', 'pill', 'checksq',
];

export const ic = (name, cls = '') =>
  `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${P[name] || P.checksq}</svg>`;

/** Знак приложения — ступени из клеток трекера */
export const mark = (cls = '') => `<svg class="mark ${cls}" viewBox="0 0 24 24" aria-hidden="true">
  <rect x="1.75" y="1.75" width="5.5" height="5.5" rx=".6" fill="none" stroke="currentColor" stroke-width="1" opacity=".38"/>
  <rect x="9.25" y="1.75" width="5.5" height="5.5" rx=".6" fill="none" stroke="currentColor" stroke-width="1" opacity=".38"/>
  <rect x="16.5" y="1.5" width="6" height="6" rx=".7" fill="currentColor"/>
  <rect x="1.75" y="9.25" width="5.5" height="5.5" rx=".6" fill="none" stroke="currentColor" stroke-width="1" opacity=".38"/>
  <rect x="9" y="9" width="6" height="6" rx=".7" fill="currentColor"/>
  <rect x="16.5" y="9" width="6" height="6" rx=".7" fill="currentColor"/>
  <rect x="1.5" y="16.5" width="6" height="6" rx=".7" fill="currentColor"/>
  <rect x="9" y="16.5" width="6" height="6" rx=".7" fill="currentColor"/>
  <rect x="16.5" y="16.5" width="6" height="6" rx=".7" fill="currentColor"/>
</svg>`;
