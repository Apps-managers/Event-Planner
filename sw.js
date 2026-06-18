/* Event Planner — Service Worker */
const CACHE = 'ep-v1';
const CORE = [
  './', './index.html', './manifest.webmanifest',
  './icon-192.png', './icon-512.png', './apple-touch-icon.png', './icon-maskable-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  // صفحه‌ی اصلی: اول شبکه (تا همیشه آخرین نسخه)، بعد کش (آفلاین)
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(r => { caches.open(CACHE).then(c => c.put('./index.html', r.clone())); return r; })
                .catch(() => caches.match('./index.html'))
    );
    return;
  }
  // بقیه: اول کش، بعد شبکه
  e.respondWith(
    caches.match(req).then(cached => cached || fetch(req).then(r => {
      try {
        const u = new URL(req.url);
        if (u.origin === location.origin) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
      } catch (_) {}
      return r;
    }).catch(() => cached))
  );
});

// کلیک روی نوتیفیکیشن → باز کردن/فوکوس اپ
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(
    clients.matchAll({ type: 'window' }).then(ws => {
      for (const w of ws) { if ('focus' in w) return w.focus(); }
      if (clients.openWindow) return clients.openWindow('./');
    })
  );
});
