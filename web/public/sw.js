/* KoLelouShop — service worker : application installable (PWA), mode hors ligne et notifications push. */
const VERSION = 'v1';

// En développement (localhost) les fichiers /_next/static ne sont PAS versionnés : les garder en cache
// servirait un vieux code mélangé au nouveau. Le service worker s'y désinstalle donc de lui-même.
const IS_LOCAL = ['localhost', '127.0.0.1', '[::1]'].includes(self.location.hostname) || self.location.hostname.endsWith('.localhost');
const STATIC_CACHE = `static-${VERSION}`;
const PAGES_CACHE = `pages-${VERSION}`;
const OFFLINE_URL = '/offline.html';

self.addEventListener('install', (event) => {
  if (IS_LOCAL) { event.waitUntil(self.skipWaiting()); return; }
  event.waitUntil(
    caches.open(PAGES_CACHE)
      .then((c) => c.add(new Request(OFFLINE_URL, { cache: 'reload' })))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  if (IS_LOCAL) {
    event.waitUntil(
      caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k)))).then(() => self.clients.claim()),
    );
    return;
  }
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => ![STATIC_CACHE, PAGES_CACHE].includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => { if (event.data === 'SKIP_WAITING') self.skipWaiting(); });

// Jamais de cache pour l'API, les paiements ni les données : toujours frais.
const isDynamic = (url) => url.pathname.startsWith('/v1/') || url.pathname.startsWith('/_next/data');

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || IS_LOCAL) return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || isDynamic(url)) return;

  // Pages : réseau d'abord ; page « hors ligne » si l'appareil n'a plus de connexion
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).catch(() => caches.open(PAGES_CACHE).then((c) => c.match(OFFLINE_URL)).then((r) => r || new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }))),
    );
    return;
  }

  // Fichiers de l'application (JS, CSS, polices, icônes) : cache d'abord, ils ne changent jamais (noms hachés)
  if (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/brand/')) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req).catch(() => new Promise((r) => setTimeout(r, 800)).then(() => fetch(req)));
        const type = res.headers.get('content-type') || '';
        // Jamais de page d'erreur HTML en cache à la place d'un fichier JS/CSS
        if (res.ok && !type.includes('text/html')) cache.put(req, res.clone());
        return res;
      }),
    );
  }
});

self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { data = { title: 'KoLelouShop', body: event.data ? event.data.text() : '' }; }
  const title = data.title || 'KoLelouShop';
  event.waitUntil(self.registration.showNotification(title, {
    body: data.body || '',
    icon: '/brand/icon-192.png',
    badge: '/brand/icon-192.png',
    data: { url: data.url || '/' },
    tag: data.tag || undefined,
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) { if ('focus' in c) { await c.focus(); if ('navigate' in c) await c.navigate(url); return; } }
    await self.clients.openWindow(url);
  })());
});
