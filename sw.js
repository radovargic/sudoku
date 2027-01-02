// Service worker: hra funguje offline po prvom otvorení.
// Každá verzia má vlastnú nemennú cache. Nová sa stiahne celá na pozadí a použije sa pri ďalšom spustení.
// Predošlá cache zostáva: stránka otvorená počas aktualizácie si z nej dočíta svoje pôvodné súbory.
// Pri vydaní zvýš VERSION spolu s ?v= v index.html a APP_VERSION v app.js.
const VERSION = 'sdk-v38';
const ASSETS = [
  './',
  'index.html',
  'style.css?v=38',
  'solver.js?v=38',
  'online.js?v=38',
  'app.js?v=38',
  'manifest.webmanifest',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
  'icons/favicon-32.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    await cache.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' })));   // nie zo starej HTTP cache
    // GitHub Pages môže chvíľu podávať starú stránku; vtedy sa inštalácia zopakuje neskôr
    const tag = VERSION.replace('sdk-v', 'app.js?v=');
    for (const u of ['./', 'index.html']) {
      if (!(await (await cache.match(u)).text()).includes(tag)) { await caches.delete(VERSION); throw new Error('stará stránka'); }
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const num = (k) => +k.slice(5);
    const old = (await caches.keys()).filter((k) => /^sdk-v\d+$/.test(k) && k !== VERSION).sort((a, b) => num(b) - num(a));
    await Promise.all(old.slice(1).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith((async () => {
    const page = req.mode === 'navigate', cache = await caches.open(VERSION);
    return (await cache.match(req, { ignoreSearch: page })) || (!page && await caches.match(req))
      || fetch(req).catch(async () => (page && await cache.match('index.html')) || Response.error());
  })());
});
