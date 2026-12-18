// Применение оформления: тема, стекло, акцент, шрифт, скругления, фон.
import { state } from './store.js';
import { isElectron, native } from './platform.js';

export const ACCENTS = {
  mono: null,
  amber: ['#a87a06', '#f0c14b'],
  ice: ['#2a64c4', '#9cc7ff'],
  signal: ['#c9372a', '#ff6b5e'],
  moss: ['#2b7a4e', '#79d6a3'],
  rose: ['#b5476c', '#f29bb8'],
};

export const FONTS = {
  onest: "'Onest Variable'",
  geologica: "'Geologica Variable'",
  manrope: "'Manrope Variable'",
  mono: "'JetBrains Mono Variable'",
  system: 'system-ui',
};
const FALLBACK = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

const mq = matchMedia('(prefers-color-scheme: dark)');
let lastNative = '';
export const isDark = () => {
  const t = state.settings.theme;
  return t === 'dark' || (t === 'auto' && mq.matches);
};

/** Цвет текста поверх акцента — чёрный или белый по яркости */
const ink = (hex) => {
  const c = hex.replace('#', '');
  const n = parseInt(c.length === 3 ? c.replace(/./g, '$&$&') : c, 16);
  const r = (n >> 16) & 255,
    g = (n >> 8) & 255,
    b = n & 255;
  const L = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return L > 0.6 ? '#0b0b0b' : '#ffffff';
};

export function applyTheme() {
  const s = state.settings;
  const root = document.documentElement;
  const dark = isDark();
  root.classList.toggle('dark', dark);
  root.classList.toggle('light', !dark);
  const glass = dark ? s.glass : s.glassLight;
  root.classList.toggle('glass-on', !!glass);
  root.dataset.density = s.density;
  root.dataset.backdrop = s.backdrop;
  root.dataset.font = s.font;

  let ac = s.accent === 'custom' ? s.accentCustom : ACCENTS[s.accent]?.[dark ? 1 : 0];
  const mono = !ac;
  if (!ac) ac = dark ? '#f2f2f0' : '#0b0b0b';
  root.classList.toggle('accent-mono', mono);
  root.style.setProperty('--accent', ac);
  root.style.setProperty('--accent-ink', ink(ac));
  root.style.setProperty('--r', `${s.radius}px`);
  root.style.setProperty('--blur', `${s.blur}px`);
  root.style.setProperty('--font', `${FONTS[s.font] || FONTS.onest}, ${FALLBACK}`);
  root.style.setProperty('--wall', s.backdrop === 'custom' && s.wallpaper ? `url("${s.wallpaper}")` : 'none');

  const nativeGlass = isElectron && glass && s.backdrop === 'desktop' && native?.supportsMaterial;
  root.classList.toggle('native-glass', !!nativeGlass);

  const bg = dark ? '#0a0a0b' : '#f2f2f0';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', bg);
  const nat = JSON.stringify({ dark, material: nativeGlass ? 'acrylic' : 'none', bg });
  if (nat !== lastNative) {
    lastNative = nat;
    native?.setAppearance?.(JSON.parse(nat));
    // светлые значки на тёмной теме и наоборот (Android / iOS)
    window.Capacitor?.Plugins?.StatusBar?.setStyle({ style: dark ? 'DARK' : 'LIGHT' })?.catch?.(() => {});
  }
}

mq.addEventListener?.('change', () => state.settings.theme === 'auto' && applyTheme());
