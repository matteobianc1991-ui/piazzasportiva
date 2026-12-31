# PiazzaSportiva 2.1 — note di release (bozza locale, non pubblicata)

Base: v2.0 online su piazzasportiva.pages.dev (repo
`matteobianc1991-ui/piazzasportiva`, main). Bozza sviluppata in locale il
30/12/2026 e caricata sul branch `release/2.1` (PR #2 bozza, anteprima
Cloudflare verificata); integrazione football-data.org aggiunta in locale
il 30/12/2026, **in attesa di caricamento sul branch con approvazione**.
Nessun merge su `main` senza approvazione esplicita. Tutte le funzionalità
esistenti sono state mantenute.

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
- **Risultati aggiornati (football-data.org gratuito)**: nuova sezione con
  partite recenti/prossime, classifica e marcatori di 12 competizioni
  (Serie A, Premier League, La Liga, Bundesliga, Ligue 1, Champions League,
  Championship, Eredivisie, Primeira Liga, Brasileirão, Mondiale, Europeo).
  Punteggi **ritardati, mai presentati come live**; attribuzione obbligatoria
  in pagina; nessun logo di club. La chiave API vive solo lato server nella
  Pages Function `functions/api/football.js` (secret `FOOTBALL_DATA_TOKEN`,
  allowlist rigida competizioni/risorse, cache condivisa 10 minuti per il
  limite di 10 chiamate/minuto, errori 429/upstream gestiti onestamente).
  Senza chiave la sezione mostra "Attivazione in attesa" senza rompersi.
  Attivazione: vedi README, sezione "Risultati aggiornati".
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

- `node tests/validate.mjs`: 58/58 controlli superati (inclusi: icone PNG
  nel manifest, versione 2.1 coerente, cache SW v2.1, preconnect, nessuna
  pagina segnaposto, allowlist football-data, nessun token nel codice
  pubblico, attribuzione ed etichetta "ritardati", SW che non cacha `/api/`).
- `node tests/unit.mjs`: 44/44 superati (inclusi render delle nuove pagine,
  medie pagelle, multisport, quiz ≥ 12, render sezione Risultati aggiornati
  e test con mock della Pages Function: token assente 503, allowlist 400,
  metodo 405, successo normalizzato senza loghi, 429 con Retry-After,
  errore upstream 502 senza leak del token, cache condivisa).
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
- football-data.org è integrata con le condizioni in `docs/FONTI.md`
  (ritardato, 12 competizioni, niente Serie B/C italiana nel free, uso
  commerciale da confermare per iscritto prima di monetizzare). Widget
  Sofascore e BALLDONTLIE restano condizionate.
- Community pubblica, account, database, live reale: non attivi, come in v2.0.
  Pagelle/bacheche/note sono solo locali.

## Passo successivo

1. Caricare sul branch `release/2.1` i file dell'integrazione
   football-data.org (solo testo, con approvazione) e verificare
   l'anteprima Cloudflare, inclusa la sezione Risultati aggiornati in
   stato "Attivazione in attesa".
2. Matteo attiva la chiave gratuita football-data.org come secret
   `FOOTBALL_DATA_TOKEN` su Cloudflare Pages (Production e Preview) e
   fa redeploy: vedi README. Il token non va mai condiviso in chat.
3. Solo dopo approvazione esplicita: merge su `main` → pubblicazione.
   Rollback: deployment precedente da Cloudflare Pages o revert GitHub.

## Aggiornamento 31/12/2026 — sviluppo autonomo su richiesta di Matteo

- **eSport completato**: collegamenti ufficiali verificati il 31/12/2026 —
  FIES (Federazione Italiana E-Sports, riconosciuta dal CONI come
  Associazione Benemerita nel luglio 2024; scheda sul sito CONI),
  Global Esports Federation e IESF. Ora tutte le 26 discipline multisport
  hanno fonti ufficiali; nessuna disciplina resta "in verifica".
- **Etichetta BETA 2.1 visibile anche su mobile** (prima solo desktop).
- **Le mie giocate potenziata**: grafico SVG originale dell'utile
  cumulativo giocata dopo giocata, filtro Tutte/Vinte/Perse, pulsante
  Condividi (Web Share API con fallback copia link). Restano: 18+,
  nessuna garanzia, nessun link a bookmaker, voce "storico precedente"
  rimossa.
