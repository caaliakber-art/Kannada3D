// Offline support: always try the network first so updates arrive, fall back to the saved copy.
const CACHE = "study-club-v19";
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
// Teacher's inbox alerts on Uppa's phone: the AI helper sends {title, body, url}; a tap opens the inbox.
self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.title || "📬 New message", { body: d.body || "", icon: "icons/whisper-192.png", badge: "icons/whisper-192.png", tag: "inbox", renotify: true, data: { url: d.url || "whisper.html#inbox" } }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || "whisper.html#inbox", self.registration.scope).href;
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(ws => {
    const w = ws.find(x => x.url.split("#")[0] === url.split("#")[0]);
    return w ? w.focus().then(c => c.navigate ? c.navigate(url) : c) : clients.openWindow(url);
  }));
});
