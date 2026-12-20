const CACHE = "khub-offline-v5";

const STATIC = ["/offline.html", "/favicon.ico?v=khub-1", "/icons/icon-192.png", "/icons/icon-512.png"];

self.addEventListener("install", (event) => {

  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(STATIC)));

});

self.addEventListener("activate", (event) => {

  event.waitUntil(Promise.all([

    caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith("khub-offline-") && key !== CACHE).map((key) => caches.delete(key)))),

    self.clients.claim(),

  ]));

});

self.addEventListener("fetch", (event) => {

  const url = new URL(event.request.url);

  // Never intercept APIs, authentication, POSTs, uploads or private business data.

  if (event.request.method !== "GET" || url.origin !== self.location.origin || (url.pathname === "/api" || url.pathname.startsWith("/api/"))) return;

  if (event.request.mode === "navigate") {

    event.respondWith(fetch(event.request).catch(() => caches.match("/offline.html")));

  } else if (STATIC.includes(url.pathname) || STATIC.includes(url.pathname + url.search)) {

    event.respondWith(caches.match(event.request).then((cached) => cached || fetch(event.request)));

  }

});


self.addEventListener("message", (event) => {
  if (event.data === "KHUB_APPLY_UPDATE") event.waitUntil(self.skipWaiting());
});