- **Quiz ampliato a 20 domande** originali (Formula 1, maratona, maglia
  rosa, tennis tavolo, rugby, anelli olimpici, basket NBA, meta).
- **Accessibilità/SEO**: rispetto di `prefers-reduced-motion`, foglio di
  stampa pulito, meta author/format-detection, noscript aggiornato con
  la pagina giocate, sitemap aggiornata.
- Test aggiornati: multisport completo (eSport incluso), quiz ≥ 20,
  grafico/filtro/condivisione giocate. Validate e unit tutti superati.

Restano bloccati: token football-data.org (errore 400 in anteprima,
reinserimento pulito da verificare), icone PNG e workflow GitHub Actions
(non caricabili dal connettore), merge su `main` in attesa di
approvazione esplicita di Matteo.

## Round 2 autonomo (31/12/2026, autorizzazione di Matteo)

- **Le mie giocate multi-mese**: selettore Dicembre 2026 / Gennaio 2027
  (predisposto, nessuna giocata inventata), statistiche, grafico, filtro,
  copia e condivisione per mese selezionato.
- **Ricerca globale estesa** (giocate/ROI, bacheche, formazione/capitano) e
  **scorciatoie da tastiera**: `/` cerca, Alt+H home, Alt+G giocate,
  Alt+Q quiz (disattivate durante la digitazione).
- **Bacheche locali**: filtro testuale, data di scadenza con badge SCADUTA
  e opzione "nascondi scadute", export e import JSON delle schede.
- **Fantacalcio**: formazione salvabile con modulo, titolari (max 11),
  capitano, conteggi per reparto ed export JSON.
- Test: validate 59/59, unit 50/50. Nessun merge su main in questo round.

## Round 3 autonomo (31/12/2026, solo anteprima)

- **Pagelle**: classifica personale per media con grafico a barre dei primi
  10 atleti e filtro per squadra.
- **Media/Storia/Inclusione**: collegamenti ufficiali verificati RaiPlay
  Sport, Olympics.com/CONI e Special Olympics Italia.
- **Backup**: riepilogo conteggi dei dati locali e ripristino guidato in
  tre passi (export/import JSON, nessun server).
- **Accessibilità mobile**: target touch minimi 44px, navigazione mobile
  più alta, focus visibile già presente.
- Test: validate 59/59, unit 53/53. Nessun merge su main: Matteo ha
  scelto di continuare solo in anteprima.

## Round 4 (01/01/2027, solo anteprima)
- Service worker: cache `piazzasportiva-v2.1.4`, asset propri rete-prima (niente più codice vecchio alla prima visita dopo un deploy), avviso "nuova versione" con pulsante Aggiorna; `/api/` sempre solo rete.
- Quiz: record personale locale salvato sul dispositivo.
- SEO/social: descrizioni meta per sezione aggiornate via JS.


## Round 5 (2027-01-01, solo anteprima)

- Home personalizzabile: sezioni fissate in alto, salvate solo sul dispositivo.
- Quiz a tempo: cronometro facoltativo, record personale per punteggio e tempo.
- Analisi dei risultati (OpenFootball CC0): porta inviolata, senza segnare, over 1,5/3,5, punti a partita, differenza gol media. Indicatori descrittivi, non previsioni.
- Osservatorio quote: guida educativa originale 18+ (quota equa, margine, multiple, gestione budget), nessun bookmaker.
- Sport locale: guida originale per trovare società e collegamenti ai registri ufficiali CONI e Sport e Salute e alla LND.

## Round 6 (01/01/2027, solo anteprima)

- Notizie: directory aggiornata a 18 fonti con siti ufficiali Lega Serie A,
  Lega B e Lega Pro/Serie C (verificati 01/01/2027) e guida originale
  "Come verificare una notizia". Solo collegamenti, nessuna ripubblicazione.
- Community: "Regole della piazza" originali (rispetto, tutela minori,
  fonti, anti-spam, privacy).
