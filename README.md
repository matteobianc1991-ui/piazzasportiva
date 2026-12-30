# PiazzaSportiva

**Una piazza per tutto lo sport.** Lo sport è di tutti, nessuno escluso.

Portale sportivo italiano originale (giallo/nero), statico e a costo zero:
risultati e calendari da fonti aperte, calcio italiano dalla Serie A alla Terza
Categoria, statistiche, confronto squadre, notizie tramite fonti collegate,
fantacalcio e sport locale.

- Sito pubblico: https://piazzasportiva.pages.dev/
- Hosting: Cloudflare Pages collegato a GitHub (branch `main` = produzione)
- Versione in questo pacchetto: **2.1, bozza locale non pubblicata** (la 2.0 è online)

## Principi non negoziabili

1. Budget iniziale **0 euro**: niente servizi, API o domini a pagamento.
2. **Nessun dato inventato** presentato come reale; campi assenti = N/D.
3. Solo fonti con licenza compatibile anche con una futura monetizzazione
   (vedi `docs/FONTI.md`). Niente scraping non autorizzato.
4. Nessuna pubblicazione su `main` senza autorizzazione esplicita del proprietario.
5. Mai sovrascrivere un archivio locale con dati reali con quello vuoto di esempio.

## Struttura

| File | Contenuto |
|---|---|
| `index.html` | Guscio HTML (hash routing, SEO, noscript) |
| `assets/app.js`, `assets/features.js`, `assets/app.css` | Logica, sezioni e stile |
| `risultati-locali.json` | Archivio pubblico revisionato dei risultati locali |
| `manifest.webmanifest`, `sw.js`, `icons/` | PWA installabile e struttura offline |
| `_headers` | Header di sicurezza e cache per Cloudflare Pages |
| `robots.txt`, `sitemap.xml`, `404.html` | SEO di base e pagina non trovata |
| `tests/validate.mjs` | Controlli automatici senza dipendenze |
| `tools/make_icons.py` | Genera le icone PNG (anche in GitHub Actions) |
| `docs/` | Fonti, note di release, roadmap |

## Test locale

```bash
python3 -m http.server 8000
# aprire http://localhost:8000
node tests/validate.mjs
node tests/unit.mjs
```

L'apertura `file://` limita il recupero dei JSON: usare sempre un server HTTP locale.
Per i feed esterni serve connessione internet.

## Deploy (solo con autorizzazione)

1. Lavorare su un branch separato (es. `release/2.1`), mai direttamente su `main`.
2. Eseguire `node tests/validate.mjs`, `node tests/unit.mjs` e la checklist in `docs/RELEASE-2.1.md`.
3. Push del branch: Cloudflare Pages crea un'anteprima (preview) separata.
4. Verificare l'anteprima da smartphone e desktop.
5. Solo dopo approvazione: merge su `main` → pubblicazione automatica.
6. **Rollback**: in Cloudflare Pages → Deployments, ripristinare il deployment
   precedente; oppure revert del merge su GitHub. L'archivio
   `risultati-locali.json` va sempre verificato prima di qualsiasi sostituzione.

## Collaborazione

- Muse: sviluppo, integrazione dati, test, release.
- ChatGPT: progettazione funzionalità, ricerca fonti, verifica licenze, revisione.
- GitHub è il riferimento comune; versioni separate prima del sito pubblico.
- Ogni affermazione su fonti e licenze va verificata prima dell'integrazione.
