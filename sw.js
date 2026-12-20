// Bump CACHE together with APP_VERSION in js/app.js on every release.
const CACHE = "wealth-os-v1-23-4-1";
// Every file listed here must exist: if one is missing, the service worker fails to install
// and the app loses offline support (this happened from v1.7.3 to v1.9.0).
const ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./manifest.webmanifest",
  "./js/app.js",
  "./js/db.js",
  "./js/calc.js",
  "./js/defaults.js",
  "./js/ui.js",
  "./js/projects.js",
  "./js/pacing.js",
  "./js/activity.js",
  "./js/special-budgets.js",
  "./js/migrations.js",
  "./js/period-safety.js",
  "./js/settlement-storage.js",
  "./js/wealth-view-model.js",
  "./js/month-close.js",
  "./js/monthly-review.js",
  "./js/reconciliation.js",
  "./icons/icon-32.png",
  "./icons/icon-180.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
];

self.addEventListener("install", (event) => {
  // cache: "reload" skips the browser's HTTP cache so a release never mixes old and new files.
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(ASSETS.map((url) => new Request(url, { cache: "reload" }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith("wealth-os-") && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

// Network first, so you always get the latest version when online; the cached copy is used offline.
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(req)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
        }
        return response;
      })
      .catch(() =>
        caches
          .match(req, { ignoreSearch: true })
          .then((hit) => hit || (req.mode === "navigate" ? caches.match("./index.html") : undefined))
          .then((hit) => hit || Response.error()),
      ),
  );
});
