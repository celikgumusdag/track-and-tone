/*
 * Template: vite.config.ts fills in the cache name and the file list.
 * Every build gets its own cache. A new version is fetched in the background
 * and used from the next start, never in the middle of a ride.
 */
const CACHE = '__CACHE__';
const FILES = ['__FILES__'];
const PREFIX = 'track-and-tone ';
const PATIENCE_MS = 3000;
/* Scripts are requested with other headers than the ones they were saved with. */
const ANY_HEADERS = { ignoreVary: true };

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      // Past the browser's own cache, or an old file could end up in a new version.
      .then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((name) => name.startsWith(PREFIX) && name !== CACHE)
            .map((name) => caches.delete(name)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  event.respondWith(request.mode === 'navigate' ? openPage(request) : openFile(request));
});

/** The newest page when the network answers in time, otherwise the saved one. */
async function openPage(request) {
  const cache = await caches.open(CACHE);
  try {
    return await fetch(request, { signal: AbortSignal.timeout(PATIENCE_MS) });
  } catch {
    return (await cache.match('./', ANY_HEADERS)) ?? Response.error();
  }
}

async function openFile(request) {
  const cache = await caches.open(CACHE);
  return (await cache.match(request, ANY_HEADERS)) ?? fetch(request);
}
