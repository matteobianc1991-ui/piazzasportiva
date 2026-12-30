# PiazzaSportiva 2.1 — note di release (bozza locale, non pubblicata)

Base: v2.0 online su piazzasportiva.pages.dev (repo
`matteobianc1991-ui/piazzasportiva`, main). Questa bozza è stata sviluppata
solo in locale il 30/12/2026: **nessun push, nessun branch, nessun merge,
nessun deploy**. Tutte le funzionalità esistenti sono state mantenute.

## Audit svolto

- Codice v2.0 riletto (index, app.js, features.js, CSS, service worker,
  manifest, header) e sito pubblico controllato in sola lettura: risponde e
  mostra la v2.0, ma è poco indicizzato (contenuti quasi interamente via
  JavaScript, hash routing).
- Pagine segnaposto trovate: pagelle, media, storia, inclusione
  ("Sezione predisposta"). Discipline multisport senza collegamenti ufficiali:
  15 su 26.
- Problemi trovati: pagina Progetto che dichiarava "2.0 bozza non pubblicata"
  (la 2.0 è online); service worker con cache-first sugli asset propri (rischio
  JS/CSS vecchi dopo un deploy); manifest con sola icona SVG nonostante le PNG
  esistano in locale; `aria-live` su contenitori feed molto grandi (verbosità
  per screen reader); intestazioni di tabella senza `scope`; avviso memoria
  locale ripetuto a ogni salvataggio fallito; preferiti non deduplicati.

## Cosa è cambiato

- **Pagelle dei tifosi** (nuova pagina funzionante, solo locale): voto 0–10 con
  mezzi voti, squadra/evento/nota, medie personali per atleta, elenco,
  eliminazione, svuota tutto, export JSON. Regole anti-insulti e tutela minori
  dichiarate in pagina. Dati normalizzati in caricamento come le altre
  raccolte locali.
- **TV, video e podcast**: directory originale di canali/piattaforme ufficiali
  (Rai Sport, Sky Sport, SportMediaset, Sportitalia, CONI, Dipartimento per lo
  Sport), spiegazione sui diritti TV, ricerche esterne al clic per palinsesto e
  podcast. Nessuno stream incorporato, nessuna programmazione inventata.
- **Storia e record**: collegamenti agli archivi stagionali Serie A già
  consultabili (OpenFootball CC0), ricerca entità Wikidata (CC0) al clic,
  metodo editoriale su record/derby/regolamenti/memoria locale. Nessun albo
  d'oro copiato o inventato.
- **Sport inclusivo**: collegamenti ufficiali (Comitato Italiano Paralimpico,
  IPC, CONI, FIGC), preferenze di accessibilità direttamente in pagina,
  checklist inclusiva originale per società e organizzatori, note locali.
- **Multisport completato**: collegamenti ufficiali aggiunti per hockey
  (FISG/FIH), baseball (FIBS), football americano (FIDAF), pallamano (FIGH),
  pallanuoto (FIN/World Aquatics), cricket (FCrI), tennis tavolo (FITeT),
  badminton (FIBa), golf (FIG), boxe (FPI), MMA (FEDERKOMBAT), snooker (FIBiS),
  freccette (FIGF), altri sport (CONI/Dipartimento). Domini verificati il
  30/12/2026 (vedi `docs/FONTI.md`). Resta "in verifica" solo eSport:
  riconoscimento istituzionale in evoluzione, nessun link presunto.
- **Home e ricerca**: tile per le quattro nuove pagine; parole chiave di
  ricerca globale per pagelle/voti, TV/video/podcast, storia/record,
  inclusione/paralimpici/accessibilità.
- **Quiz**: da 8 a 12 domande (pallanuoto, baseball, golf, hockey su ghiaccio).
- **Correzioni**: versione coerente 2.1 (badge, pagina Progetto, README);
  avviso memoria locale una sola volta; preferiti deduplicati; pagelle
  normalizzate.
- **Accessibilità**: rimossi `aria-live` dai grandi contenitori feed (restano
  sugli output piccoli e sugli stati di caricamento `role="status"`);
  `scope="col"` su tutte le intestazioni di tabella generate; etichetta ARIA
  sulla colonna laterale destra.
- **SEO/performance**: preconnect alle quattro origini dati approvate; script
  con `defer`; og:image PNG 512 con testo alternativo; Twitter card
  `summary_large_image`; noscript più ricco con elenco sezioni; sitemap con
  `lastmod` 2026-12-30.
- **PWA**: manifest con icone PNG 192/512/maskable oltre alla SVG;
  apple-touch-icon PNG; service worker cache `piazzasportiva-v2.1` e strategia
  stale-while-revalidate per gli asset propri (niente più JS/CSS vecchi dopo
  un deploy).

## Test effettuati

- `node tests/validate.mjs`: tutti i controlli superati (inclusi nuovi:
  icone PNG nel manifest, versione 2.1 coerente, cache SW v2.1, preconnect,
  nessuna pagina segnaposto).
- `node tests/unit.mjs`: tutti superati (inclusi render delle quattro nuove
  pagine, medie pagelle, multisport: 25 discipline collegate, solo eSport in
  verifica, quiz ≥ 12).
- Smoke test server locale: index, app.js e manifest rispondono 200.
- Da fare prima del deploy: anteprima Cloudflare da smartphone e desktop,
  navigazione tastiera, installazione PWA, controllo visivo nuove pagine.

## Cosa resta da fare / limiti noti

- **Icone PNG e workflow GitHub Actions**: esistono in locale
  (`icons/*.png`, `.github/workflows/`) ma il connettore GitHub non li ha
  potuti caricare per la v2.0 (binari/permessi). Attenzione: manifest e
  index 2.1 **referenziano le PNG** (icone PWA, apple-touch-icon, og:image).
  Se si carica solo il testo senza le PNG, il sito funziona (icona SVG di
  riserva) ma icona installazione/anteprima social restano senza immagine:
  caricare le PNG a mano da GitHub web o con drag-and-drop dello zip.
- **eSport**: nessun collegamento ufficiale finché federazione/riconoscimento
  non sono verificati.
- Hash routing: una sola URL indicizzabile; SEO completa richiede pagine
  statiche generate (roadmap fase 2).
- Nessuna nuova fonte dati integrata: football-data.org, widget Sofascore e
  BALLDONTLIE restano condizionate (chiave lato server e/o chiarimenti
  scritti), vedi `docs/FONTI.md`.
- Community pubblica, account, database, live reale: non attivi, come in v2.0.
  Pagelle/bacheche/note sono solo locali.

## Passo successivo (serve autorizzazione di Matteo)

1. Autorizzare la creazione del branch `release/2.1` e l'upload dei file
   (testo via connettore; PNG e workflow a mano o via zip).
2. Verificare l'anteprima Cloudflare del branch.
3. Solo dopo approvazione esplicita: merge su `main` → pubblicazione.
   Rollback: deployment precedente da Cloudflare Pages o revert GitHub.
