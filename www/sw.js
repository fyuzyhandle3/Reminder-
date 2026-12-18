// Service worker: приложение открывается без интернета.
const CACHE = 'reminder-v1.0.0';
const SHELL = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/app.css',
  'fonts/fonts.css',
  'js/app.js',
  'js/store.js',
  'js/stats.js',
  'js/util.js',
  'js/i18n.js',
  'js/icons.js',
  'js/charts.js',
  'js/ui.js',
  'js/sound.js',
  'js/clicks.js',
  'js/theme.js',
  'js/platform.js',
  'js/reminders.js',
  'js/editors.js',
  'js/views/today.js',
  'js/views/tracker.js',
  'js/views/plan.js',
  'js/views/analytics.js',
  'js/views/settings.js',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// сначала сеть (чтобы обновления приходили сразу), при офлайне — кэш
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('index.html'))),
  );
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((list) => {
      const w = list[0];
      return w ? w.focus() : self.clients.openWindow('./');
    }),
  );
});
