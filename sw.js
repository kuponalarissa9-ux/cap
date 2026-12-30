/* CAP — service worker : application disponible hors ligne.
   Coquille de l'application en cache d'abord ; data/vols.json en
   réseau d'abord (les statuts de vol doivent rester frais), avec
   repli sur la dernière copie récupérée. Les documents du coffre
   vivent dans IndexedDB, indépendamment de ce cache. */
const CACHE = "cap-v3-20261230";
const SHELL = [
  "./", "index.html", "css/style.css",
  "js/data.js", "js/parse.js", "js/app.js",
  "manifest.webmanifest", "assets/icon.svg"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (url.pathname.endsWith("data/vols.json")) {
    e.respondWith(
      fetch(e.request)
        .then(r => {
          const copy = r.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
          return r;
        })
        .catch(() => caches.match(e.request))
    );
    return;
  }
  if (url.origin === location.origin) {
    e.respondWith(
      caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request))
    );
  }
});
