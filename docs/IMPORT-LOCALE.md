# Import locale revisionato — risultati calcio italiano

Per le categorie/stagioni senza un dataset gratuito con licenza compatibile
con la pubblicazione (al 01/01/2027: Serie B e Serie C 2026/27, Serie D,
Eccellenza, Promozione, Prima/Seconda/Terza Categoria), PiazzaSportiva non
preleva dati da siti terzi. I risultati possono essere inseriti solo in modo
revisionato, con fonte pubblica verificabile, tramite **Segnala un risultato**
o import JSON.

## Formato JSON

```json
{
  "format": "piazzasportiva-local-draft-v1",
  "matches": [
    {
      "category": "Serie C",
      "date": "2026-09-06",
      "region": "",
      "area": "",
      "group": "C",
      "round": "3",
      "team1": "Squadra casa",
      "team2": "Squadra ospite",
      "score": [2, 1],
      "sourceUrl": "https://fonte-pubblica-verificabile.example/risultato"
    }
  ]
}
```

Regole di validazione nel codice (`validateReport`):

- `category`: da Serie B a Terza Categoria.
- Serie B: `group` = `UNICO` (o `A`), `region`/`area` vuote.
- Serie C: `group` = `A`, `B` o `C`, `region`/`area` vuote.
- Serie D: `group` = `A`–`I`, `region`/`area` vuote.
- Categorie regionali: `region` obbligatoria tra le 20 regioni, `area`
  facoltativa tra le aree territoriali di quella regione, `group` libero
  (es. `A`).
- `date` ISO `YYYY-MM-DD`, non futura; la stagione è derivata dalla data.
- `score`: due interi 0–99. Niente nomi di giocatori o dati personali.
- `sourceUrl`: HTTPS pubblico, obbligatorio per la revisione/pubblicazione.
  Inserire solo dati raccolti direttamente o da fonti che ne consentono il
  riuso; un link a una pagina di risultati non è una licenza di copia
  massiva.

Flusso: import → segnalazioni "Da verificare" → il gestore conferma la
verifica (fonte, punteggio, girone, diritto di pubblicazione) → export
archivio `piazzasportiva-local-public-v1` → caricamento manuale di
`risultati-locali.json` nel repository. Nessuna pubblicazione automatica.
