// Summit service worker — makes the app open instantly and work offline once it has been loaded.
// Network-first: you always get the newest version when online; the cache is only the safety net.
// 1797651423 is replaced when the app is packaged/started, so every new version starts a fresh cache.
const CACHE = "summit-v1797651423";
const SHELL = ["./", "manifest.json", "icons/icon-192.png", "icons/icon-180.png", "vendor/chart.umd.js", "vendor/confetti.browser.js"];

self.addEventListener("install", e => {
  // add each file on its own, so one missing file can't break the whole install
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {})))));
  self.skipWaiting();
});
self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if(req.method !== "GET") return;
  const url = new URL(req.url);
  if(url.origin !== self.location.origin) return;     // never touch third-party requests
  if(url.pathname.indexOf("/api/") !== -1) return;     // live sync data is never cached
  e.respondWith(
    fetch(req, { cache: "no-cache" }).then(res => {   // always ask the host whether the file changed (cheap 304 when it did not)
      if(res && res.ok){ const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || caches.match("./")))
  );
});
