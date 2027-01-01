/* PiazzaSportiva service worker — struttura offline, dati sempre dalla rete quando possibile */
const CACHE = "piazzasportiva-v2.5.153";
const SHELL = ["./", "./index.html", "./manifest.webmanifest","./assets/app.css?v=2.5.153","./assets/app.js?v=2.5.153","./assets/features.js?v=2.5.153", "./icons/favicon.svg", ];
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET") return;
  /* API risultati aggiornati: solo rete, mai in cache locale, così i
   * punteggi ritardati non vengono mai mostrati come se fossero nuovi.
   * La cache condivisa è lato server (Pages Function, 10 minuti). */
  if (url.origin === self.location.origin && url.pathname.startsWith("/api/")) return;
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
  /* Asset propri (JS/CSS/HTML/manifest): rete prima, così gli aggiornamenti
   * dell'anteprima si vedono subito; cache solo come riserva offline.
   * Prima era stale-while-revalidate e la prima visita dopo un deploy
   * mostrava ancora il codice vecchio. */
  if (url.origin === self.location.origin) {
    event.respondWith(fetch(event.request).then((r) => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(event.request, copy)); }
      return r;
    }).catch(() => caches.match(event.request)));
  }
  /* Dati esterni (OpenFootball, OpenLigaDB, Wikidata): solo rete, nessuna copia locale dei dataset */
});
