// ===== Service worker: makes FitPulse work offline =====
// Saves the app's files on the phone the first time it opens,
// then serves them from that saved copy when there is no internet.
const CACHE = "fitpulse-v1";
const ASSETS = ["./", "./index.html", "./style.css", "./script.js", "./pwa.js", "./manifest.json", "./icons/icon-192.png", "./icons/icon-512.png"];

// 1. Install: download and save the app files
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)));
  self.skipWaiting();
});

// 2. Activate: delete old saved versions when the app is updated
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

// 3. Fetch: try the internet first (to get updates), fall back to the saved copy when offline
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        return response;
      })
      .catch(() => caches.match(event.request, { ignoreSearch: true }))
  );
});
