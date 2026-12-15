// Cache-first service worker so the app works fully offline after the first load.
// Bump VERSION whenever any file in FILES changes, otherwise clients keep the old version.
const VERSION = 'sportpa-v76';
const FILES = ['./', './index.html', './manifest.json', './defaults.json', './css/styles.css',
  './js/config.js', './js/i18n.js', './js/state.js', './js/parser.js', './js/views.js', './js/actions.js', './js/main.js',
  './icons/icon-192.png', './icons/icon-512.png'];

// 'reload' bypasses the HTTP cache, so a new version never picks up outdated files
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION)
    .then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'}))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Cache first without background refresh: all files always belong to the same version.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(VERSION)
    .then(c => c.match(e.request))
    .then(hit => hit || fetch(e.request).catch(() => e.request.mode === 'navigate' ? caches.match('./index.html') : Response.error())));
});