- Calcio italiano: sezione "La piramide del calcio italiano" con siti
  ufficiali di leghe e FIGC e nota su Comitati Regionali/Quadro Gare LND.
- Scheda squadra: collegamenti rapidi (notizie, sito ufficiale via ricerca,
  confronto, analisi, pagelle).
- Talenti: sezione "Storie di talenti" con 9 storie originali da fonti
  pubbliche linkate e verificate: Thomas Bevilacqua (Sassuolo Under 15,
  ex Virtus Francavilla), Christian Lupo e Giuseppe Cafasso (Lecce),
  Francesca Mininni (pesistica, Bari), Rebecca Mangano (lotta, Corato),
  Azzurra Giuliani (basket, Fasano/Campobasso), Davide Sorressa (marcia,
  Acquaviva), Achille Giuliani (karate, Bari), Martina Cantanna (ju jitsu).
  Solo fatti sportivi pubblici, nessuna foto, nessun dato personale,
  tutela dei minorenni, nessun pronostico sul futuro.
- Accessibilità: contrasto del testo secondario migliorato e etichette
  laterali più leggibili.
- Test: validate 59/59, unit 64/64.

## Round 7 (01/01/2027, solo anteprima)

- Cache: service worker `piazzasportiva-v2.1.7`, asset versionati
  `?v=2.1.7`, registrazione con `updateViaCache:"none"` e header
  `Cache-Control: no-cache` su `/assets/*`, per forzare il rinnovo dopo i
  deploy (le storie Talenti erano già nel codice ma non visibili per cache).
- Calcio italiano: piramide completa delle 9 categorie (Serie A, B, C tre
  gironi, D, Eccellenza, Promozione, Prima, Seconda, Terza Categoria) con
  descrizione originale, organizzatore, sito ufficiale e copertura onesta:
  dati OpenFootball CC0 per Serie A/B e Serie C 2024/25; da Serie D in giù
  solo collegamenti ufficiali LND/Quadro Gare e archivio locale, nessun
  dataset licenziato e nessun dato inventato.
- Indice 20 regioni con aree territoriali, squadre indicizzate per regione e
  collegamenti ufficiali LND.
- Squadre: indice espanso automaticamente dai dataset OpenFootball già
  collegati (Serie A 2025/26, Serie B 2025/26, Serie C 2024/25 A/B/C),
  filtro per categoria da dataset e per regione, scheda per ogni squadra.
  Categoria mostrata solo se presente nel dataset, con stagione.
- Test aggiornati (piramide/regioni/indice/cache).

## Round 8 (01/01/2027, solo anteprima) — stagioni 2026/27

- Verifica fonti 2026/27 documentata in `docs/FONTI.md`: OpenFootball CC0 ha
  solo Serie A 2026/27 (calendario, punteggi parziali); Serie B/C 2026/27 non
  esistono nel dataset. Football Charts API gratuita solo personale (sito
  pubblico = piano commerciale), dataset CC BY solo stagioni completate.
- Serie A 2026/27 collegata al JSON OpenFootball `italy`; indice squadre
  aggiornato a Serie A 2026/27 + Serie B 2025/26 + Serie C 2024/25.
- Serie B/C 2026/27 e categorie inferiori: struttura aggiornata, collegamenti
  ufficiali Lega B/Lega Pro-Serie C/LND, stato esplicito "in attesa di fonte
  licenziata" e import locale revisionato esteso a Serie B/C
  (`docs/IMPORT-LOCALE.md`), senza dati inventati.
- Fix filtro Categoria in #squadre: le opzioni da dataset ora si popolano
  dopo il caricamento automatico dell'indice.
- Scheda Talenti Bevilacqua verificata: Sassuolo Under 15, attaccante
  classe 2012.

## Round 9 (01/01/2027, solo anteprima)

- Talenti: 4 nuove storie originali verificate (Marco Reale taekwondo
  Taranto, Benedetta Pilato nuoto, Andrea Sirena ju jitsu, Paganetti/
  Casalino tennis FITP Puglia), totale 13 storie con fonti linkate.
- Multisport: schede disciplina con descrizioni originali per le 26
  discipline e ricerca/filtro con conteggio.
