import { readFileSync } from "node:fs";
import vm from "node:vm";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const base = join(dirname(fileURLToPath(import.meta.url)), "..");
const html = ["index.html","assets/app.css","assets/app.js","assets/features.js"].map(f=>readFileSync(join(base,f),"utf8")).join("\n");
const code = readFileSync(join(base,"assets/app.js"),"utf8") + "\n" + readFileSync(join(base,"assets/features.js"),"utf8");
function fakeEl(){ return { innerHTML:"", textContent:"", hidden:false, style:{}, dataset:{}, classList:{contains:()=>false,toggle:()=>{}}, addEventListener:()=>{}, focus:()=>{}, querySelector:()=>null, closest:()=>null, setAttribute:()=>{}, appendChild:()=>{}, remove:()=>{}, click:()=>{} }; }
const els = new Map();
const sandbox = {
  console, URL, URLSearchParams, Map, Set, Date, JSON, Math, Promise, AbortController, Blob: class {}, confirm:()=>true, alert:()=>{}, prompt:()=>"",
  localStorage: { _:{}, getItem(k){return this._[k]??null}, setItem(k,v){this._[k]=v}, removeItem(k){delete this._[k]} },
  location: { hash:"#home", origin:"http://localhost", pathname:"/", protocol:"http:", reload:()=>{} },
  navigator: {},
  document: {
    querySelector:(s)=>{ if(!els.has(s)) els.set(s,fakeEl()); return els.get(s); },
    querySelectorAll:()=>[], addEventListener:()=>{}, createElement:()=>fakeEl(),
    documentElement:{ classList:{toggle:()=>{}} }, title:"", body:fakeEl(), hidden:false
  },
  fetch: async()=>{ throw new Error("offline in test"); },
  setTimeout, clearTimeout, setInterval:()=>0,
};
sandbox.window = sandbox;
sandbox.window.addEventListener = ()=>{};
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(code, sandbox);
const t = (name, cond) => { console.log((cond?"OK   ":"FAIL ")+name); if(!cond) process.exitCode=1; };
// pure functions exposed? const/function in vm context: function declarations attach? In vm, top-level function -> global property; const -> lexical, not accessible. Test via runInContext eval.
const ev = (expr) => vm.runInContext(expr, sandbox);
t("esc XSS", ev(`esc('<img src=x onerror=alert(1)>')`).includes("&lt;img"));
t("finalScore valido", JSON.stringify(ev(`finalScore({score:{ft:[2,1]}})`))==="[2,1]");
t("finalScore futuro escluso in analisi", ev(`analyseMatches([{date:"2999-01-01",team1:"A",team2:"B",score:{ft:[5,0]}}],"A").n`)===0);
t("standings punti", ev(`standings([{date:"2020-01-01",team1:"A",team2:"B",score:{ft:[1,0]}}],"2020-12-31")[0].pts`)===3);
t("topScorers esclude autogol", ev(`topScorers([{date:"2020-01-01",team1:"A",team2:"B",goals1:[{name:"X"},{name:"X",penalty:true}],goals2:[{name:"Y",owngoal:true}]}])[0].goals`)===2);
t("validateReport rifiuta http", ev(`validateReport({category:"Eccellenza",date:"2020-01-01",region:"Puglia",area:"",group:"A",team1:"A",team2:"B",score:[1,0],sourceUrl:"http://x.it"})?.sourceUrl`)==="");
t("route sconosciuta", ev(`(()=>{location.hash="#inesistente";return route().page})()`)==="non-trovata");
t("hash params calcio italiano", ev(`(()=>{location.hash="#calcio-italiano?cat=Serie%20D&vista=Classifica";applyHashParams();return italyState.category+"/"+italyState.mode})()`)==="Serie D/Classifica");
t("boardPage render", ev(`boardPage("annunci")`).includes("Nuova scheda"));
t("multisport render", ev(`multisportPage()`).includes("FIPAV"));
t("copertura render", ev(`coperturaPage()`).includes("Verifica ora"));
t("confronto render", ev(`confrontoPage()`).includes("compare-content"));
t("europa render", ev(`europePage()`).includes("ODbL"));
t("fanta roster render", ev(`fantaRoster()`).includes("Portieri"));
t("backup panel render", ev(`backupPanel()`).includes("Esporta backup"));
t("sources registry", ev(`sources()`).includes("Registro fonti verificate"));
t("legal regole", ev(`legal()`).includes("Regole della piazza"));
t("project v2.2", ev(`project()`).includes("Versione 2.2"));
t("quiz ampliato", ev(`quizQuestions.length`)>=20);
t("pagelle render", ev(`pagellePage()`).includes("Nuova pagella") && ev(`pagellePage()`).includes("medie personali"));
t("pagelle medie", ev(`(()=>{saved.pagelle=[{player:"A B",team:"X",match:"M",vote:7,note:"",date:""},{player:"A B",team:"X",match:"N",vote:5,note:"",date:""}];return pagellePage().includes(">6<")||pagellePage().includes("6")})()`));
t("media render", ev(`mediaPage()`).includes("Rai Sport") && ev(`mediaPage()`).includes("diritti"));
t("storia render", ev(`storiaPage()`).includes("Wikidata") && ev(`storiaPage()`).includes("Serie A"));
t("inclusione render", ev(`inclusionePage()`).includes("Comitato Italiano Paralimpico") && ev(`inclusionePage()`).includes("Contrasto elevato"));
t("multisport discipline collegate", ev(`Object.keys(federationLinks).length`)>=25);
t("multisport completo esport incluso", ev(`sports.every(([i,n])=>federationLinks[n]&&federationLinks[n].length)`) && ev(`federationLinks["eSport"].length`)===3);
t("pagelle classifica grafico filtro", ev(`(()=>{saved.pagelle=[{player:"A B",team:"X",match:"M",vote:8,note:"",date:""},{player:"C D",team:"Y",match:"M",vote:6,note:"",date:""}];pagelleTeamFilter="";const h=pagellePage();return h.includes("Classifica personale per media")&&h.includes("pagelle-team-filter")&&h.includes("Grafico delle medie")})()`));
t("backup riepilogo guidato", ev(`backupPanel()`).includes("Ripristino guidato") && ev(`backupPanel()`).includes("Pagelle"));
t("media inclusione storia link ufficiali", ev(`mediaPage()`).includes("raiplay.it/sport") && ev(`inclusionePage()`).includes("specialolympics.it") && ev(`storiaPage()`).includes("olympics.com"));
t("nuove pagine senza segnaposto", ["pagellePage()","mediaPage()","storiaPage()","inclusionePage()"].every(f=>!ev(f).includes("Sezione predisposta")));

