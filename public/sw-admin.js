// TouchAwards Desk Admin PWA Service Worker (isolated strictly to /admin scope)
const ADMIN_CACHE = "touchawards-desk-v2";
const ADMIN_ASSETS = [
  "/manifest-admin.webmanifest",
  "/icons/desk-icon-192.png",
  "/icons/desk-icon-512.png",
  "/icons/desk-apple-touch-icon.png",
  "/icons/desk-favicon-32.png",
  "/icons/desk-favicon-48.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(ADMIN_CACHE).then((cache) => cache.addAll(ADMIN_ASSETS).catch(() => {})),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("touchawards-desk-") && key !== ADMIN_CACHE)
            .map((key) => caches.delete(key)),
        ),
      ),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET" || !event.request.url.startsWith("http")) {
    return;
  }
  event.respondWith(
    fetch(event.request).catch(async () => {
      const cached = await caches.match(event.request);
      if (cached) return cached;
      return new Response("Offline — reconnect to load live TouchAwards Desk data.", {
        status: 503,
        statusText: "Offline",
      });
    }),
  );
});