- Bundesliga OpenLigaDB: classifica marcatori calcolata dai gol registrati
  nella fonte (ODbL, copertura parziale dichiarata).
- Segnalazioni locali: filtro archivio (tutte/da verificare/revisionate/
  senza fonte), contatori e checklist di revisione in pagina.
- Cache bump `piazzasportiva-v2.1.9`, asset `?v=2.1.9`.
- Test: validate 59/59, unit 75/75.

## Round 10 (01/01/2027, solo anteprima)

- Quiz: da 20 a 30 domande originali su regole e cultura sportiva, con
  conteggio dinamico nella pagina e record personale invariato.
- Talenti: ricerca nelle 13 storie per nome, sport o luogo, con conteggio
  risultati e stato vuoto; tutela minori e fonti linkate invariate.
- Cache bump `piazzasportiva-v2.1.10`, asset `?v=2.1.10`.

## Round 11 (01/01/2027, solo anteprima)

- Pagelle: riepilogo personale (pagelle salvate, media voti, voto più alto,
  squadre) e ricerca per atleta/squadra/evento con conteggio; dati solo locali.
- Community: guida originale "Come partecipare bene" (angolo giusto, fonte,
  fatti vs opinioni, tutela minori, segnalazioni).
- Cache bump `piazzasportiva-v2.1.11`, asset `?v=2.1.11`.

## Round 12 (01/01/2027, solo anteprima)

