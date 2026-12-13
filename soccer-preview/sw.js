/* Soccer Practice Planner service worker: lets the app open with no internet.
   Strategy: answer from the cache right away, then check the network in the
   background. If soccer.html changed, store the new copy and tell the page,
   which shows a "new version is ready" banner. */
const CACHE = 'soccer-planner-preview-v1';
const FILES = ['./', 'index.html', 'soccer.html', 'manifest.webmanifest', 'icon-rounded-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

let pendingUpdate = false;
self.addEventListener('message', e => {
  if (e.data === 'hello' && pendingUpdate && e.source) e.source.postMessage({ type: 'update-ready' });
});

const isApp = url => url.origin === location.origin && url.pathname.startsWith(new URL('./', location).pathname);

async function refresh(req, cached) {
  try {
    const res = await fetch(req, { cache: 'no-cache' });
    if (!res.ok || res.type !== 'basic') return res;
    const cache = await caches.open(CACHE);
    if (cached && /\.html$|\/$/.test(new URL(req.url).pathname)) {
      const [a, b] = await Promise.all([cached.text(), res.clone().text()]);
      if (a !== b) {
        await cache.put(req, res.clone());
        pendingUpdate = true;
        const clients = await self.clients.matchAll({ type: 'window' });
        clients.forEach(c => c.postMessage({ type: 'update-ready' }));
        return res;
      }
    }
    await cache.put(req, res.clone());
    return res;
  } catch (err) {
    return null;
  }
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (!isApp(url)) return;
  // The page's address can carry a shared drill after #; the cache key ignores it.
  const key = new Request(url.origin + url.pathname, { credentials: 'same-origin' });
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(key, { ignoreSearch: true });
    if (req.mode === 'navigate') pendingUpdate = false;
    const net = refresh(key, cached && cached.clone());
    if (cached) { e.waitUntil(net); return cached; }
    const res = await net;
    return res || new Response('Offline, and this page is not saved yet.', { status: 503, headers: { 'content-type': 'text/plain' } });
  })());
});
