const CACHE_NAME = "j64-daw-static-v1";
const ISOLATION_HEADERS = {
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Embedder-Policy": "credentialless",
  "Cross-Origin-Resource-Policy": "cross-origin",
};
const NETWORK_FIRST_PATHS = new Set([
  "/",
  "/index.html",
  "/build-info.json",
  "/manifest.webmanifest",
]);

function withIsolationHeaders(response) {
  if (!response || response.status === 0 || response.type === "opaque" || response.type === "opaqueredirect") {
    return response;
  }
  if (response.status === 204 || response.status === 205 || response.status === 304) {
    return response;
  }
  const headers = new Headers(response.headers);
  for (const [k, v] of Object.entries(ISOLATION_HEADERS)) {
    headers.set(k, v);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function safeCachePut(event, request, response) {
  if (!response || !response.ok || response.status !== 200 || response.type === "opaque") {
    return;
  }
  const copy = response.clone();
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.put(request, copy))
      .catch(() => {})
  );
}

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(["/", "/index.html", "/manifest.webmanifest"]))
      .catch(() => {})
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === "/sw.js") return;

  const isNetworkFirst =
    request.mode === "navigate" || NETWORK_FIRST_PATHS.has(url.pathname);

  if (isNetworkFirst) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          safeCachePut(event, request, res);
          return withIsolationHeaders(res);
        })
        .catch(() =>
          caches.match(request)
            .then((cached) => cached || caches.match("/index.html"))
            .then((fallback) =>
              fallback ? withIsolationHeaders(fallback) : new Response("Sin conexión", { status: 503 })
            )
        )
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return withIsolationHeaders(cached);
      return fetch(request).then((res) => {
        safeCachePut(event, request, res);
        return withIsolationHeaders(res);
      });
    })
  );
});
