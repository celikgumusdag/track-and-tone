/*
 * Template: vite.config.ts fills in the cache name and the file list.
 * Nothing is served from the cache while there is a network: every start asks
 * the server, so a new version shows at once. The saved copy is only for playing
 * without a network. A ride that is on never reloads.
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
  event.respondWith(newest(request));
});

/** From the server when it answers in time, otherwise the saved copy. */
async function newest(request) {
  const cache = await caches.open(CACHE);
  // 'no-cache' also gets past the browser's own cache, which GitHub Pages fills for ten minutes.
  const fromServer = () => fetch(request.url, { cache: 'no-cache' });
  const saved = () => cache.match(request.mode === 'navigate' ? './' : request, ANY_HEADERS);
  try {
    return await Promise.race([fromServer(), tooLate()]);
  } catch {
    return (await saved()) ?? fromServer();
  }
}

const tooLate = () =>
  new Promise((_, reject) => setTimeout(() => reject(new Error('No answer')), PATIENCE_MS));
