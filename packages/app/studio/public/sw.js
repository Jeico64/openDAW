const CACHE_NAME = "opendaw-static-v1"
const ISOLATION_HEADERS = {
    "Cross-Origin-Opener-Policy": "same-origin",
    "Cross-Origin-Embedder-Policy": "credentialless",
    "Cross-Origin-Resource-Policy": "same-origin"
}
const CACHEABLE = /(?:\/|\.html|\.css|\.js|\.mjs|\.json|\.svg|\.png|\.webp|\.jpg|\.jpeg|\.ico|\.woff2?|\.ttf|\.wasm|\.webmanifest)$/i

self.addEventListener("install", event => {
    event.waitUntil(caches.open(CACHE_NAME)
        .then(cache => cache.addAll(["/", "/index.html", "/manifest.webmanifest", "/favicon.svg"]))
        .then(() => self.skipWaiting()))
})

self.addEventListener("activate", event => {
    event.waitUntil(caches.keys().then(keys => Promise.all(keys
        .filter(key => key.startsWith("opendaw-static-") && key !== CACHE_NAME)
        .map(key => caches.delete(key)))).then(() => self.clients.claim()))
})

self.addEventListener("fetch", event => {
    const request = event.request
    const url = new URL(request.url)
    if (request.method !== "GET" || url.origin !== self.location.origin
        || url.pathname.endsWith("/build-info.json") || !CACHEABLE.test(url.pathname)) {return}
    event.respondWith((async () => {
        const cached = await caches.match(request)
        if (cached !== undefined) {return withIsolationHeaders(cached)}
        const response = await fetch(request)
        if (response.ok && response.type !== "opaque") {
            const cache = await caches.open(CACHE_NAME)
            await cache.put(request, response.clone())
        }
        return withIsolationHeaders(response)
    })())
})

const withIsolationHeaders = response => {
    if (response.status <= 0 || response.type === "opaque") {return response}
    const headers = new Headers(response.headers)
    for (const [name, value] of Object.entries(ISOLATION_HEADERS)) {headers.set(name, value)}
    return new Response(response.body, {status: response.status, statusText: response.statusText, headers})
}
