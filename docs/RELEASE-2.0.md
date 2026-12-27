# PiazzaSportiva 2.0 — note di release (bozza non pubblicata)

Base: bozza 1.7 fornita dal proprietario. Tutte le funzionalità esistenti sono
state mantenute. Nessuna pubblicazione su GitHub/Cloudflare è stata effettuata.

## Cosa funziona davvero (nuovo)

- **Bundesliga da OpenLigaDB** (ODbL, attribuzione in pagina): giornate,
  risultati, marcatori, primo tempo, classifica calcolata, scheda retrò.
- **Confronto squadre**: testa a testa stagionale, medie a confronto con barre,
  porta inviolata/senza segnare/serie utile, classifica marcatori dal dataset.
- **Copertura dati**: verifica in tempo reale della completezza degli archivi
  OpenFootball (incontri, punteggi, marcatori, formazioni, ultimo punteggio).
- **Multisport**: directory delle federazioni/fonti ufficiali per disciplina.
- **Schede Wikidata** (CC0) dalle pagine squadra, ricerca solo al clic.
- **PWA**: manifest, icone originali, installazione, struttura offline
  (i dataset esterni restano solo da rete: offline si vedono le sezioni locali).
- **Link condivisibili** con filtri (calcio italiano, confronto) e pagina 404 interna.
- **Backup/import** dei dati locali, preferenze accessibilità (contrasto, testo grande).
- **Bacheche locali** annunci/eventi/talenti/mercato/lavoro/impianti e
  **rosa fantacalcio locale** con export CSV; sondaggio locale; quiz ampliato.
- **Calendario .ics** dalle partite future in calendario.
- Competizioni OpenFootball ampliate: League One, League Two, 3. Liga.
- Correzioni da audit: stagione analisi dinamica, punteggi futuri esclusi dai
  calcoli, validazione feed più severa, errori non cachati, timeout archivio
  locale, normalizzazione dati locali, link esterni validati HTTPS,
  pubblicazione segnalazioni con lettura forzata dell'archivio, sezione
  Minori collegata alle categorie, skip-link, aria-label, noscript, SEO di base
  (canonical, Open Graph, robots, sitemap), header di sicurezza Cloudflare.

## Cosa è solo predisposto

- Community pubblica, account, database condiviso, notifiche push: non attivi.
  Note/bacheche/sondaggi sono **solo locali**.
- Live reale: non esiste a costo zero con licenze pulite; solo collegamenti esterni.
- Calcio dilettantistico: nessun feed automatico autorizzato; archivio locale
  revisionato manualmente + fonti ufficiali LND.
- football-data.org, widget Sofascore, BALLDONTLIE: valutati in `docs/FONTI.md`,
  non integrati (serve chiave lato server e/o chiarimenti scritti).
- Pagine pagelle/media/storia/inclusione: navigazione presente, contenuti da costruire.

## Test effettuati

- `node tests/validate.mjs`: tutti i controlli superati (file, sintassi JS,
  route, schema archivio, manifest, header, licenze/attribuzioni, niente chiavi).
- Verifica manuale degli endpoint OpenLigaDB e Wikidata (risposte reali lette).
- Da fare prima del deploy: prova su anteprima Cloudflare da smartphone,
  navigazione tastiera, installazione PWA, controllo visivo delle nuove sezioni.

## Problemi noti / limiti

- Hash routing: una sola URL indicizzabile; SEO completa richiede pagine statiche.
- OpenFootball può restare indietro di giorni: la pagina Copertura lo rende visibile.
- OpenLigaDB è alimentata dalla comunità: possibili errori, dichiarati in pagina.
- Il service worker non conserva i dataset esterni: offline niente risultati remoti.
- CSP con `unsafe-inline` (script in pagina): da irrigidire estraendo il JS in file.

## Deploy e rollback

Vedi README.md: branch separato → anteprima Cloudflare → approvazione → merge.
Rollback dal pannello Cloudflare Pages (deployment precedente) o revert GitHub.
Verificare sempre `risultati-locali.json` prima di sostituirlo: mai sovrascrivere
dati reali con l'archivio vuoto.