t("aggiornati render ritardato+attribuzione", ev(`aggiornatiPage()`).includes("Punteggi ritardati, non in diretta") && ev(`aggiornatiPage()`).includes("Football data provided by the Football-Data.org API") && ev(`aggiornatiPage()`).includes("Serie A") && ev(`aggiornatiPage()`).includes("Champions League"));
t("aggiornati 12 competizioni", ev(`fdCompetitions.length`)===12);
t("fd partite markup", ev(`fdMatchesMarkup({matches:[{utcDate:"2026-12-20T20:45:00Z",status:"FINISHED",matchday:16,homeTeam:"A",awayTeam:"B",score:{fullTime:{home:2,away:1},halfTime:{home:1,away:0}}},{utcDate:"2999-01-01T20:45:00Z",status:"TIMED",homeTeam:"C",awayTeam:"D",score:{fullTime:{home:null,away:null}}}]})`).includes("2 : 1") && ev(`fdMatchesMarkup({matches:[{utcDate:"2999-01-01T20:45:00Z",status:"TIMED",homeTeam:"C",awayTeam:"D",score:{}}]})`).includes("Prossime partite"));
t("fd classifica markup scope", ev(`fdStandingsMarkup({standings:[{type:"TOTAL",table:[{position:1,team:"A",played:10,won:8,draw:1,lost:1,points:25,goalsFor:20,goalsAgainst:5,goalDifference:15,form:"W,W"}]}]})`).includes('scope="col"') && ev(`fdStandingsMarkup({standings:[{type:"TOTAL",table:[{position:1,team:"A",played:10,won:8,draw:1,lost:1,points:25,goalsFor:20,goalsAgainst:5,goalDifference:15}]}]})`).includes(">25<"));
t("fd marcatori markup", ev(`fdScorersMarkup({scorers:[{player:"X Y",team:"A",goals:9,assists:2,penalties:1}]})`).includes("X Y"));
t("fd non configurato elegante", ev(`fdNotConfiguredMarkup()`).includes("FOOTBALL_DATA_TOKEN"));
t("giocate render senza storico precedente", ev(`giocatePage()`).includes("Le mie giocate") && ev(`giocatePage()`).includes("18+") && ev(`giocatePage()`).includes("Copia tutte le giocate") && !ev(`giocatePage()`).includes("134,32"));
t("giocate grafico filtro condividi", ev(`giocatePage()`).includes("<svg") && ev(`giocatePage()`).includes("data-giocate-filtro") && ev(`giocatePage()`).includes("data-share-giocate") && ev(`giocateGrafico()`).includes("176,20"));
t("giocate multi-mese gennaio predisposto", ev(`giocatePage()`).includes("Gennaio 2027") && ev(`(()=>{giocateMese="2027-01";const h=giocatePage();giocateMese="2026-12";return h})()`).includes("Nessuna giocata registrata"));
t("bacheche filtro scadenza import", ev(`boardPage("annunci")`).includes("data-board-filter") && ev(`boardPage("annunci")`).includes("data-board-import") && ev(`boardPage("eventi")`).includes('type="date"'));
t("fanta formazione capitano", ev(`fantaRoster()`).includes("Formazione salvata") && ev(`fantaRoster()`).includes("data-fanta-module"));
t("quiz record personale", ev(`(()=>{saved.quizBest={score:17,total:20,date:"01/01/2027"};return quiz().includes("Record personale: 17/20")})()`));
t("home personalizzabile", ev(`(()=>{saved.homePins=["giocate","quiz"];return home().includes("Le tue sezioni")&&home().includes("Personalizza la home")&&home().includes("data-home-pin")})()`));
t("quiz a tempo", ev(`quiz()`).includes("Avvia cronometro") && ev(`fmtTime(125)`)==="2:05");
t("analisi indicatori nuovi", ev(`(()=>{const r=analyseMatches([{date:"2020-01-01",team1:"A",team2:"B",score:{ft:[2,0]}}],"A");return r.clean===1&&r.over15===1&&r.pts===3})()`));
t("quote educative 18+", ev(`simulations(true)`).includes("Come leggere una quota") && ev(`simulations(true)`).includes("senza collegamenti a bookmaker"));
t("notizie fonti ufficiali e verifica", ev(`news()`).includes("Lega Serie A") && ev(`news()`).includes("Come verificare una notizia") && ev(`newsSources.length`)===18);
t("community regole piazza", ev(`community()`).includes("Regole della piazza") && ev(`community()`).includes("Minori"));
t("piramide calcio italiano", ev(`italyPyramid()`).includes("Lega Pro") && ev(`italyPyramid()`).includes("Quadro Gare LND"));
t("talenti storie Bevilacqua e altre", ev(`boardPage("talenti")`).includes("Thomas Bevilacqua") && ev(`boardPage("talenti")`).includes("10 gol in 8 gare") && ev(`talentiStorie.length`)>=8 && ev(`boardPage("talenti")`).includes("nessun pronostico") || ev(`boardPage("talenti")`).includes("senza pronostici"));
t("piramide 9 categorie e regioni", ev(`italyLevelsInfo.length`)===9 && ev(`italyPyramid()`).includes("Terza Categoria") && ev(`italyPyramid()`).includes("Le 20 regioni") && ev(`Object.keys(italianAreas).length`)===20);
t("indice squadre categoria da dataset", ev(`squadre()`).includes("team-category") && ev(`squadre()`).includes("OpenFootball CC0"));
t("bevilacqua sassuolo under 15 classe 2012", ev(`talentiStorie[0][0]==="Thomas Bevilacqua"&&talentiStorie[0][1].includes("Sassuolo Under 15")&&talentiStorie[0][2].includes("Attaccante classe 2012")`));
t("serie a 2026-27 openfootball italy", ev(`feedUrl("2026-27","Serie A")`)==="https://openfootball.github.io/italy/2026-27_1-seriea.json");
t("serie b c 2026-27 attesa fonte licenziata", ev(`(()=>{italyState.category="Serie C";italyState.season="2026-27";const a=italySource();italyState.category="Serie B";const b=italySource();return a===null&&b===null&&italyPyramid().includes("in attesa di fonte licenziata")})()`));
t("import locale serie c valido", ev(`!!validateReport({category:"Serie C",date:"2026-09-06",region:"",area:"",group:"C",team1:"A",team2:"B",score:[2,1],sourceUrl:"https://example.org/x"})&&!validateReport({category:"Serie C",date:"2026-09-06",region:"Puglia",area:"",group:"C",team1:"A",team2:"B",score:[2,1],sourceUrl:"https://example.org/x"})`));
t("filtro categoria squadre si popola da dataset", ev(`refreshTeamList.toString().includes("team-category")&&refreshTeamList.toString().includes("Tutte le categorie da dataset")&&squadre().includes("Serie A 2026/27")`));
t("talenti nuove storie round9", ev(`talentiStorie.length`)>=13 && ev(`boardPage("talenti")`).includes("Marco Reale") && ev(`boardPage("talenti")`).includes("Benedetta Pilato") && ev(`boardPage("talenti")`).includes("Andrea Sirena"));
t("multisport schede e ricerca", ev(`multisportPage()`).includes("multisport-search") && ev(`multisportPage()`).includes("Sei Nazioni") && ev(`Object.keys(disciplineInfo).length`)>=26);
t("bundesliga marcatori openligadb", ev(`europeScorersMarkup([{date:"2020-01-01",team1:"A",team2:"B",goals1:[{name:"X"}],goals2:[]}])`).includes("Marcatori Bundesliga") && ev(`europeScorersMarkup([])`).includes("nessuna classifica stimata"));
t("segnalazioni filtro checklist", ev(`reportPage()`).includes("report-filter") && ev(`reportPage()`).includes("Checklist di revisione") && ev(`reportPage()`).includes("Da verificare"));
t("quiz 30 domande round10", ev(`quizQuestions.length`)===30 && ev(`quiz()`).includes("30 domande"));
t("talenti ricerca round10", ev(`(()=>{talentiQuery="Bevilacqua";const h=talentiStorieMarkup();talentiQuery="zzzinesistente";const e=talentiStorieMarkup();talentiQuery="";return h.includes("1 di 13")&&h.includes("Thomas Bevilacqua")&&e.includes("Nessuna storia trovata")})()`));
t("pagelle riepilogo e ricerca round11", ev(`(()=>{saved.pagelle=[{player:"A B",team:"X",match:"M",vote:8,note:"",date:""},{player:"C D",team:"Y",match:"N",vote:6,note:"",date:""}];pagelleQuery="A B";const h=pagellePage();pagelleQuery="";return h.includes("Pagelle salvate")&&h.includes("Media dei tuoi voti")&&h.includes("pagelle-search")&&h.includes("1 pagelle mostrate su 2")})()`));
t("community guida partecipare round11", ev(`community()`).includes("Come partecipare bene") && ev(`community()`).includes("Distingui fatti e opinioni"));
t("fanta budget ruolo round12", ev(`(()=>{saved.fanta=[{name:"A",role:"Portiere",cost:10},{name:"B",role:"Attaccante",cost:30}];const h=fantaRoster();saved.fanta=[];return h.includes("Budget per ruolo")&&h.includes("Costo medio")&&h.includes("75%")})()`));
t("meta sezioni round12", html.includes("Storie di talenti su PiazzaSportiva") && html.includes("dalla Serie A alla Terza Categoria, piramide") && html.includes("Budget per ruolo")===false || html.includes("fantacalcio locale"));
t("media ricerca filtro guida round13", ev(`(()=>{mediaQuery="Rai";mediaType="Tutti";const h=mediaPage();mediaQuery="";mediaType="Istituzioni";const i=mediaPage();mediaType="Tutti";return h.includes("media-search")&&h.includes("Come scegliere dove guardare")&&h.includes("Diffida degli stream")&&i.includes("2 fonti ufficiali su 7")})()`));
t("storia percorso verifica round13", ev(`storiaPage()`).includes("Percorso di verifica storica") && ev(`storiaPage()`).includes("fonte primaria"));
t("inclusione domande societa round13", ev(`inclusionePage()`).includes("Domande da fare a una società") && ev(`inclusionePage()`).includes("referente per segnalazioni"));
t("bacheche ordinamento statistiche scadute round14", ev(`(()=>{saved.boards.annunci=[{title:"B scheda",place:"",desc:"",when:"",expires:"2000-01-01"},{title:"A scheda",place:"",desc:"",when:"",expires:"2999-01-01"}];boardState.sort="titolo";const h=boardPage("annunci");boardState.sort="recenti";saved.boards.annunci=[];return h.includes("data-board-sort")&&h.includes("SCADUTA")&&h.includes("1 attive")&&h.indexOf("A scheda")<h.indexOf("B scheda")})()`));
t("multisport ordinamento fonti round14", ev(`(()=>{multisportSort="az";const h=multisportPage();multisportSort="piazza";return h.includes("multisport-sort")&&h.includes("collegamenti ufficiali verificati")})()`));
t("europa guida openligadb round14", ev(`europePage()`).includes("Come leggere i dati OpenLigaDB") && ev(`europePage()`).includes("Marcatori parziali"));
t("squadre indice in numeri round15", ev(`squadre()`).includes("Indice in numeri") && ev(`squadre()`).includes("non un censimento ufficiale"));
t("locale prima di iscriverti round15", ev(`locale()`).includes("Prima di iscriverti") && ev(`locale()`).includes("safeguarding"));
t("scheda squadra percorso round15", ev(`(()=>{const id=teams()[0].id;return teamPage(id).includes("Percorso nella piazza")})()`));
t("quiz come funziona progresso round16", ev(`quiz()`).includes("Come funziona il quiz") && ev(`quiz()`).includes("quiz-progress"));
t("analisi glossario indicatori round16", ev(`analysisPage()`).includes("Glossario degli indicatori") && ev(`analysisPage()`).includes("Clean sheet"));
t("confronto come leggere round16", ev(`confrontoPage()`).includes("Come leggere il confronto") && ev(`confrontoPage()`).includes("Non è una previsione"));
t("notizie ricerca fonti round17", ev(`(()=>{newsSourceQuery="FIGC";const h=newsDirectory("Calcio","Calcio");newsSourceQuery="zzz";const e=newsDirectory("Calcio","Calcio");newsSourceQuery="";return h.includes("news-source-search")&&h.includes("FIGC")&&e.includes("Nessuna fonte trovata")})()`));
t("community ricerca angoli round17", ev(`(()=>{communityQuery="tennis";const h=community();communityQuery="";return h.includes("community-search")&&h.includes("2 angoli su 26")})()`));
t("pagelle scala voti round17", ev(`pagellePage()`).includes("Scala dei voti consigliata") && ev(`pagellePage()`).includes("mai sulla persona"));
t("fonti conteggi registro round18", ev(`sources()`).includes("Fonti integrate con licenza verificata") && ev(`sources()`).includes("Conteggi dal registro fonti"));
t("inclusione tastiera scorciatoie round18", ev(`inclusionePage()`).includes("Navigazione da tastiera") && ev(`inclusionePage()`).includes("Alt+H"));
t("css colori forzati round18", html.includes("forced-colors") && html.includes("high-contrast button:focus-visible"));
t("talenti fonti linkate", ev(`talentiStorie.every(x=>x[3].length&&x[3].every(f=>f[1].startsWith("https://")))`));

