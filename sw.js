// Flyer & Fork DMV service worker.
// Network first: a visitor online always gets the newest page. The copy saved
// here is only used when the network fails, so the last list still opens offline.
const CACHE = "flyerandfork-dmv-v1";

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  // Only this site's own pages and files. Photos, fonts, map tiles and the
  // forecast go straight to the network as before.
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  // Saved photos (photos/) are left to the browser's own cache, so this one doesn't fill up with hundreds of them.
  if (new URL(req.url).pathname.includes("/photos/")) return;
  e.respondWith(
    fetch(req)
      .then(res => {
        if (res.ok && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: req.mode === "navigate" })
          .then(hit => hit || (req.mode === "navigate" ? caches.match("./") : undefined))
          .then(hit => hit || Response.error())
      )
  );
});
