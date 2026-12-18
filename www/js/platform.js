// Где мы запущены: Electron (ПК), Capacitor (Android/iOS) или обычный браузер/PWA.

export const native = window.native || null; // мост из electron/preload.js
export const isElectron = !!native?.isElectron;

const cap = window.Capacitor;
export const isCapacitor = !!(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
export const capPlatform = isCapacitor ? cap.getPlatform() : null; // 'android' | 'ios'
export const plugin = (name) => (isCapacitor ? cap.Plugins?.[name] : null);

export const isIOS =
  /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const isAndroid = /Android/i.test(navigator.userAgent);
export const isStandalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const isTouch = matchMedia('(pointer: coarse)').matches;

/** Скачать файл — в браузере и Electron через ссылку */
export function download(name, text, mime = 'application/json') {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
