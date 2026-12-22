// Keeps the whole app on the phone so it opens without internet.
const CACHE = "rodeo-scorecard-d39ad6215cf2";
const FILES = ["index.html", "cards.js", "app.js", "styles.css", "manifest.webmanifest", "icon-192.png", "icon-512.png"];
self.addEventListener("install", function (event) {
  event.waitUntil(caches.open(CACHE).then(function (cache) {
    return cache.addAll(FILES.map(function (file) { return new Request(file, { cache: "reload" }); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (event) {
  event.waitUntil(caches.keys().then(function (names) {
    return Promise.all(names.filter(function (name) { return name.startsWith("rodeo-scorecard-") && name !== CACHE; }).map(function (name) { return caches.delete(name); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (event) {
  if (event.request.method !== "GET" || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(caches.open(CACHE).then(function (cache) {
    // Every page address in this folder opens the app itself.
    const wanted = event.request.mode === "navigate" ? "index.html" : event.request;
    return cache.match(wanted, { ignoreSearch: true }).then(function (saved) {
      return saved || fetch(event.request);
    });
  }));
});
