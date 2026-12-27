/* PiazzaSportiva service worker — struttura offline, dati sempre dalla rete quando possibile */
const CACHE = "piazzasportiva-v2.1.0.0";
const SHELL = ["./", "./index.html", "./manifest.webmanifest","./assets/app.css","./assets/app.js","./assets/features.js", "./icons/favicon.svg", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/apple-touch-icon.png"];
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET") return;
  /* Archivio locale: rete prima, cache come riserva offline */
  if (url.origin === self.location.origin && url.pathname.endsWith("risultati-locali.json")) {
    event.respondWith(fetch(event.request).then((r) => {
      const copy = r.clone();
      caches.open(CACHE).then((c) => c.put(event.request, copy));
      return r;
    }).catch(() => caches.match(event.request)));
    return;
  }
  /* Pagine: rete prima (aggiornamenti immediati), struttura in cache offline */
  if (event.request.mode === "navigate") {
    event.respondWith(fetch(event.request).catch(() => caches.match("./index.html")));
    return;
  }
  /* Asset propri: cache prima */
  if (url.origin === self.location.origin) {
    event.respondWith(caches.match(event.request).then((hit) => hit || fetch(event.request).then((r) => {
      const copy = r.clone();
      caches.open(CACHE).then((c) => c.put(event.request, copy));
      return r;
    })));
  }
  /* Dati esterni (OpenFootball, OpenLigaDB, Wikidata): solo rete, nessuna copia locale dei dataset */
});
