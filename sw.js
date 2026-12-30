// Service worker: שומר את קבצי האפליקציה במכשיר (נפתחת מהר, גם בלי רשת) ומטפל בהתראות כשהאפליקציה סגורה.
// בכל עדכון של האפליקציה מעלים את VERSION (חייב להיות זהה ל-APP_VERSION ב-app.js).
var VERSION = '1.3.1';
var CACHE = 'ds-' + VERSION;
var SHELL = ['./', 'index.html', 'app.js', 'logic.js', 'config.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'badge.png',
  'fonts/assistant-he.woff2', 'fonts/assistant-la.woff2', 'fonts/frank-he.woff2', 'fonts/frank-la.woff2'];

importScripts('config.js');
var CFG = self.APP_CONFIG || {};

/**
 * לחיצה על התראה. נרשם לפני Firebase כדי לרוץ ראשון.
 * אם האפליקציה פתוחה, מודיעים לה לאן לעבור; אם היא סגורה, פותחים אותה ישר במקום הנכון.
 * הכפתור "✓ בוצע" בתזכורת: האפליקציה נפתחת ומסמנת את המשימה.
 */
self.addEventListener('notificationclick', function (e) {
  var n = e.notification || {}, d = n.data || {};
  if (d.FCM_MSG) d = d.FCM_MSG.data || {};
  if (d.go === undefined) return;
  if (e.stopImmediatePropagation) e.stopImmediatePropagation();
  if (n.close) n.close();
  var info = { go: d.go || 'today', habitId: d.habitId || '', done: e.action === 'done' ? 1 : 0 };
  var scope = self.registration.scope;
  var link = scope + '#go=' + info.go + (info.habitId ? '&h=' + info.habitId : '') + (info.done ? '&done=1' : '');
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].url.indexOf(scope) === 0 && 'focus' in list[i]) { list[i].postMessage({ open: info }); return list[i].focus(); }
    }
    return self.clients.openWindow(link);
  }));
});

if (CFG.firebase && CFG.firebase.apiKey) {
  try {
    importScripts(
      'https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js',
      'https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js'
    );
    firebase.initializeApp(CFG.firebase);
    firebase.messaging(); // ההתראה מוצגת אוטומטית
  } catch (e) { /* בלי רשת בהתקנה: ההתראות יעבדו בפעם הבאה */ }
}

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(SHELL.map(function (u) { return new Request(u, { cache: 'reload' }); }));
  }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) { // רק המטמון של האפליקציה הזו: באותה כתובת יש גם אפליקציות אחרות
    return Promise.all(keys.filter(function (k) { return k.indexOf('ds-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('message', function (e) { if (e.data === 'skipWaiting') self.skipWaiting(); });

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(caches.open(CACHE).then(function (c) {
    return req.mode === 'navigate' ? c.match('index.html') : c.match(req, { ignoreSearch: true });
  }).then(function (r) { return r || fetch(req); }));
});
