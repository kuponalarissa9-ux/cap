/* CAP — service worker : application disponible hors ligne.
   Stratégie RÉSEAU D'ABORD pour toute l'origine (coquille, données,
   vendor) : dès que le réseau répond, c'est sa réponse qui est servie
   et qui met le cache à jour ; le cache ne sert qu'en repli hors
   ligne. Cela empêche qu'une visite pendant un déploiement en
   plusieurs temps fige d'anciens scripts sous le nom de cache final
   (vécu le 30 déc. 2026 avec le cache-first de cap-v3 : la coquille
   restait bloquée sur l'ancienne version). Les documents du coffre
   vivent dans IndexedDB, indépendamment de ce cache. */
const CACHE = "cap-v4-20261230";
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
  if (url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request, { cache: "no-cache" })
      .then(r => {
        if (r && r.ok) {
          const copy = r.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return r;
      })
      .catch(async () => {
        const hit = await caches.match(e.request, { ignoreSearch: true });
        if (hit) return hit;
        if (e.request.mode === "navigate") {
          const home = await caches.match("index.html");
          if (home) return home;
        }
        return Response.error();
      })
  );
});
