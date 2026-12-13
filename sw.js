// Offline support: always try the network first so updates arrive, fall back to the saved copy.
const CACHE = "study-club-v2";
self.addEventListener("install", e => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || (u.origin !== location.origin && !/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))) return;
  // App files (not saved audio) skip the browser's 10 minute cache so a new version shows on the next open.
  const fresh = u.origin === location.origin && !/\/audio\//.test(u.pathname) ? fetch(e.request, { cache: "no-cache" }) : fetch(e.request);
  e.respondWith(fresh.then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match("./index.html"))));
});