- Fantacalcio: costo medio e grafico "Budget per ruolo" (crediti e percentuali
  calcolati solo dai costi inseriti dall'utente, nessun listino esterno).
- SEO: meta description per sezione estese a Talenti, Calcio italiano,
  Squadre, Community, Fantacalcio ed Europa.
- Audit link interno: 122 URL HTTPS unici, nessun http:// insicuro.
- Cache bump `piazzasportiva-v2.1.12`, asset `?v=2.1.12`.

## Round 13 (01/01/2027, solo anteprima)

- Media: ricerca e filtro per tipo (streaming, TV e streaming, istituzioni)
  sulle 7 fonti ufficiali, con conteggio e guida originale "Come scegliere
  dove guardare" (diritti, stream non autorizzati, giovanili/minori).
- Storia: "Percorso di verifica storica" in 4 passi (fonte primaria,
  copertura, omonimie, fonte e data).
- Inclusione: "Domande da fare a una società" (accessibilità, percorsi,
  costi, referente segnalazioni).
- Cache bump `piazzasportiva-v2.1.13`, asset `?v=2.1.13`.

## Round 14 (01/01/2027, solo anteprima)

- Bacheche locali: ordinamento (recenti, titolo A-Z, scadenza), statistiche
  attive/scadute e badge SCADUTA con data di scadenza sulle schede.
- Multisport: ordinamento A-Z e conteggio dei collegamenti ufficiali
  verificati presenti in directory.
- Europa/Bundesliga: guida "Come leggere i dati OpenLigaDB" (comunità,
  non in diretta, marcatori parziali, licenza ODbL).
- Cache bump `piazzasportiva-v2.1.14`, asset `?v=2.1.14`.

## Round 15 (01/01/2027, solo anteprima)

- Squadre: pannello "Indice in numeri" (squadre indicizzate, regioni,
  categorie da dataset, seguite locali) con avvertenza non censimento.
- Sport locale: checklist "Prima di iscriverti" (prova, costi, tutela
  minori/safeguarding, accessibilità, certificato medico) e collegamenti
  a Talenti, Inclusione, Multisport.
- Scheda squadra: "Percorso nella piazza" verso Confronto, Analisi,
  Pagelle e Calcio italiano.
- Cache bump `piazzasportiva-v2.1.15`, asset `?v=2.1.15`.

## Round 16 (01/01/2027, solo anteprima)

- Quiz: pannello "Come funziona il quiz" e contatore risposte date in tempo
  reale (solo locale, nessun premio/classifica pubblica).
- Analisi: glossario originale degli indicatori (Over/Under, BTTS, clean
  sheet, punti per partita) e avvertenza 18+ non consigli di scommessa.
- Confronto: guida "Come leggere il confronto" (solo archivio CC0,
  copertura variabile, non è una previsione).
- Cache bump `piazzasportiva-v2.1.16`, asset `?v=2.1.16`.

## Round 17 (01/01/2027, solo anteprima)

- Notizie: ricerca nella directory delle 18 fonti con conteggio e stato
  vuoto; restano solo collegamenti, nessun articolo ripubblicato.
- Community: ricerca degli angoli per sport con conteggio.
- Pagelle: scala dei voti consigliata originale (10 storico … 4 o meno),
  voto sulla prestazione, mai sulla persona.
- Cache bump `piazzasportiva-v2.1.17`, asset `?v=2.1.17`.

## Round 18 (01/01/2027, solo anteprima)

- Accessibilità: supporto colori forzati (forced-colors) e focus più
  evidente in modalità contrasto elevato.
- Fonti: conteggi del registro verificate (4 integrate, 1 solo
  collegamenti, 1 condizionata, 3 non integrate/archivio).
- Inclusione: guida "Navigazione da tastiera" (ricerca /, Alt+H/G/Q,
  Tab, salta al contenuto).
- Cache bump `piazzasportiva-v2.1.18`, asset `?v=2.1.18`.

## Round 19 (01/01/2027, solo anteprima)

- Home: guida "Orientarsi nella piazza" con percorsi per risultati, squadre, partecipazione e fonti.
- Risultati: "Come leggere un calendario" (stagione, punteggi assenti, ritardi, verifica ufficiale).
- Calcio italiano: glossario originale delle categorie (promozione, playoff, girone, comunicato ufficiale).
- Pannelli extra per pagina introdotti in modo centralizzato e testato.
- Cache bump `piazzasportiva-v2.1.19`, asset `?v=2.1.19`.

## Round 20 (01/01/2027, solo anteprima)

- Squadre: "Come verificare una squadra" (nome ufficiale, affiliazione, categoria da dataset, omonimie).
- Confronto: errori da evitare (stagioni, campioni, contesto, previsioni).
- Analisi: limiti dell'analisi storica e uso corretto, con avvertenza 18+.
- Cache bump `piazzasportiva-v2.1.20`, asset `?v=2.1.20`.

## Round 21 (01/01/2027, solo anteprima)

- Multisport: "Scegliere una disciplina" (prova, federazione, età, sicurezza).
- Talenti: regole per segnalare una storia, con tutela dei minori.
- Inclusione: sport per tutte le età, indicazioni generali non mediche.
- Fix test round20 (apostrofo codificato nel titolo).
- Cache bump `piazzasportiva-v2.1.21`, asset `?v=2.1.21`.

## Round 22 (01/01/2027, solo anteprima)

- Media: diritti e finestre televisive, streaming legale, giovanili.
- Storia: archivi aperti da consultare (CC0 e fonti primarie) con citazione corretta.
- Notizie: come leggere le voci di mercato, tutela minori inclusa.
- Cache bump `piazzasportiva-v2.1.22`, asset `?v=2.1.22`.

## Round 23 (01/01/2027, solo anteprima)

- Fantacalcio: regole di lega da fissare prima dell'asta.
- Pagelle: votare i giovani con misura, tutela inclusa.
- Community: cosa succede a una segnalazione, oggi locale e domani moderata.
- Cache bump `piazzasportiva-v2.1.23`, asset `?v=2.1.23`.

## Round 24 (01/01/2027, solo anteprima)

- Profilo: i dati locali restano sul dispositivo, backup e cancellazione.
- Fonti: criteri di scelta (licenza, attribuzione, niente scraping, verifica).
- Progetto: roadmap in sintesi senza date promesse.
- Cache bump `piazzasportiva-v2.1.24`, asset `?v=2.1.24`.

## Round 25 (01/01/2027, solo anteprima)

- home: pannello originale "Il fine settimana in piazza".
- risultati: pannello originale "Rinvii, recuperi e gare da definire".
- calcio-italiano: pannello originale "Dalla Serie A ai dilettanti: chi organizza".
- Pannelli extra multipli per pagina (addExtraPanel), compatibili con i precedenti.
- Cache bump `piazzasportiva-v2.1.25`, asset `?v=2.1.25`.
