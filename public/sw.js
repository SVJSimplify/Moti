const CACHE_NAME = "velocity-accountability-v1";
const ASSETS_TO_CACHE = [
  "/",
  "/index.html",
  "/manifest.json"
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      // Ignore errors for some uncached or dev-server specific files
      return cache.addAll(ASSETS_TO_CACHE).catch(() => {});
    })
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  // Only handle GET requests
  if (event.request.method !== "GET") {
    return;
  }

  // Only intercept local requests
  if (event.request.url.startsWith(self.location.origin)) {
    const url = new URL(event.request.url);
    // Avoid caching dev-server or dynamic API endpoints
    if (url.pathname.startsWith("/api") || url.pathname.includes("@vite") || url.pathname.includes("node_modules")) {
      return;
    }
    
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200 && networkResponse.type === "basic") {
            const cacheCopy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, cacheCopy).catch((err) => {
                console.debug("[Service Worker] Cache put ignored/failed:", err);
              });
            });
          }
          return networkResponse;
        }).catch(() => {
          return caches.match("/index.html") || caches.match("/");
        });
      })
    );
  }
});
