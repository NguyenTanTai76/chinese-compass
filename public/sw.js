const CACHE_NAME = 'chinese-compass-v3';
const STATIC_ASSETS = [
  '/offline.html',
  '/manifest.webmanifest',
  '/icon.svg',
];

const P6_DATA_CACHE = 'chinese-compass-p6-data-v1';
const P6_SHELL_CACHE = 'chinese-compass-p6-shell-v1';
const STUDY_AUDIO_CACHE = 'chinese-compass-study-audio-v1';
const P6_ROUTES = new Set(['/dictionary', '/vocab', '/writing']);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(
        names
          .filter((name) => name.startsWith('chinese-compass-') &&
            ![CACHE_NAME, P6_DATA_CACHE, P6_SHELL_CACHE, STUDY_AUDIO_CACHE].includes(name))
          .map((name) => caches.delete(name))
      )
    )
  );
  self.clients.claim();
});

async function cacheFirst(cacheName, request) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok && !response.redirected) await cache.put(request, response.clone()).catch(() => {});
  return response;
}

async function p6Navigation(request, pathname) {
  const cache = await caches.open(P6_SHELL_CACHE);
  try {
    const response = await fetch(request);
    if (response.ok && !response.redirected) await cache.put(pathname, response.clone()).catch(() => {});
    return response;
  } catch {
    return await cache.match(pathname) || new Response('Offline', { status: 503 });
  }
}

async function studyAudio(request) {
  const response = await cacheFirst(STUDY_AUDIO_CACHE, request.url);
  const range = request.headers.get('Range');
  if (!response.ok || !range) return response;
  const bytes = await response.arrayBuffer();
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  const start = match?.[1] ? Number(match[1]) : Math.max(0, bytes.byteLength - Number(match?.[2]));
  const end = match?.[1] && match[2] ? Math.min(Number(match[2]), bytes.byteLength - 1) : bytes.byteLength - 1;
  if (!match || (!match[1] && !match[2]) || start >= bytes.byteLength || start > end) {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${bytes.byteLength}` } });
  }
  return new Response(bytes.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Range': `bytes ${start}-${end}/${bytes.byteLength}`,
      'Content-Length': String(end - start + 1),
      'Content-Type': response.headers.get('Content-Type') || 'audio/mpeg',
      'Accept-Ranges': 'bytes',
    },
  });
}

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin ||
      url.pathname.startsWith('/api/') || event.request.headers.has('RSC')) return;
  if (url.pathname.startsWith('/p6/')) {
    event.respondWith(cacheFirst(P6_DATA_CACHE, event.request));
    return;
  }
  if (url.pathname.startsWith('/p8/') && url.pathname.endsWith('.mp3')) {
    event.respondWith(studyAudio(event.request));
    return;
  }
  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(cacheFirst(P6_SHELL_CACHE, event.request));
    return;
  }
  if (event.request.mode === 'navigate' && P6_ROUTES.has(url.pathname)) {
    event.respondWith(p6Navigation(event.request, url.pathname));
    return;
  }
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(async () =>
      await caches.match('/offline.html') || new Response('Offline', { status: 503 })
    ));
    return;
  }
  if (event.request.method === 'GET' && !url.pathname.startsWith('/_next/')) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        const cached = await cache.match(event.request);
        if (cached) return cached;
        try {
          const response = await fetch(event.request);
          if (response.ok && !response.redirected) await cache.put(event.request, response.clone()).catch(() => {});
          return response;
        } catch {
          if (event.request.mode === 'navigate') {
            return await cache.match('/offline.html') || new Response('Offline', { status: 503 });
          }
          return new Response('Offline', { status: 503 });
        }
      })()
    );
  }
});

self.addEventListener('message', (event) => {
  if (event.data === 'skipWaiting') {
    self.skipWaiting();
  }
});

self.addEventListener('push', (event) => {
  let payload;
  try { payload = event.data?.json(); } catch { return; }
  if (payload?.kind !== 'study-reminder') return;
  event.waitUntil(self.registration.showNotification('Chinese Compass', {
    body: 'Đến giờ luyện tiếng Trung. Mở lịch học hôm nay để bắt đầu.',
    icon: '/icon-192.png',
    tag: 'cc-study-reminder',
  }));
});

self.addEventListener('notificationclick', (event) => {
  if (event.notification.tag !== 'cc-study-reminder') return;
  event.notification.close();
  const target = new URL('/today', self.location.origin).href;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const existing = windows.find(client => client.url === target);
    return existing ? existing.focus() : self.clients.openWindow(target);
  })());
});
