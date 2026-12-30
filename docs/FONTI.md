# Registro delle fonti — verificato il 27/12/2026, aggiornato il 30/12/2026 (federazioni e football-data.org)

Criterio: costo zero oggi **e** compatibilità con una futura monetizzazione.

## Integrate

| Fonte | Uso | Licenza | Attribuzione | Limiti |
|---|---|---|---|---|
| OpenFootball (`football.json`, `italy`) | Calendari/punteggi calcio, analisi, confronto, marcatori | CC0-1.0 | Volontaria (mostrata) | Aggiornamento al massimo giornaliero, mai live; copertura variabile per stagione; Italia 2026/27 solo Serie A nel dataset |
| OpenLigaDB | Bundesliga: risultati, marcatori, classifica calcolata | ODbL 1.0 | Obbligatoria: "Data from OpenLigaDB (www.openligadb.de), licensed under ODbL 1.0" | Dati di comunità, possibili errori; loghi esclusi e non usati; nessun SLA |
| Wikidata | Schede/entità squadre e sport (ricerca al clic) | CC0 | Volontaria (mostrata) | Possibili omonimie; non è un feed risultati |
| football-data.org v4 (piano gratuito) | Sezione "Risultati aggiornati": partite, classifica, marcatori di 12 competizioni (CL, PL, ELC, BL1, SA, PD, FL1, DED, PPL, BSA, WC, EC) tramite Pages Function `/api/football` | Termini football-data.org; chiave gratuita **solo lato server** (secret `FOOTBALL_DATA_TOKEN`), mai nel codice pubblico | Obbligatoria: "Football data provided by the Football-Data.org API" (in pagina e in ogni risposta API) | Punteggi e calendari **ritardati, mai live** (live solo a pagamento da 12 €/mese); 10 chiamate/minuto, mitigate da cache condivisa di 10 minuti; creste/loghi dei club rimossi dalle risposte; niente Serie B/C italiana nel piano free; uso commerciale da confermare per iscritto prima di monetizzare; senza chiave la sezione mostra "Attivazione in attesa" |

## Solo collegamenti ufficiali (nessun prelievo automatico)

LND (Quadro Gare, Play LND), Lega Serie A, Lega B, Lega Pro, FIGC, CONI,
federazioni e leghe multisport, testate giornalistiche (ricerca esterna al clic),
Diretta, Sofascore, Futbol24.

Collegamenti federazioni aggiunti in v2.1 (domini ufficiali verificati il
30/12/2026, solo link, nessun prelievo): FISG e FIH (hockey), FIBS (baseball),
FIDAF (football americano), FIGH (pallamano, federhandball.it), FIN
(pallanuoto), FCrI (cricket, cricketitalia.org), FITeT (tennis tavolo), FIBa
(badminton, badmintonitalia.it), FIG (golf, federgolf.it), FPI (boxe),
FEDERKOMBAT (MMA), FIBiS (biliardo/snooker), FIGF (freccette,
figf-italia.it), Comitato Italiano Paralimpico e IPC (inclusione), Rai Sport,
Sky Sport, SportMediaset, Sportitalia (media). eSport: nessun collegamento,
riconoscimento istituzionale in evoluzione e federazione da verificare. Un link o un feed RSS pubblico **non** è una
licenza di ripubblicazione. Esempio: le condizioni RSS ANSA limitano il riuso;
Sport Napoli dichiara CC BY 4.0 sui testi originali con eccezioni, da verificare
per singolo articolo prima di qualsiasi riuso.

## Condizionate (da attivare con verifiche aggiuntive)

| Fonte | Condizione |
|---|---|
| Sofascore widget | Solo iframe ufficiale con codice della competizione; tensione tra pagina widget e T&C generali: chiarimento scritto prima di inserire pubblicità sulla pagina |
| BALLDONTLIE (free) | Chiave gratuita lato server, 5 richieste/min con cache lunga; termini consentono uso commerciale ma non concedono diritti su marchi/loghi di terzi; copertura per lega da verificare |

## Non integrate (licenza incompatibile o termini insufficienti)

| Fonte | Motivo |
|---|---|
| Jolpica-F1 | Dati CC BY-NC-SA 4.0: uso commerciale solo con accordo scritto |
| Dataset tennis Sackmann | CC BY-NC-SA 4.0: come sopra |
| TheSportsDB free | Termini limitati a sviluppo/test; commerciale solo a pagamento |
| Wikinotizie | Chiusa e in sola lettura dal 4/5/2026; solo archivio storico CC BY 2.5 con attribuzione |
| Endpoint interni non documentati (qualsiasi sito) | Nessuna licenza: sarebbe prelievo non autorizzato |

## Regole operative

- Mai dichiarare "live" dati giornalieri, ritardati o statici.
- Mostrare sempre fonte, copertura e ultimo aggiornamento noto.
- Nessun logo di club/federazioni senza diritti verificati.
- Prima di monetizzare: riverificare licenze, privacy, marchio e normativa
  italiana (inclusa la pubblicità del gioco, se mai si valutassero quote).
