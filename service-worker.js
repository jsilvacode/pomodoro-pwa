const CACHE_NAME = 'flowmodoro-v66';
const AUDIO_CACHE_NAME = 'flowmodoro-audio-v1';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './activity-overlay.css',
  './app.js',
  './weekly.js',
  './experience.css',
  './scene-controller.js',
  './assets/ambientes/horizonte.webp',
  './assets/ambientes/horizonte-mini.webp',
  './assets/ambientes/refugio.webp',
  './assets/ambientes/refugio-mini.webp',
  './assets/ambientes/aura.webp',
  './assets/ambientes/aura-mini.webp',
  './manifest.json',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './favicon.ico'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(key => key.startsWith('flowmodoro-') && key !== CACHE_NAME && key !== AUDIO_CACHE_NAME).map(key => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // CC0 ambient recordings are streamed from Freesound's CDN and cached
  // after first playback when the response is cacheable. This keeps the
  // repository light while allowing repeat sessions to avoid re-downloading.
  if (url.hostname === 'cdn.freesound.org' && event.request.destination === 'audio') {
    // Media elements commonly request byte ranges. CacheStorage cannot reliably
    // store 206 responses, so range requests go straight to the network.
    if (event.request.headers.has('range')) {
      event.respondWith(fetch(event.request));
      return;
    }

    event.respondWith(
      caches.open(AUDIO_CACHE_NAME).then(async cache => {
        const cached = await cache.match(event.request);
        if (cached) return cached;
        try {
          const response = await fetch(event.request);
          if (response && (response.status === 200 || response.type === 'opaque')) {
            try {
              await cache.put(event.request, response.clone());
            } catch (cacheError) {
              // Playback must still succeed even if the browser refuses to cache media.
            }
          }
          return response;
        } catch (error) {
          return cached || Response.error();
        }
      })
    );
    return;
  }

  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      caches.match(event.request).then(cached => {
        if (cached) return cached;
        return fetch(event.request).then(response => {
          if (response && response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
          }
          return response;
        });
      })
    );
    return;
  }

  if (event.request.mode === 'navigate') {
    const root = new URL('./', self.location.href);
    if (url.origin !== root.origin) return;
    const route = url.pathname.slice(root.pathname.length);
    if (!/^(?:(?:es|en|pt)\/(?:(?:plan|flowmodoro)\/)?|es\/info\/)?(?:index\.html)?$/.test(route)) return;
    const key = new URL('index.html', url).href;
    event.respondWith(
      fetch(event.request)
        .then(async response => {
          if (response.ok && !response.redirected && response.headers.get('content-type')?.includes('text/html')) {
            try {
              const cache = await caches.open(CACHE_NAME);
              await cache.put(key, response.clone());
            } catch (error) {
              console.warn('Navigation cache unavailable', error);
            }
          }
          return response;
        })
        .catch(async () => (await caches.match(key)) || Response.error())
    );
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then(response => {
        if (response && response.ok && url.origin === self.location.origin) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