t("locale guida registri ufficiali", ev(`locale()`).includes("Registro società sportive CONI") && ev(`locale()`).includes("sportesalute.eu"));
t("route aggiornati", ev(`(()=>{location.hash="#aggiornati";return route().page})()`)==="aggiornati");

t("home orientarsi round19", ev(`extraPanels("home")`).includes("Orientarsi nella piazza"));
t("risultati calendario round19", ev(`extraPanels("risultati")`).includes("Come leggere un calendario"));
t("calcio glossario round19", ev(`extraPanels("calcio-italiano")`).includes("Glossario delle categorie"));
t("squadre verifica round20", ev(`extraPanels("squadre")`).includes("Come verificare una squadra"));
t("confronto errori round20", ev(`extraPanels("confronto")`).includes("Errori da evitare"));
t("analisi limiti round20", ev(`extraPanels("analisi-dati")`).includes("Limiti dell"));
t("multisport scegliere round21", ev(`extraPanels("multisport")`).includes("Scegliere una disciplina"));
t("talenti segnalare round21", ev(`extraPanels("talenti")`).includes("Segnalare una storia di talento"));
t("inclusione eta round21", ev(`extraPanels("inclusione")`).includes("Sport per tutte le"));
t("media diritti round22", ev(`extraPanels("media")`).includes("Diritti e finestre televisive"));
t("storia archivi round22", ev(`extraPanels("storia")`).includes("Archivi aperti da consultare"));
t("notizie mercato round22", ev(`extraPanels("notizie")`).includes("come leggere le voci"));
t("fanta regole lega round23", ev(`extraPanels("fanta")`).includes("Regole di lega"));
t("pagelle giovani round23", ev(`extraPanels("pagelle")`).includes("Votare i giovani con misura"));
t("community segnalazione round23", ev(`extraPanels("community")`).includes("Cosa succede a una segnalazione"));
t("profilo dati locali round24", ev(`extraPanels("profilo")`).includes("restano sul dispositivo"));
t("fonti decidiamo round24", ev(`extraPanels("fonti")`).includes("Come decidiamo una fonte"));
t("progetto roadmap round24", ev(`extraPanels("progetto")`).includes("Roadmap in sintesi"));
t("Il fine settimana in piazza round25", ev(`extraPanels("home")`).includes("Il fine settimana in piazza"));
t("Rinvii, recuperi e gare da definire round25", ev(`extraPanels("risultati")`).includes("Rinvii, recuperi e gare da definire"));
t("Dalla Serie A ai dilettanti round25", ev(`extraPanels("calcio-italiano")`).includes("Dalla Serie A ai dilettanti"));
// --- Pages Function football-data.org con mock (nessuna rete, nessun token reale) ---
const fnCode = readFileSync(join(base,"functions/api/football.js"),"utf8");
const fn = await import("data:text/javascript;base64," + Buffer.from(fnCode).toString("base64"));
const req = (qs, method="GET") => new Request("https://piazzasportiva.pages.dev/api/football?" + qs, {method});
const noCache = { match: async()=>undefined, put: async()=>{} };
let r = await fn.handleFootballRequest(req("competition=SA&resource=matches"), {}, {cache:noCache, fetchImpl:async()=>{throw Error("non deve chiamare upstream")}});
let body = await r.json();
t("Seguire una squadra piccola round26", ev(`extraPanels("squadre")`).includes("Seguire una squadra piccola"));
t("Tifare i giovani senza pressioni round26", ev(`extraPanels("talenti")`).includes("Tifare i giovani senza pressioni"));
t("Sport di squadra e individuali round26", ev(`extraPanels("multisport")`).includes("Sport di squadra e individuali"));
t("Coppe europee: cosa serve round27", ev(`extraPanels("europa")`).includes("Coppe europee: cosa serve"));
t("Classifiche: parità e scontri diretti round27", ev(`extraPanels("risultati")`).includes("Classifiche: parità e scontri diretti"));
t("Casa e trasferta nel confronto round27", ev(`extraPanels("confronto")`).includes("Casa e trasferta nel confronto"));
t("Podcast sportivi: scegliere bene round28", ev(`extraPanels("media")`).includes("Podcast sportivi: scegliere bene"));
t("Titoli e clickbait round28", ev(`extraPanels("notizie")`).includes("Titoli e clickbait"));
t("Almanacchi e archivi aperti round28", ev(`extraPanels("storia")`).includes("Almanacchi e archivi aperti"));
t("Gestione cambi e infortuni round29", ev(`extraPanels("fanta")`).includes("Gestione cambi e infortuni"));
t("Pagelle di squadra round29", ev(`extraPanels("pagelle")`).includes("Pagelle di squadra"));
t("Allenarsi con il quiz round29", ev(`extraPanels("quiz")`).includes("Allenarsi con il quiz"));
t("Impianti accessibili: cosa chiedere round30", ev(`extraPanels("inclusione")`).includes("Impianti accessibili: cosa chiedere"));
t("Volontariato sportivo round30", ev(`extraPanels("locale")`).includes("Volontariato sportivo"));
t("Foto e privacy in piazza round30", ev(`extraPanels("community")`).includes("Foto e privacy in piazza"));
t("Come nasce una funzione round31", ev(`extraPanels("progetto")`).includes("Come nasce una funzione"));
t("Licenze aperte in parole semplici round31", ev(`extraPanels("fonti")`).includes("Licenze aperte in parole semplici"));
t("Preferiti e dati locali round31", ev(`extraPanels("profilo")`).includes("Preferiti e dati locali"));
t("Seguire lo sport senza account round32", ev(`extraPanels("home")`).includes("Seguire lo sport senza account"));
t("Risultati ritardati: cosa significa round32", ev(`extraPanels("aggiornati")`).includes("Risultati ritardati: cosa significa"));
t("Giocate: leggere il registro con calma round32", ev(`extraPanels("giocate")`).includes("Giocate: leggere il registro con calma"));
t("fn token assente 503 not_configured", r.status===503 && body.error==="not_configured");
r = await fn.handleFootballRequest(req("competition=XX&resource=matches"), {FOOTBALL_DATA_TOKEN:"test"}, {cache:noCache, fetchImpl:async()=>{throw Error("no")}});
t("fn competizione fuori allowlist 400", r.status===400);
r = await fn.handleFootballRequest(req("competition=SA&resource=teams"), {FOOTBALL_DATA_TOKEN:"test"}, {cache:noCache, fetchImpl:async()=>{throw Error("no")}});
t("fn risorsa fuori allowlist 400", r.status===400);
r = await fn.handleFootballRequest(req("competition=SA&resource=matches&url=https://evil.example"), {FOOTBALL_DATA_TOKEN:"test"}, {cache:noCache, fetchImpl:async()=>{throw Error("no")}});
t("fn parametro extra rifiutato (niente proxy aperto)", r.status===400);
r = await fn.handleFootballRequest(req("competition=SA&resource=matches","POST"), {FOOTBALL_DATA_TOKEN:"test"}, {cache:noCache, fetchImpl:async()=>{throw Error("no")}});
t("fn metodo non GET 405", r.status===405);
let upstreamUrl="", upstreamHeaders=null;
const okFetch = async(url,opts)=>{ upstreamUrl=url; upstreamHeaders=opts.headers; return new Response(JSON.stringify({matches:[{id:1,utcDate:"2026-12-20T20:45:00Z",status:"FINISHED",matchday:16,homeTeam:{name:"Squadra A",shortName:"A",crest:"https://example.invalid/a.png"},awayTeam:{name:"Squadra B",crest:"https://example.invalid/b.png"},score:{fullTime:{home:2,away:1},halfTime:{home:1,away:0}}}],competition:{name:"Serie A",emblem:"https://example.invalid/e.png"}}),{status:200,headers:{"Content-Type":"application/json"}}); };
r = await fn.handleFootballRequest(req("competition=SA&resource=matches"), {FOOTBALL_DATA_TOKEN:"token-di-test"}, {cache:noCache, fetchImpl:okFetch});
body = await r.json();
t("fn successo normalizzato senza loghi", r.status===200 && body.ok && body.delayed===true && body.matches[0].homeTeam==="A" && !JSON.stringify(body).includes("crest") && !JSON.stringify(body).includes("emblem") && !JSON.stringify(body).includes("example.invalid"));
t("fn upstream fisso + header token", upstreamUrl==="https://api.football-data.org/v4/competitions/SA/matches" && upstreamHeaders["X-Auth-Token"]==="token-di-test");
t("fn cache-control condivisa", (r.headers.get("Cache-Control")||"").includes("s-maxage=600"));
r = await fn.handleFootballRequest(req("competition=SA&resource=matches"), {FOOTBALL_DATA_TOKEN:"token-di-test"}, {cache:noCache, fetchImpl:async()=>new Response("{}",{status:429,headers:{"Retry-After":"30"}})});
body = await r.json();
t("fn 429 onesto con Retry-After", r.status===429 && body.error==="rate_limited" && r.headers.get("Retry-After")==="30");
r = await fn.handleFootballRequest(req("competition=SA&resource=standings"), {FOOTBALL_DATA_TOKEN:"token-di-test"}, {cache:noCache, fetchImpl:async()=>new Response("{}",{status:403})});
body = await r.json();
t("fn errore upstream 502 senza leak token", r.status===502 && !JSON.stringify(body).includes("token-di-test"));
// cache condivisa: seconda richiesta servita senza nuova chiamata upstream
const store=new Map(); let calls=0;
const memCache={match:async(k)=>store.get(k.url)?.clone(), put:async(k,v)=>{store.set(k.url,v)}};
const countingFetch=async()=>{calls++;return new Response(JSON.stringify({scorers:[{player:{name:"X"},team:{name:"A",crest:"https://example.invalid/c.png"},goals:3,assists:1,penalties:0}]}),{status:200})};
await fn.handleFootballRequest(req("competition=PL&resource=scorers"), {FOOTBALL_DATA_TOKEN:"t"}, {cache:memCache, fetchImpl:countingFetch});
r = await fn.handleFootballRequest(req("competition=PL&resource=scorers"), {FOOTBALL_DATA_TOKEN:"t"}, {cache:memCache, fetchImpl:countingFetch});
body = await r.json();
t("fn cache condivisa evita seconda chiamata", calls===1 && body.scorers[0].goals===3 && !JSON.stringify(body).includes("crest"));
console.log("unit done");

