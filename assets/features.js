const europeState={season:new Date().getFullYear()-(new Date().getMonth()<6?1:0),round:""};
const europeCache=new Map();
function europePage(){
const years=[];for(let y=europeState.season;y>=2002;y--)years.push(y);
return heading("Bundesliga · OpenLigaDB","Calendario, risultati e marcatori dalla banca dati aperta OpenLigaDB, con attribuzione ODbL. Dati di comunità: possono contenere errori e non sono in diretta.")
+'<div class="panel"><div class="controls"><label>Stagione<select id="europe-season">'+years.map(y=>'<option value="'+y+'" '+(y===europeState.season?"selected":"")+'>'+y+"/"+String(y+1).slice(-2)+'</option>').join("")+'</select></label></div><div id="europe-feed"><p class="muted">Caricamento…</p></div>'
+'<div class="panel"><h3>Come leggere i dati OpenLigaDB</h3><ul><li><strong>Comunità, non ufficiale:</strong> calendari e punteggi sono inseriti dalla comunità OpenLigaDB e possono contenere errori o ritardi.</li><li><strong>Non in diretta:</strong> un punteggio assente non significa partita non giocata; verifica sempre la fonte.</li><li><strong>Marcatori parziali:</strong> la classifica marcatori conta solo i gol registrati nella fonte, autogol esclusi.</li><li><strong>Licenza ODbL 1.0:</strong> dati riutilizzabili con attribuzione; loghi dei club non utilizzati.</li></ul></div>'
+'<p class="muted mini">Data from OpenLigaDB (www.openligadb.de), licensed under ODbL 1.0. Loghi non utilizzati. <a href="https://www.openligadb.de/lizenz" target="_blank" rel="noopener noreferrer">Licenza ↗</a></p></div>';
}
async function loadEurope(){
const el=$("#europe-feed");if(!el)return;const season=europeState.season;
const cached=europeCache.get(season);
if(cached&&Date.now()-cached.at<600000){renderEurope(el,cached.matches);return}
try{
const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
let data;try{const r=await fetch("https://api.openligadb.de/getmatchdata/bl1/"+season,{signal:controller.signal,credentials:"omit",referrerPolicy:"no-referrer"});if(!r.ok)throw Error(r.status);data=await r.json()}finally{clearTimeout(timer)}
if(!Array.isArray(data)||data.length>2000)throw Error("schema");
const matches=data.filter(m=>m&&m.team1?.teamName&&m.team2?.teamName&&/^\d{4}-\d{2}-\d{2}/.test(m.matchDateTime||"")).map(m=>{
const res=Array.isArray(m.matchResults)?m.matchResults:[];
const ft=res.find(r=>r.resultTypeID===2),ht=res.find(r=>r.resultTypeID===1);
const goals=Array.isArray(m.goals)?m.goals.slice(0,60):[];
const scorer=g=>({name:String(g.goalGetterName||"Non indicato").slice(0,80),minute:Number.isInteger(g.matchMinute)?g.matchMinute:undefined,penalty:g.isPenalty===true,owngoal:g.isOwnGoal===true});
return {date:m.matchDateTime.slice(0,10),time:m.matchDateTime.slice(11,16),round:String(m.group?.groupName||"").slice(0,60),
team1:String(m.team1.teamName).slice(0,80),team2:String(m.team2.teamName).slice(0,80),
score:m.matchIsFinished&&ft?{ft:[ft.pointsTeam1,ft.pointsTeam2],...(ht?{ht:[ht.pointsTeam1,ht.pointsTeam2]}:{})}:(ht?{ht:[ht.pointsTeam1,ht.pointsTeam2]}:undefined),
goals1:goals.filter(g=>g.scoringTeamId===m.team1.teamId).map(scorer),
goals2:goals.filter(g=>g.scoringTeamId===m.team2.teamId).map(scorer),
ground:m.location?.locationStadium?String(m.location.locationStadium).slice(0,100):undefined,
attendance:Number.isInteger(m.numberOfViewers)?m.numberOfViewers:undefined,
sourceLabel:"OPENLIGADB · ODbL 1.0"};
}).sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time));
europeCache.set(season,{at:Date.now(),matches});
if($("#europe-feed")===el&&europeState.season===season)renderEurope(el,matches);
}catch{
if($("#europe-feed")===el)el.innerHTML=empty("Fonte non raggiungibile","OpenLigaDB non ha risposto. Riprova più tardi oppure consulta la Bundesliga nella sezione Risultati (OpenFootball).")+'<p><button data-retry-europe>Riprova</button></p>';
}
}
function renderEurope(el,matches){
const finals=matches.filter(m=>finalScore(m)&&m.date<=localDate(new Date()));
const rounds=[...new Set(matches.map(m=>m.round||"Giornata non indicata"))];
if(!europeState.round||!rounds.includes(europeState.round))europeState.round=finals.at(-1)?.round||rounds[0]||"";
const shown=matches.filter(m=>(m.round||"Giornata non indicata")===europeState.round);
el.innerHTML='<div class="notice mini">'+finals.length+' risultati registrati su '+matches.length+' incontri. Ultimo punteggio: '+(finals.length?esc(dateLabel(finals.at(-1).date)):"nessuno")+'. Non in diretta.</div>'
+'<label>Giornata<select id="europe-round">'+italyOptions(rounds,europeState.round)+'</select></label>'
+(shown.length?shown.map(m=>matchCard(m,"Bundesliga "+europeState.season+"/"+String(europeState.season+1).slice(-2))).join(""):empty("Nessun incontro","La fonte non contiene incontri per questa giornata."))
+standingsMarkup(finals,localDate(new Date()))
+europeScorersMarkup(matches);
}
function europeScorersMarkup(matches){
const scorers=topScorers(matches,15);
if(!scorers.length)return section("Marcatori Bundesliga")+'<p class="muted mini">La fonte OpenLigaDB non riporta marcatori per questa stagione: nessuna classifica stimata.</p>';
return section("Marcatori Bundesliga (dati OpenLigaDB)")
+'<div class="table-scroll"><table class="score-table"><thead><tr><th scope="col">Giocatore</th><th scope="col">Squadra</th><th scope="col">Gol</th><th scope="col">di cui rigori</th></tr></thead><tbody>'
+scorers.map(x=>'<tr><td>'+esc(x.name)+'</td><td>'+esc(x.team)+'</td><td>'+x.goals+'</td><td>'+x.pen+'</td></tr>').join("")
+'</tbody></table></div><p class="muted mini">Calcolata dai gol registrati nella fonte (ODbL); copertura parziale possibile, autogol esclusi, dati non in diretta.</p>';
}
const compareState={league:"Serie A",season:seasonOf(new Date()),a:"",b:""};
function confrontoPage(){
const choices=[...Object.keys(feedLeagues),"Serie C - Girone A","Serie C - Girone B","Serie C - Girone C"];
return heading("Confronto squadre","Testa a testa, medie stagionali e classifica marcatori calcolati sui soli dati registrati da OpenFootball (CC0). Frequenze storiche, non previsioni.")
+'<div class="panel"><div class="controls"><label>Competizione<select id="compare-league">'+choices.map(x=>'<option '+(x===compareState.league?"selected":"")+'>'+esc(x)+'</option>').join("")+'</select></label>'
+'<label>Stagione<select id="compare-season">'+italySeasons().map(x=>'<option '+(x===compareState.season?"selected":"")+'>'+esc(x)+'</option>').join("")+'</select></label>'
+'<button data-copy-compare>Copia link a questa vista</button></div><div id="compare-content"><p class="muted">Caricamento archivio…</p></div></div>'
+'<div class="panel"><h3>Come leggere il confronto</h3><ul><li><strong>Solo archivio:</strong> testa a testa, medie e marcatori usano unicamente le partite registrate da OpenFootball (CC0) nella stagione scelta.</li><li><strong>Copertura variabile:</strong> marcatori e dettagli possono mancare in alcune stagioni: l\u2019assenza non è uno zero.</li><li><strong>Non è una previsione:</strong> le frequenze storiche descrivono il passato, non dicono chi vincerà.</li></ul></div>';
}
function topScorers(matches,limit=20){
const map=new Map();
for(const m of matches){if(m.date>localDate(new Date()))continue;
for(const [goals,team] of [[m.goals1,m.team1],[m.goals2,m.team2]]){
if(!Array.isArray(goals))continue;
for(const g of goals){if(!g||typeof g.name!=="string"||g.owngoal)continue;
const key=g.name+"|"+team;const cur=map.get(key)||{name:g.name,team,goals:0,pen:0};
cur.goals++;if(g.penalty)cur.pen++;map.set(key,cur);}
}}
return [...map.values()].sort((a,b)=>b.goals-a.goals||a.name.localeCompare(b.name,"it")).slice(0,limit);
}
function teamStreaks(matches,team){
const played=matches.filter(m=>(m.team1===team||m.team2===team)&&finalScore(m)&&m.date<=localDate(new Date())).sort((a,b)=>a.date.localeCompare(b.date));
let cs=0,fts=0,unbeaten=0,winless=0,curU=0,curW=0;
for(const m of played){const s=finalScore(m),home=m.team1===team,a=home?s[0]:s[1],b=home?s[1]:s[0];
if(b===0)cs++;if(a===0)fts++;
curU=a>=b?curU+1:0;curW=a<=b?curW+1:0;unbeaten=Math.max(unbeaten,curU);winless=Math.max(winless,curW);}
return {played:played.length,cs,fts,unbeaten,winless};
}
async function loadCompare(){
const node=$("#compare-content");if(!node)return;const {league,season}=compareState;
if(league.startsWith("Serie C")&&season!=="2024-25"){node.innerHTML=empty("Archivio non collegato","Per la Serie C è disponibile solo la stagione 2024/25, con copertura parziale.");return}
const feed=await getFeed(season,league);
if($("#compare-content")!==node||league!==compareState.league||season!==compareState.season)return;
if(feed.error){node.innerHTML=empty("Dati non disponibili",feed.error);return}
const names=[...new Set(feed.matches.flatMap(m=>[m.team1,m.team2]))].sort((a,b)=>a.localeCompare(b,"it"));
if(!names.includes(compareState.a))compareState.a=names[0]||"";
if(!names.includes(compareState.b)||compareState.b===compareState.a)compareState.b=names.find(n=>n!==compareState.a)||"";
const A=compareState.a,B=compareState.b;
const sel=(id,val)=>'<select id="'+id+'">'+names.map(n=>'<option '+(n===val?"selected":"")+'>'+esc(n)+'</option>').join("")+'</select>';
let html='<div class="controls"><label>Squadra A'+sel("compare-a",A)+'</label><label>Squadra B'+sel("compare-b",B)+'</label></div>';
const h2h=feed.matches.filter(m=>(m.team1===A&&m.team2===B)||(m.team1===B&&m.team2===A));
const played=h2h.filter(m=>finalScore(m)&&m.date<=localDate(new Date()));
let wa=0,dr=0,wb=0,ga=0,gb=0;
for(const m of played){const s=finalScore(m),aHome=m.team1===A,x=aHome?s[0]:s[1],y=aHome?s[1]:s[0];ga+=x;gb+=y;if(x>y)wa++;else if(x===y)dr++;else wb++}
html+=section("Testa a testa in questa stagione")+(played.length
?'<div class="kpi-grid"><div class="kpi"><strong>'+wa+'</strong><span>Vittorie '+esc(A)+'</span></div><div class="kpi"><strong>'+dr+'</strong><span>Pareggi</span></div><div class="kpi"><strong>'+wb+'</strong><span>Vittorie '+esc(B)+'</span></div><div class="kpi"><strong>'+ga+"–"+gb+'</strong><span>Gol complessivi</span></div></div>'+h2h.map(m=>matchCard(m,league)).join("")
:empty("Nessun confronto registrato","In questa stagione la fonte non registra ancora un incontro concluso tra le due squadre.")) ;
const rows=[[A,analyseMatches(feed.matches,A),teamStreaks(feed.matches,A)],[B,analyseMatches(feed.matches,B),teamStreaks(feed.matches,B)]];
const pct=(v,n)=>n?Math.round(v/n*100):0;
const bar=(label,va,vb,fmtv)=>{const max=Math.max(va,vb,0.0001);return '<div class="bar-row"><span>'+esc(label)+'</span><span class="bar-track"><span class="bar-fill" style="display:block;width:'+Math.round(va/max*100)+'%"></span></span><b>'+esc(fmtv(va))+'</b></div><div class="bar-row"><span class="muted mini">'+esc(B)+'</span><span class="bar-track"><span class="bar-fill" style="display:block;width:'+Math.round(vb/max*100)+'%;opacity:.45"></span></span><b>'+esc(fmtv(vb))+'</b></div>'};
html+=section("Medie stagionali a confronto")+'<p class="muted mini">Barra piena: '+esc(A)+' · barra attenuata: '+esc(B)+'. Solo partite con punteggio registrato fino a oggi.</p>'
+bar("Gol fatti / partita",rows[0][1].n?rows[0][1].gf/rows[0][1].n:0,rows[1][1].n?rows[1][1].gf/rows[1][1].n:0,v=>fmt(v))
+bar("Gol subiti / partita",rows[0][1].n?rows[0][1].ga/rows[0][1].n:0,rows[1][1].n?rows[1][1].ga/rows[1][1].n:0,v=>fmt(v))
+bar("Entrambe a segno %",pct(rows[0][1].btts,rows[0][1].n),pct(rows[1][1].btts,rows[1][1].n),v=>v+"%")
+bar("Oltre 2,5 gol %",pct(rows[0][1].over,rows[0][1].n),pct(rows[1][1].over,rows[1][1].n),v=>v+"%")
+'<div class="table-scroll"><table class="score-table"><thead><tr><th scope="col">Squadra</th><th scope="col">G</th><th scope="col">V</th><th scope="col">N</th><th scope="col">P</th><th scope="col">GF</th><th scope="col">GS</th><th scope="col">Porta inviolata</th><th scope="col">Senza segnare</th><th scope="col">Serie utile max</th></tr></thead><tbody>'
+rows.map(([name,r,st])=>'<tr><td>'+esc(name)+'</td>'+[r.n,r.w,r.d,r.l,r.gf,r.ga,st.cs,st.fts,st.unbeaten].map(v=>'<td>'+v+'</td>').join("")+'</tr>').join("")
+'</tbody></table></div>';
const scorers=topScorers(feed.matches);
html+=section("Classifica marcatori (dati fonte)")+(scorers.length
?'<div class="table-scroll"><table class="score-table"><thead><tr><th scope="col">Giocatore</th><th scope="col">Squadra</th><th scope="col">Gol</th><th scope="col">di cui rigori</th></tr></thead><tbody>'
+scorers.map(s=>'<tr><td>'+esc(s.name)+'</td><td>'+esc(s.team)+'</td><td>'+s.goals+'</td><td>'+s.pen+'</td></tr>').join("")+'</tbody></table></div><p class="muted mini">Calcolata dai marcatori presenti nel dataset; se la fonte non li riporta per tutte le gare, la classifica è parziale. Autogol esclusi.</p>'
:empty("Marcatori non disponibili","Il dataset di questa competizione/stagione non riporta i marcatori."));
node.innerHTML=html;
}
function coperturaPage(){
return heading("Copertura dei dati","Quanto è completo, oggi, ogni archivio collegato: incontri, punteggi, marcatori e formazioni realmente presenti nella fonte. Nessuna copertura dichiarata senza verifica.")
+'<div class="panel"><div class="row wrap"><h3>OpenFootball · stagione '+esc(seasonOf(new Date()).replace("-","/"))+'</h3><button data-load-coverage>Verifica ora</button></div><div id="coverage-content"><p class="muted mini">La verifica interroga i file pubblici OpenFootball (CC0) delle competizioni collegate. Può richiedere qualche secondo.</p></div></div>'
+'<div class="panel" style="margin-top:12px"><h3>Altre fonti</h3><p class="muted mini">Bundesliga via OpenLigaDB (ODbL): sezione dedicata. Calcio dilettantistico italiano: nessun feed automatico autorizzato; archivio locale revisionato manualmente e collegamenti ufficiali LND. Altri sport: nessuna API gratuita con licenza compatibile verificata per risultati; collegamenti alle federazioni nella sezione Multisport.</p></div>';
}
async function loadCoverage(){
const node=$("#coverage-content");if(!node)return;node.innerHTML='<p class="muted">Verifica in corso…</p>';
const season=seasonOf(new Date()),today=localDate(new Date());
const leagues=Object.keys(feedLeagues);
const results=await Promise.all(leagues.map(async l=>{
const f=await getFeed(season,l);
if(f.error)return {l,error:f.error};
const elapsed=f.matches.filter(m=>m.date<=today),scored=elapsed.filter(m=>finalScore(m));
const withScorers=scored.filter(m=>Array.isArray(m.goals1)||Array.isArray(m.goals2)).length;
const withLineups=scored.filter(m=>Array.isArray(m.lineup)&&m.lineup.length).length;
return {l,total:f.matches.length,elapsed:elapsed.length,scored:scored.length,last:scored.at(-1)?.date||"",withScorers,withLineups};
}));
if($("#coverage-content")!==node)return;
node.innerHTML='<div class="table-scroll"><table class="score-table"><thead><tr><th scope="col">Competizione</th><th scope="col">Incontri</th><th scope="col">Disputati*</th><th scope="col">Con punteggio</th><th scope="col">Ultimo punteggio</th><th scope="col">Marcatori</th><th scope="col">Formazioni</th></tr></thead><tbody>'
+results.map(r=>r.error?'<tr><td>'+esc(r.l)+'</td><td colspan="6">'+esc(r.error)+'</td></tr>'
:'<tr><td>'+esc(r.l)+'</td><td>'+r.total+'</td><td>'+r.elapsed+'</td><td>'+r.scored+(r.elapsed?" ("+Math.round(r.scored/r.elapsed*100)+"%)":"")+'</td><td>'+(r.last?esc(dateLabel(r.last)):"—")+'</td><td>'+r.withScorers+'</td><td>'+r.withLineups+'</td></tr>').join("")
+'</tbody></table></div><p class="muted mini">* Data uguale o precedente a oggi secondo il calendario della fonte. Verifica del '+esc(new Date().toLocaleString("it-IT"))+'. I dataset si aggiornano al massimo una volta al giorno e possono restare indietro: non sono dati in diretta.</p>';
}
const federationLinks={
"Calcio":[["FIGC","https://www.figc.it/"],["Lega Nazionale Dilettanti","https://www.lnd.it/"],["Quadro Gare LND","https://gare.lnd.it/"]],
"Tennis":[["FITP","https://www.fitp.it/"],["ATP Tour","https://www.atptour.com/"],["WTA","https://www.wtatennis.com/"],["ITF","https://www.itftennis.com/"]],
"Basket":[["FIP","https://www.fip.it/"],["Lega Basket Serie A","https://www.legabasket.it/"],["FIBA","https://www.fiba.basketball/"]],
"Pallavolo":[["FIPAV","https://www.federvolley.it/"],["Lega Volley","https://www.legavolley.it/"],["FIVB","https://www.fivb.com/"]],
"Formula 1":[["Formula 1","https://www.formula1.com/"],["FIA","https://www.fia.com/"],["ACI Sport","https://www.acisport.it/"]],
"Motociclismo":[["MotoGP","https://www.motogp.com/"],["FIM","https://www.fim-moto.com/"],["Federmoto","https://www.federmoto.it/"]],
"Rugby":[["FIR","https://federugby.it/"],["World Rugby","https://www.world.rugby/"],["Six Nations","https://www.sixnationsrugby.com/"]],
"Ciclismo":[["FCI","https://www.federciclismo.it/"],["UCI","https://www.uci.org/"],["Giro d'Italia","https://www.giroditalia.it/"]],
"Atletica":[["FIDAL","https://www.fidal.it/"],["World Athletics","https://worldathletics.org/"]],
"Nuoto":[["FIN","https://www.federnuoto.it/"],["World Aquatics","https://www.worldaquatics.com/"]],
"Sport paralimpici":[["Comitato Italiano Paralimpico","https://www.comitatoparalimpico.it/"],["International Paralympic Committee","https://www.paralympic.org/"]],
"Hockey":[["FISG · hockey su ghiaccio","https://www.fisg.it/"],["FIH · hockey su prato","https://www.federhockey.it/"]],
"Baseball":[["FIBS · baseball e softball","https://www.fibs.it/"]],
"Football americano":[["FIDAF","https://www.fidaf.org/"]],
"Pallamano":[["FIGH · Federazione Italiana Giuoco Handball","https://www.federhandball.it/"]],
"Pallanuoto":[["FIN · Federazione Italiana Nuoto","https://www.federnuoto.it/"],["World Aquatics","https://www.worldaquatics.com/"]],
"Cricket":[["FCrI · Federazione Cricket Italiana","https://www.cricketitalia.org/"]],
"Tennis tavolo":[["FITeT · Federazione Italiana Tennistavolo","https://www.fitet.org/"]],
"Badminton":[["FIBa · Federazione Italiana Badminton","https://www.badmintonitalia.it/"]],
"Golf":[["FIG · Federazione Italiana Golf","https://www.federgolf.it/"]],
"Boxe":[["FPI · Federazione Pugilistica Italiana","https://www.fpi.it/"]],
"MMA":[["FEDERKOMBAT · kickboxing, muay thai e MMA","https://www.federkombat.it/"]],
"Snooker":[["FIBiS · biliardo sportivo e snooker","https://www.fibis.it/"]],
"Freccette":[["FIGF · Federazione Italiana Gioco Freccette","https://www.figf-italia.it/"]],
"eSport":[["FIES · Federazione Italiana E-Sports (scheda CONI)","https://www.coni.it/it/associazioni-benemerite.html"],["Global Esports Federation","https://www.globalesports.org/about"],["IESF · International Esports Federation","https://iesf.org/"]],
"Altri sport":[["CONI","https://www.coni.it/"],["Dipartimento per lo Sport","https://www.sport.governo.it/"]]
};
const disciplineInfo={
"Calcio":"Il gioco più seguito in Italia: dalla Serie A al calcio di paese, con la piramide completa nella sezione Calcio italiano.",
"Tennis":"Singolare e doppio, terra, cemento ed erba: tornei ATP/WTA e il movimento FITP dai circoli giovanili.",
"Basket":"Serie A, coppe europee e vivai: il basket italiano tra tradizione e nuove generazioni.",
"Pallavolo":"SuperLega e Serie A1 femminile, nazionali ai vertici mondiali e tanta pallavolo giovanile.",
"Formula 1":"Gran Premi, qualifiche e strategie: il Mondiale seguito con fonti ufficiali FIA e Formula 1.",
"Motociclismo":"MotoGP, Moto2 e Moto3: piloti italiani e circuiti storici del motomondiale.",
"Rugby":"Sei Nazioni, United Rugby Championship e movimento FIR dalle scuole di rugby.",
"Ciclismo":"Giro d'Italia, classiche e corse a tappe: la bici tra professionisti e granfondo.",
"Atletica":"Pista, strada e marcia: FIDAL e World Athletics per calendari, record e nazionali.",
"Nuoto":"Vasca, acque libere e tuffi: la FIN e World Aquatics per risultati e convocazioni.",
"Sport paralimpici":"Discipline paralimpiche, classificazioni e atleti azzurri con CIP e IPC.",
"Hockey":"Hockey su ghiaccio e su prato: federazioni FISG e FIH, campionati e nazionali.",
"Baseball":"Baseball e softball FIBS: Serie A, coppe e movimento giovanile.",
"Football americano":"FIDAF: campionato italiano, flag football e nazionali.",
"Pallamano":"FIGH: Serie A, coppe e nazionali azzurre di pallamano.",
"Pallanuoto":"Settebello e Setterosa: campionati FIN e coppe europee.",
"Cricket":"FCrI: il cricket italiano tra campionati nazionali e nazionali azzurre.",
"Tennis tavolo":"FITeT: campionati a squadre, tornei giovanili e nazionali.",
"Badminton":"FIBa: volano, campionati italiani e circuito internazionale BWF tramite federazione.",
"Golf":"FIG: tornei, ranking e movimento dilettantistico italiano.",
"Boxe":"FPI: dilettanti, professionisti e nazionali azzurre di pugilato.",
"MMA":"FEDERKOMBAT: kickboxing, muay thai e MMA con regole e calendari ufficiali.",
"Snooker":"FIBiS: biliardo sportivo e snooker, campionati e ranking italiani.",
"Freccette":"FIGF: freccette steel e soft, campionati e nazionali.",
"eSport":"Competizioni videoludiche organizzate: FIES in Italia, GEF e IESF a livello mondiale.",
"Altri sport":"CONI e Dipartimento per lo Sport: l'elenco completo delle federazioni riconosciute."
};
let multisportQuery="",multisportSort="piazza";
function multisportPage(){
const q=multisportQuery.toLowerCase();
const shown=sports.filter(([icon,name])=>!q||name.toLowerCase().includes(q)||(disciplineInfo[name]||"").toLowerCase().includes(q));
if(multisportSort==="az")shown.sort((a,b)=>a[1].localeCompare(b[1],"it"));
const fontiTotali=Object.values(federationLinks).flat().length;
const cards=shown.map(([icon,name])=>{
const links=federationLinks[name];
return '<article class="panel"><div class="row wrap"><strong><span aria-hidden="true">'+icon+'</span> '+esc(name)+'</strong>'+status(links?"Fonti ufficiali":"In sviluppo",!!links)+'</div><p class="muted mini">'+esc(disciplineInfo[name]||"")+'</p>'
+(links?links.map(([n,u])=>external(u,n)).join(""):'<p class="muted mini">Collegamenti ufficiali in verifica: pubblichiamo solo fonti istituzionali e dataset con licenza chiara.</p>')
+'<div class="row wrap"><button data-room="'+esc(name)+'">Angolo community</button>'+externalLink(newsQuery(name+" sport"),"Notizie")+'</div></article>';
}).join("");
return heading("Multisport","Ogni disciplina con le sue fonti ufficiali. I risultati automatici arrivano solo da fonti con licenza verificata: per gli altri sport, per ora, collegamenti diretti a federazioni e leghe.")
+'<div class="notice">A costo zero e con licenze pulite non esiste oggi un live score multisport riutilizzabile. Preferiamo dirlo chiaramente piuttosto che copiare dati senza permesso.</div>'
+'<div class="panel"><div class="controls"><label>Cerca una disciplina<input id="multisport-search" type="search" value="'+esc(multisportQuery)+'" placeholder="Es. rugby, nuoto, eSport" aria-label="Cerca una disciplina multisport"></label><label>Ordina<select id="multisport-sort">'+[["piazza","Ordine della piazza"],["az","Nome A-Z"]].map(([v,l])=>'<option value="'+v+'" '+(multisportSort===v?"selected":"")+'>'+l+'</option>').join("")+'</select></label></div><button type="button" data-multisport-csv>Esporta fonti ufficiali CSV</button><p class="muted mini" role="status">'+shown.length+' discipline su '+sports.length+' · '+fontiTotali+' collegamenti ufficiali verificati in directory</p></div>'
+(shown.length?'<div class="grid">'+cards+'</div>':empty("Nessuna disciplina trovata","Prova un altro termine: l'elenco completo resta a un clic cancellando la ricerca."));
}
async function wikidataSearch(term,node){
node.innerHTML='<p class="muted mini">Ricerca su Wikidata…</p>';
try{
const url="https://www.wikidata.org/w/api.php?action=wbsearchentities&language=it&uselang=it&format=json&origin=*&limit=6&search="+encodeURIComponent(term);
const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
let data;try{const r=await fetch(url,{signal:controller.signal,credentials:"omit",referrerPolicy:"no-referrer"});if(!r.ok)throw Error();data=await r.json()}finally{clearTimeout(timer)}
const items=Array.isArray(data.search)?data.search:[];
node.innerHTML=items.length?items.map(x=>'<div class="listrow"><div><strong>'+externalLink("https://www.wikidata.org/wiki/"+encodeURIComponent(x.id),x.label||x.id)+'</strong><small>'+esc(x.description||"Descrizione non disponibile")+'</small></div></div>').join("")+'<p class="muted mini">Dati Wikidata, licenza CC0. Verifica sempre l\'entità corretta: omonimie possibili.</p>'
:empty("Nessuna entità trovata","Wikidata non restituisce risultati per questo termine.");
}catch{node.innerHTML=empty("Wikidata non raggiungibile","Riprova più tardi.");}
}
/* ---------- Talenti: storie originali da fonti pubbliche ----------
* Solo fatti sportivi pubblici, testo riassuntivo originale, nessuna foto,
* nessun dato personale o contatto. Molti protagonisti sono minorenni:
* tono rispettoso, nessuna pressione e nessun pronostico sul futuro. */
const talentiStorie=[
["Thomas Bevilacqua","Calcio · Sassuolo Under 15","Attaccante classe 2012 cresciuto nella Virtus Francavilla, dove ha giocato tre stagioni prima del trasferimento definitivo al Sassuolo nell'estate 2026. Nel percorso giovanile ha vinto il premio di miglior attaccante al Trofeo Caroli Hotels Under 13 nel 2024 e il titolo di capocannoniere Under 14 nel febbraio 2026, ha partecipato a due allenamenti con l'Atalanta (3-4 febbraio 2026), alla rappresentativa pugliese Under 15 al Torneo delle Regioni 2026 e a un raduno della Nazionale Under 14. A novembre 2026, con il Sassuolo Under 15, contava 10 gol in 8 gare, nessuno su rigore.",
[["Sprint e Sport","https://www.sprintesport.it/nazionali/2026/11/19/news/10-gol-in-8-gare-e-neanche-un-rigore-il-sassuolo-scopre-un-bomber-che-ha-soltanto-14-anni-765353/"],["Tutto Serie D","https://www.tuttoseried.com/2026/07/18/serie-d-girone-h/virtus-francavilla-tra-addii-e-nuovi-arrivi/"]]],
["Christian Lupo","Calcio · Lecce, portiere classe 2009","Portiere cresciuto nel settore giovanile del Lecce, protagonista con l'Italia Under 17 campione d'Europa nel 2026 e poi campione del mondo di categoria in Qatar. Nel suo 2026 anche il ritiro con la prima squadra giallorossa, i Giochi del Mediterraneo giocati sotto età e il primo contratto da professionista firmato a settembre.",
[["Calcio Lecce","https://www.calciolecce.it/2026/12/14/italia-campione-del-mondo-under-17-il-2026-doro-del-giallorosso-lupo/"]]],
["Giuseppe Cafasso","Calcio · Lecce, difensore classe 2010","Difensore del settore giovanile giallorosso convocato dall'Italia Under 17 per il torneo internazionale di Telki, in Ungheria, nell'agosto 2026, con gare contro Turchia, Arabia Saudita e Ungheria: un altro segnale del lavoro del vivaio salentino.",
[["Calcio Lecce","https://www.calciolecce.it/2026/08/20/non-solo-lupo-ai-giochi-un-altro-giovane-giallorosso-in-nazionale/"]]],
["Francesca Mininni","Pesistica · Angiulli Bari","Cresciuta nella società ginnastica Angiulli di Bari, ha conquistato i titoli italiani Under 15 e Under 17 e nel 2026 il bronzo di slancio (72 kg) ai Campionati europei youth di Pristina, nella categoria 45 kg, chiudendo quarta nel totale con 125 kg.",
[["Federpesistica","https://www.federpesistica.it/europei-youth-e-u15-doppio-podio-azzurro-nella-45-kg-youth-argento-nello-strappo-per-zola-e-bronzo-nello-slancio-per-mininni/"]]],
["Rebecca Mangano","Lotta · Athlon Judo Corato","Campionessa europea Under 15 a Samokov, in Bulgaria, nei 54 kg, e campionessa italiana in due classi di età (Under 15 e Under 17): un oro continentale costruito con il lavoro quotidiano nella sua società di Corato.",
[["FIJLKAM","https://www.fijlkam.it/puglia/lotta/news-lotta/935-mangano-un-oro-continentale-dal-profumo-di-puglia.html"]]],
["Azzurra Giuliani","Basket · da Fasano a Campobasso, classe 2010","Cresciuta nel vivaio del Basket Fasano, ha esordito in Serie A1 con la Magnolia Campobasso e nel novembre 2026 ha segnato i primi punti in EuroCup Women, raccogliendo le congratulazioni del Comitato Regionale FIP Puglia.",
[["Vivere Fasano","https://www.viverefasano.it/2026/11/26/basket-azzurra-giuliani-segna-i-suoi-primi-punti-in-eurocup-women-con-la-magnolia-campobasso/218629/"]]],
["Davide Sorressa","Atletica · marcia, Amatori Acquaviva","Campione italiano Under 18 dei 5000 metri di marcia (21:09.78 a Grosseto) e vicecampione europeo Under 18 a Rieti con il personale di 20:40.16: la marcia pugliese continua a produrre talenti, con l'Amatori Acquaviva in testa al campionato di società giovanile.",
[["PassalaParola","https://passalaparola.net/articolo/atletica-pugliese-nel-weekend-tricolore-gli-allievi-a-imola-per-il-titolo-di-marcia-e-la-difesa-del-trofeo-delle-regioni-i-cadetti-a-casalmaggiore-per-le-prove-multiple_43"]]],
["Achille Giuliani","Karate · Fudoshin Bari","Argento ai Campionati europei e bronzo ai Campionati mondiali giovanili, risultati che lo hanno portato al vertice del ranking mondiale di categoria e al premio di Atleta dell'Anno al Gran Galà FIJLKAM Puglia 2026.",
[["Vivere Andria","https://www.vivereandria.it/2026/12/13/fijlkam-puglia-il-17-dicembre-a-bari-il-gran-gal-2026-una-serata-dedicata-alle-eccellenze-dello-sport-regionale/230122/"]]],
["Marco Reale","Taekwondo · Taras Taekwondo, Taranto","Atleta tarantino della Taras Taekwondo, nel dicembre 2026 ha vinto l'oro alla Olympic Dream Cup – Coppa Italia nella categoria Senior -58 kg cinture nere con i colori della rappresentativa Puglia, dopo il bronzo ai Campionati Italiani e il quinto posto agli Assoluti: un titolo costruito in palestra, seguito dal maestro Lorenzo Reale.",
[["Giornale RossoBlu","https://giornalerossoblu.it/taras-taekwondo-sul-tetto-ditalia-marco-reale-conquista-la-dream-cup-e-si-laurea-campione-ditalia/"],["Taranto Netweek","https://tarantonetweek.it/taranto/taranto-marco-reale-conquista-il-titolo-nazionale-di-taekwondo/"]]],
["Benedetta Pilato","Nuoto · Taranto","La ranista tarantina che ha fatto conoscere Taranto al mondo del nuoto nel 2026 ha vinto l'oro nei 100 rana ai Giochi del Mediterraneo di casa, oltre all'argento nei 50 e al bronzo nei 100 agli Europei di Parigi: la sua storia resta il simbolo dello sport ionico che arriva ai vertici mondiali.",
[["Corriere di Taranto","https://www.corriereditaranto.it/2026/12/31/sport-tarantino-2026-bilancio-giochi-mediterraneo/"]]],
["Andrea Sirena","Ju jitsu · Polisportiva Yawara, Taranto","Protagonista con l'Italia agli Europei 2026 di Heraklion, chiusi al secondo posto nella classifica generale: doppio bronzo Under 21 (maschile e Mix) e argento Under 18, a conferma della scuola tarantina della Polisportiva Yawara e della Dojo Arashi.",
[["Studio 100","https://www.studio100.it/2026/03/26/ju-jitsu-taranto-protagonista-in-europa-a-heraklion-il-team-italia-si-colora-di-rossoblu/"]]],
["Vittoria Paganetti e Ludovica Casalino","Tennis · Puglia","Tra le azzurre premiate dal Comitato FITP Puglia a dicembre 2026: Paganetti oro nel doppio misto ai Giochi del Mediterraneo, Casalino vincitrice del doppio femminile agli Europei Under 16. Due percorsi diversi, stessa radice nei circoli pugliesi.",
[["FITP Puglia","https://www.fitp.it/Siti-regionali/Puglia/News/News/La-Puglia-premia-i-suoi-campioni"]]],
["Martina Cantanna","Ju jitsu · Wushu Club","Un oro e un argento ai Campionati mondiali 2026, oltre all'oro europeo assoluto e a quello Under 16: una stagione da incorniciare, celebrata tra le eccellenze dello sport pugliese al Gran Galà FIJLKAM.",
[["Vivere Andria","https://www.vivereandria.it/2026/12/13/fijlkam-puglia-il-17-dicembre-a-bari-il-gran-gal-2026-una-serata-dedicata-alle-eccellenze-dello-sport-regionale/230122/"]]]
];
let talentiQuery="";
function talentiStorieMarkup(){
const q=talentiQuery.toLocaleLowerCase("it");
const sportOf=tag=>String(tag).split("·")[0].trim();const talentiSports=[...new Set(talentiStorie.map(s=>sportOf(s[1])))].sort((x,y)=>x.localeCompare(y,"it"));const shown=talentiStorie.filter(([name,tag,text])=>(talentiSport==="Tutti"||sportOf(tag)===talentiSport)&&(!q||normText(name+" "+tag+" "+text).includes(normText(talentiQuery))));if(talentiSort==="nome")shown.sort((x,y)=>x[0].localeCompare(y[0],"it"));
return section("Storie di talenti ("+shown.length+" di "+talentiStorie.length+")")
+'<div class="notice">Storie originali riassunte da fonti pubbliche linkate, verificate il 01/01/2027. Solo fatti sportivi: nessuna foto, nessun dato personale. Molti protagonisti sono minorenni: li raccontiamo con rispetto, senza pressioni e senza pronostici sul futuro.</div>'
+'<div class="panel"><div class="controls"><label>Cerca una storia<input id="talenti-search" type="search" value="'+esc(talentiQuery)+'" placeholder="Nome, sport o luogo" aria-label="Cerca nelle storie di talenti"></label><label>Sport<select id="talenti-sport"><option '+(talentiSport==="Tutti"?"selected":"")+'>Tutti</option>'+talentiSports.map(v=>'<option '+(talentiSport===v?"selected":"")+'>'+esc(v)+'</option>').join("")+'</select></label><label>Ordina'+sortOptions("talenti-sort",talentiSort,[["piazza","Ordine della piazza"],["nome","Nome A-Z"]])+'</label><button type="button" data-talenti-csv>Esporta storie CSV</button></div><p class="muted mini" role="status">'+shown.length+' storie su '+talentiStorie.length+'</p></div>'
+(shown.length?'<div class="grid">'+shown.map(([name,tag,text,sources])=>'<article class="panel"><div class="row wrap"><strong>'+esc(name)+'</strong>'+status(tag,true)+'</div><p>'+esc(text)+'</p><p class="mini">Fonti: '+sources.map(([label,url])=>externalLink(url,label)).join(" · ")+'</p></article>').join("")+'</div>':empty("Nessuna storia trovata","Prova un altro nome, sport o luogo: cancella la ricerca per rivedere tutte le storie."));
}
const boardMeta={
annunci:["Annunci e provini","Bozze locali di annunci e provini: restano sul tuo dispositivo, non vengono pubblicate."],
eventi:["Eventi e tornei","Segna tornei e manifestazioni che segui: elenco personale locale."],
talenti:["Talenti e profili","Storie originali di giovani sportivi da fonti pubbliche, più i tuoi appunti locali. Nessun dato personale, nessun contatto."],
mercato:["Mercato sportivo","Appunti locali di mercato. Le notizie ufficiali restano nelle fonti collegate."],
lavoro:["Lavoro e sponsor","Opportunità e collaborazioni da ricordare: elenco personale locale."],
impianti:["Impianti e amatori","Strutture e gruppi amatoriali che conosci: elenco personale locale."]
};
const boardState={q:"",hideExpired:false,sort:"recenti"};
function boardExpired(x){return x.expires&&x.expires<new Date().toISOString().slice(0,10)}
function boardPage(kind){
const [title,desc]=boardMeta[kind],all=saved.boards[kind]||[];
const q=boardState.q.toLowerCase();
const items=all.filter(x=>(!q||(x.title+" "+x.place+" "+x.desc).toLowerCase().includes(q))&&(!boardState.hideExpired||!boardExpired(x)));
if(boardState.sort==="titolo")items.sort((a,b)=>a.title.localeCompare(b.title,"it"));
else if(boardState.sort==="scadenza")items.sort((a,b)=>(a.expires||"9999").localeCompare(b.expires||"9999"));
const expiredCount=all.filter(boardExpired).length;
return heading(title,desc)+(kind==="talenti"?talentiStorieMarkup():"")
+section(kind==="talenti"?"I tuoi appunti locali":"Bacheca locale")
+'<div class="notice">Modalità locale: niente viene inviato o pubblicato. Non inserire dati personali, documenti, recapiti di minori o informazioni di terzi senza consenso. La bacheca pubblica richiederà account, moderazione e informative dedicate.</div>'
+'<div class="panel"><h3>Nuova scheda</h3><form class="board-form" data-board="'+kind+'"><div class="form-grid">'
+'<label>Titolo<input name="title" required maxlength="100"></label><label>Luogo<input name="place" maxlength="80"></label>'
+'<label>Quando<input name="when" maxlength="40" placeholder="Es. sabato ore 15"></label><label>Scadenza scheda<input name="expires" type="date"></label>'
+'<label class="full">Descrizione<textarea name="desc" rows="3" maxlength="600"></textarea></label></div>'
+'<button class="primary">Salva sul dispositivo</button></form></div>'
+section("Le tue schede ("+items.length+(items.length!==all.length?" di "+all.length:"")+")")
+'<div class="row wrap"><label>Cerca nelle schede<input data-board-filter value="'+esc(boardState.q)+'" placeholder="Parola chiave"></label>'
+'<label><input type="checkbox" data-board-hide-expired '+(boardState.hideExpired?"checked":"")+'> Nascondi scadute</label>'
+'<label>Ordina<select data-board-sort>'+[["recenti","Più recenti"],["titolo","Titolo A-Z"],["scadenza","Scadenza più vicina"]].map(([v,l])=>'<option value="'+v+'" '+(boardState.sort===v?"selected":"")+'>'+l+'</option>').join("")+'</select></label></div>'
+'<p class="muted mini" role="status">'+all.length+' schede locali · '+(all.length-expiredCount)+' attive · '+expiredCount+' scadute. Dati solo su questo dispositivo.</p>'
+(items.length?items.map(x=>{const i=all.indexOf(x);return '<article class="panel" style="margin-bottom:10px"><div class="row wrap"><strong>'+esc(x.title)+'</strong>'+(boardExpired(x)?status("SCADUTA"):x.expires?status("Scade "+x.expires.split("-").reverse().join("/"),true):"")+'<button data-board-del="'+kind+'" data-board-index="'+i+'">Elimina</button></div><p class="muted mini">'+esc([x.place,x.when].filter(Boolean).join(" · "))+'</p>'+(x.desc?'<p>'+esc(x.desc)+'</p>':"")+'</article>'}).join("")
:empty("Nessuna scheda","Aggiungi la prima scheda con il modulo qui sopra."))
+'<div class="row wrap">'+(all.length?'<button data-board-export="'+kind+'">Esporta schede JSON</button>':"")
+'<label class="report-file">Importa schede JSON<input type="file" data-board-import="'+kind+'" accept=".json,application/json"></label></div>';
}
function fantaFormationPanel(){
const f=saved.fantaFormation||{module:"4-3-3",captain:"",starters:[]};
const need=f.module.split("-").map(Number),roles=["Difensore","Centrocampista","Attaccante"];
const starters=saved.fanta.filter(x=>f.starters.includes(x.name));
const counts=roles.map(r=>starters.filter(x=>x.role===r).length);
const gk=starters.filter(x=>x.role==="Portiere").length;
return section("Formazione salvata (locale)")
+'<div class="panel"><div class="row wrap"><label>Modulo<select data-fanta-module>'
+["3-4-3","3-5-2","4-3-3","4-4-2","4-5-1","5-3-2"].map(m=>'<option '+(m===f.module?"selected":"")+'>'+m+'</option>').join("")
+'</select></label><span class="muted mini">Titolari '+starters.length+'/11 · Portiere '+gk+'/1 · Difesa '+counts[0]+'/'+need[0]+' · Centrocampo '+counts[1]+'/'+need[1]+' · Attacco '+counts[2]+'/'+need[2]+(f.captain?' · Capitano: <strong>'+esc(f.captain)+'</strong>':"")+'</span></div>'
+(saved.fanta.length?saved.fanta.map(x=>{const st=f.starters.includes(x.name);
return '<div class="listrow"><div><b>'+esc(x.name)+(f.captain===x.name?" ©":"")+'</b><small>'+esc(x.role)+' · '+(st?"Titolare":"Riserva")+'</small></div>'
+'<span class="row wrap"><button type="button" data-fanta-starter="'+esc(x.name)+'">'+(st?"In panchina":"Titolare")+'</button>'
+'<button type="button" data-fanta-captain="'+esc(x.name)+'">Capitano</button></span></div>'}).join("")
:'<p class="muted mini">Aggiungi giocatori alla rosa per schierare la formazione.</p>')
+(saved.fanta.length?'<div class="row wrap"><button type="button" data-fanta-formation-export>Esporta formazione JSON</button></div>':"")
+'</div>';
}
function fantaRoster(){
const items=saved.fanta,total=items.reduce((a,x)=>a+x.cost,0);
const byRole=r=>items.filter(x=>x.role===r);
return fantaFormationPanel()+section("La mia rosa (locale)")
+'<div class="panel"><form id="fanta-player-form"><div class="form-grid"><label>Giocatore<input name="name" required maxlength="60"></label>'
+'<label>Ruolo<select name="role">'+["Portiere","Difensore","Centrocampista","Attaccante"].map(r=>'<option>'+r+'</option>').join("")+'</select></label>'
+'<label>Costo in crediti<input name="cost" type="number" min="0" max="100000" step="1" value="1" required></label><span></span></div>'
+'<button class="primary">Aggiungi alla rosa</button></form>'
+'<p class="muted mini">Inserisci tu nomi e costi della tua lega: nessun listino viene copiato da fonti terze. Dati solo sul dispositivo.</p>'
+'<div class="kpi-grid"><div class="kpi"><strong>'+items.length+'</strong><span>Giocatori in rosa</span></div><div class="kpi"><strong>'+total+'</strong><span>Crediti spesi</span></div><div class="kpi"><strong>'+(items.length?Math.round(total/items.length*10)/10:0)+'</strong><span>Costo medio</span></div></div>'
+(items.length?section("Budget per ruolo")+'<div class="panel" role="img" aria-label="Grafico dei crediti spesi per ruolo">'+["Portiere","Difensore","Centrocampista","Attaccante"].map(r=>{const c=byRole(r).reduce((a,x)=>a+x.cost,0);return '<div class="listrow"><div><strong>'+r+'</strong><small>'+byRole(r).length+' giocatori · '+c+' crediti</small><div style="height:10px;background:#333;border-radius:5px;margin-top:6px"><div style="height:10px;border-radius:5px;background:var(--yellow);width:'+(total?Math.round(c/total*100):0)+'%"></div></div></div><span class="result">'+(total?Math.round(c/total*100):0)+'%</span></div>'}).join("")+'<p class="muted mini">Percentuali calcolate solo dai costi inseriti da te: nessun listino esterno copiato.</p></div>':"")
+["Portiere","Difensore","Centrocampista","Attaccante"].map(r=>'<h3>'+({Portiere:"Portieri",Difensore:"Difensori",Centrocampista:"Centrocampisti",Attaccante:"Attaccanti"}[r])+' ('+byRole(r).length+')</h3>'+(byRole(r).length?byRole(r).map(x=>'<div class="listrow"><div><b>'+esc(x.name)+'</b><small>'+x.cost+' crediti</small></div><button data-fanta-del="'+esc(x.name)+'">Rimuovi</button></div>').join(""):'<p class="muted mini">Nessuno</p>')).join("")
+(items.length?'<div class="row wrap"><button data-fanta-export>Esporta rosa CSV</button><button data-fanta-clear>Svuota rosa</button></div>':"")
+'</div>';
}
function backupPanel(){
const boardsTotal=Object.values(saved.boards||{}).reduce((s,a)=>s+(Array.isArray(a)?a.length:0),0);
const notesTotal=Object.values(saved.notes||{}).reduce((s,a)=>s+(Array.isArray(a)?a.length:0),0);
const summary=[["Squadre preferite",(saved.favorites||[]).length],["Sport preferiti",(saved.sports||[]).length],["Pagelle",(saved.pagelle||[]).length],["Schede bacheche",boardsTotal],["Giocatori fantacalcio",(saved.fanta||[]).length],["Note locali",notesTotal],["Segnalazioni in bozza",typeof reportList!=="undefined"?reportList.length:0]];
return section("Backup e preferenze")
+'<div class="panel"><h3>I tuoi dati locali</h3><p class="muted mini">Preferiti, note, squadre aggiunte, rosa fantacalcio, schede e segnalazioni in bozza vivono solo in questo browser. Esporta un backup prima di cambiare dispositivo o cancellare i dati del browser.</p>'
+'<div class="grid tiles">'+summary.map(([k,v])=>'<div class="tile"><span>'+esc(k)+'</span><strong style="font-size:20px;color:var(--yellow)">'+v+'</strong></div>').join("")+'</div>'
+'<p class="muted mini">Ripristino guidato: 1) esporta il backup JSON qui sotto; 2) sul nuovo dispositivo apri PiazzaSportiva e torna in questa pagina; 3) importa lo stesso file e conferma: i dati locali attuali verranno sostituiti. Il file resta tuo: non viene inviato a nessun server.</p>'
+'<div class="row wrap"><button data-backup-export>Esporta backup JSON</button><label class="report-file">Importa backup<input type="file" id="backup-import" accept=".json,application/json"></label></div>'
+'<h3 style="margin-top:16px">Accessibilità</h3><div class="row wrap"><button data-pref="contrast" aria-pressed="'+saved.prefs.contrast+'">'+(saved.prefs.contrast?"✓ ":"")+'Contrasto elevato</button>'
+'<button data-pref="largeText" aria-pressed="'+saved.prefs.largeText+'">'+(saved.prefs.largeText?"✓ ":"")+'Testo più grande</button></div>'
+'<p class="muted mini">Preferenze salvate sul dispositivo. Il sito rispetta anche l\'impostazione di sistema per la riduzione delle animazioni.</p></div>';
}
function exportBackup(){
downloadJson("piazzasportiva-backup.json",{format:"piazzasportiva-backup-v1",exportedAt:new Date().toISOString(),saved,reports:reportList.map(r=>validateReport(r)).filter(Boolean)});
}
async function importBackup(file){
if(!file||file.size>3000000){alert("File non valido o troppo grande (max 3 MB).");return}
try{
const j=JSON.parse(await file.text());
if(j?.format!=="piazzasportiva-backup-v1"||!j.saved||typeof j.saved!=="object")throw Error();
if(!confirm("Importare il backup? I dati locali attuali verranno sostituiti."))return;
localStorage.setItem(key,JSON.stringify(j.saved));
if(Array.isArray(j.reports))localStorage.setItem(reportKey,JSON.stringify(j.reports.slice(0,2000)));
location.reload();
}catch{alert("Backup non riconosciuto: nessun dato modificato.");}
}
function downloadIcs(m,league){
const dt=m.date.replace(/-/g,"")+"T"+(m.time&&/^\d{2}:\d{2}$/.test(m.time)?m.time.replace(":","")+"00":"150000");
const escIcs=x=>String(x).replace(/\\/g,"\\\\").replace(/;/g,"\\;").replace(/,/g,"\\,").replace(/\n/g," ");
const ics=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//PiazzaSportiva//IT","BEGIN:VEVENT",
"UID:"+Date.now()+"@piazzasportiva","DTSTAMP:"+new Date().toISOString().replace(/[-:]/g,"").split(".")[0]+"Z",
"DTSTART:"+dt,"DURATION:PT2H","SUMMARY:"+escIcs(m.team1+" - "+m.team2),
"DESCRIPTION:"+escIcs((league||"Partita")+" · Orario da fonte aperta: verifica sempre l'orario ufficiale."),
m.ground?"LOCATION:"+escIcs(m.ground):"","END:VEVENT","END:VCALENDAR"].filter(Boolean).join("\r\n");
const url=URL.createObjectURL(new Blob([ics],{type:"text/calendar"})),a=document.createElement("a");
a.href=url;a.download="partita-piazzasportiva.ics";document.body.appendChild(a);a.click();a.remove();
setTimeout(()=>URL.revokeObjectURL(url),2000);
}
let deferredInstall=null;
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInstall=e;const b=$("#install-btn");if(b)b.hidden=false});
document.addEventListener("click",async e=>{
if(e.target.id==="install-btn"&&deferredInstall){deferredInstall.prompt();await deferredInstall.userChoice;deferredInstall=null;e.target.hidden=true}
});
if("serviceWorker" in navigator&&location.protocol.startsWith("http")){
window.addEventListener("load",async()=>{
try{
const reg=await navigator.serviceWorker.register("sw.js?v=2.1.12",{updateViaCache:"none"});
reg.update().catch(()=>{});
let reloading=false;
navigator.serviceWorker.addEventListener("controllerchange",()=>{
if(reloading||!navigator.serviceWorker.controller)return;
reloading=true;
const bar=document.createElement("div");
bar.className="notice";bar.setAttribute("role","status");
bar.innerHTML='Nuova versione di PiazzaSportiva disponibile. <button type="button" id="sw-reload">Aggiorna ora</button>';
document.body.prepend(bar);
bar.querySelector("#sw-reload").addEventListener("click",()=>location.reload());
});
}catch{}
});
}
let pagelleTeamFilter="";
let pagelleQuery="";
function pagellePage(){
const allItems=Array.isArray(saved.pagelle)?saved.pagelle:[];
const teams=[...new Set(allItems.map(x=>x.team).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"it"));
if(pagelleTeamFilter&&!teams.includes(pagelleTeamFilter))pagelleTeamFilter="";
const items=allItems.filter(x=>(!pagelleTeamFilter||x.team===pagelleTeamFilter)&&(!pagelleQuery||(x.player+" "+(x.team||"")+" "+(x.match||"")).toLocaleLowerCase("it").includes(pagelleQuery.toLocaleLowerCase("it"))));
const byPlayer=new Map();
for(const x of items){const k=x.player.toLocaleLowerCase("it");const cur=byPlayer.get(k)||{player:x.player,team:x.team,n:0,sum:0,best:0};cur.n++;cur.sum+=x.vote;cur.best=Math.max(cur.best,x.vote);byPlayer.set(k,cur)}
const averages=[...byPlayer.values()].sort(pagelleSort==="nome"?(a,b)=>a.player.localeCompare(b.player,"it"):pagelleSort==="voti"?(a,b)=>b.n-a.n||(b.sum/b.n)-(a.sum/a.n):(a,b)=>(b.sum/b.n)-(a.sum/a.n)||b.n-a.n);
return heading("Pagelle dei tifosi","Dai i tuoi voti ai protagonisti delle partite che segui e costruisci le tue medie personali. Tutto resta su questo dispositivo: nessuna classifica pubblica, nessun voto di altri utenti.")
+'<div class="panel"><h3>Scala dei voti consigliata</h3><p class="muted mini"><strong>10</strong> prestazione storica · <strong>8–9</strong> eccellente · <strong>7</strong> molto buona · <strong>6</strong> sufficiente · <strong>5</strong> sotto tono · <strong>4 o meno</strong> molto negativa. Mezzi voti ammessi. Scala originale orientativa: il voto resta una tua opinione sulla prestazione, mai sulla persona.</p></div>'
+'<div class="notice">Regole della piazza: vota le prestazioni sportive di atleti maggiorenni e personaggi pubblici, senza insulti, discriminazioni o dati personali. I voti sono opinioni tue, non valutazioni ufficiali.</div>'
+(allItems.length?'<div class="grid tiles">'+[["Pagelle salvate",allItems.length],["Media dei tuoi voti",fmt(allItems.reduce((a,x)=>a+x.vote,0)/allItems.length)],["Voto più alto",fmt(Math.max(...allItems.map(x=>x.vote)))],["Squadre seguite nelle pagelle",teams.length]].map(([k,v])=>'<div class="tile"><span>'+esc(k)+'</span><strong style="font-size:20px;color:var(--yellow)">'+esc(String(v))+'</strong></div>').join("")+'</div>':"")
+'<div class="panel"><div class="controls"><label>Cerca nelle pagelle<input id="pagelle-search" type="search" value="'+esc(pagelleQuery)+'" placeholder="Atleta, squadra o evento" aria-label="Cerca nelle pagelle"></label><label>Classifica per'+sortOptions("pagelle-sort",pagelleSort,[["media","Media voto"],["voti","Numero voti"],["nome","Nome A-Z"]])+'</label><button type="button" data-pagelle-csv>Esporta pagelle CSV</button></div><p class="muted mini" role="status">'+items.length+' pagelle mostrate su '+allItems.length+'</p></div>'
+'<div class="panel"><h3>Nuova pagella</h3><form id="pagelle-form"><div class="form-grid">'
+'<label>Giocatore o atleta<input name="player" required maxlength="60" placeholder="Es. Nome Cognome"></label>'
+'<label>Squadra (facoltativa)<input name="team" maxlength="60"></label>'
+'<label>Partita o evento<input name="match" maxlength="80" placeholder="Es. Casa – Ospiti, 12/01/2027"></label>'
+'<label>Voto (0–10, mezzi voti ammessi)<input name="vote" type="number" min="0" max="10" step="0.5" value="6" required></label>'
+'<label class="full">Nota breve (facoltativa)<input name="note" maxlength="200" placeholder="Cosa ti ha colpito della prestazione?"></label></div>'
+'<button class="primary">Salva pagella sul dispositivo</button></form></div>'
+(teams.length?'<div class="panel" style="margin-top:12px"><label>Filtra per squadra<select id="pagelle-team-filter"><option value="">Tutte le squadre</option>'+teams.map(t=>'<option value="'+esc(t)+'"'+(t===pagelleTeamFilter?" selected":"")+'>'+esc(t)+'</option>').join("")+'</select></label></div>':"")
+section("Classifica personale per media ("+averages.length+" atleti)")
+(averages.length?'<div class="panel" role="img" aria-label="Grafico delle medie personali dei primi '+Math.min(10,averages.length)+' atleti">'+averages.slice(0,10).map((a,i)=>'<div class="listrow"><div><strong>'+(i+1)+'. '+esc(a.player)+'</strong><small>'+esc(a.team||"Squadra non indicata")+' · '+a.n+' voti</small><div style="height:10px;background:#333;border-radius:5px;margin-top:6px"><div style="height:10px;border-radius:5px;background:var(--yellow);width:'+Math.round(a.sum/a.n*10)+'%"></div></div></div><span class="result">'+fmt(a.sum/a.n)+'</span></div>').join("")+'</div>':"")
+(averages.length?'<div class="table-scroll"><table class="score-table"><thead><tr><th scope="col">Atleta</th><th scope="col">Squadra</th><th scope="col">Voti</th><th scope="col">Media</th><th scope="col">Voto migliore</th></tr></thead><tbody>'
+averages.map(a=>'<tr><td>'+esc(a.player)+'</td><td>'+esc(a.team||"—")+'</td><td>'+a.n+'</td><td>'+fmt(a.sum/a.n)+'</td><td>'+fmt(a.best)+'</td></tr>').join("")
+'</tbody></table></div><p class="muted mini">Medie calcolate solo dai tuoi voti salvati in locale.</p>'
:empty("Nessuna pagella ancora","Salva la prima pagella con il modulo qui sopra: qui vedrai le medie personali per atleta.","★"))
+section("Ultime pagelle ("+items.length+")")
+(items.length?items.slice(0,50).map((x,i)=>'<article class="panel" style="margin-bottom:10px"><div class="row wrap"><strong>'+esc(x.player)+(x.team?' · '+esc(x.team):"")+'</strong><span class="result" aria-label="Voto '+esc(fmt(x.vote))+' su 10">'+esc(fmt(x.vote))+'</span></div>'
+'<p class="muted mini">'+esc(x.match||"Evento non indicato")+(x.date?' · salvata il '+esc(x.date):"")+'</p>'
+(x.note?'<p>'+esc(x.note)+'</p>':"")
+'<button data-pagella-del="'+i+'">Elimina</button></article>').join("")
+(items.length>50?'<p class="muted mini">Mostrate le 50 pagelle più recenti su '+items.length+'.</p>':"")
+'<div class="row wrap"><button data-pagelle-export>Esporta pagelle JSON</button><button data-pagelle-clear>Svuota tutte le pagelle</button></div>'
:'<p class="muted">Le pagelle salvate appariranno qui, dalla più recente.</p>');
}
let mediaQuery="",mediaType="Tutti";
function mediaPage(){
const channels=[
["RaiPlay Sport","https://www.raiplay.it/sport","Sezione sportiva ufficiale RaiPlay: dirette, repliche e raccolte secondo i diritti Rai.", "Streaming"],
["Rai Sport","https://www.raisport.rai.it/","TV e streaming del servizio pubblico: eventi, dirette e approfondimenti secondo i diritti Rai.", "TV e streaming"],
["Sky Sport","https://sport.sky.it/","Canali e piattaforma Sky: calcio, motori, tennis e altri sport secondo i diritti acquistati.", "TV e streaming"],
["SportMediaset","https://www.sportmediaset.mediaset.it/","Sport in chiaro e su Infinity: notizie, video e dirette secondo palinsesto Mediaset.", "TV e streaming"],
["Sportitalia","https://www.sportitalia.it/","Canale sportivo in chiaro: calcio e discipline varie secondo palinsesto.", "TV e streaming"],
["CONI","https://www.coni.it/","Comunicati, eventi e iniziative dello sport italiano e delle federazioni.", "Istituzioni"],
["Dipartimento per lo Sport","https://www.sport.governo.it/","Istituzioni: politiche sportive, bandi e iniziative pubbliche.", "Istituzioni"]];
const mq=mediaQuery.toLowerCase(),shownChannels=channels.filter(([n,u,d,t])=>(mediaType==="Tutti"||t===mediaType)&&(!mq||(n+" "+d+" "+t).toLowerCase().includes(mq)));
return heading("TV, video e podcast","Dove guardare e ascoltare lo sport in modo ufficiale. PiazzaSportiva non incorpora stream né ripubblica contenuti: ti colleghiamo alle fonti che detengono i diritti.")
+'<div class="notice">I diritti TV cambiano per competizione e stagione: prima di un evento verifica sempre palinsesto e piattaforma ufficiale. Nessun collegamento a stream non autorizzati.</div>'
+section("Canali e piattaforme ufficiali")
+'<div class="panel"><div class="controls"><label>Cerca un canale<input id="media-search" type="search" value="'+esc(mediaQuery)+'" placeholder="Es. Rai, streaming, istituzioni" aria-label="Cerca un canale ufficiale"></label><label>Tipo<select id="media-type">'+["Tutti","Streaming","TV e streaming","Istituzioni"].map(t=>'<option '+(t===mediaType?"selected":"")+'>'+t+'</option>').join("")+'</select></label></div><p class="muted mini" role="status">'+shownChannels.length+' fonti ufficiali su '+channels.length+'</p></div>'
+(shownChannels.length?'<div class="grid">'+shownChannels.map(([n,u,d,t])=>'<article class="panel"><div class="row wrap"><strong>'+externalLink(u,n)+'</strong>'+status(t,true)+'</div><p class="muted mini">'+esc(d)+'</p></article>').join("")+'</div>':empty("Nessuna fonte trovata","Prova un altro termine o azzera il filtro tipo: restano solo fonti ufficiali."))
+section("Come scegliere dove guardare")
+'<div class="grid"><article class="panel"><h3>Controlla i diritti</h3><p class="muted mini">La stessa competizione può cambiare piattaforma a ogni stagione: verifica sul sito ufficiale della lega o della federazione chi detiene i diritti.</p></article><article class="panel"><h3>Diffida degli stream gratuiti non ufficiali</h3><p class="muted mini">Se un sito promette tutto gratis senza essere il detentore dei diritti, rischi malware e violazioni: PiazzaSportiva collega solo fonti autorizzate.</p></article><article class="panel"><h3>Giovanili e minori</h3><p class="muted mini">Per campionati giovanili e dilettantistici cerca i canali ufficiali di federazioni e società, rispettando le regole di tutela dei minori.</p></article></div>'
+section("Cerca cosa c’è in onda")
+'<div class="panel"><p class="muted mini">La ricerca si apre sul motore esterno solo al clic: nessun dato viene scaricato o ripubblicato da PiazzaSportiva.</p><div class="row wrap">'
+externalLink(newsQuery("sport in tv oggi palinsesto"),"Palinsesto sportivo di oggi")
+externalLink(newsQuery("podcast sport italiano"),"Podcast sportivi italiani")
+externalLink(newsQuery("diretta streaming ufficiale federazione sport"),"Streaming ufficiali delle federazioni")
+'</div></div>'
+section("Video delle federazioni")
+'<p class="muted">Molte federazioni trasmettono in diretta campionati minori e giovanili sui propri canali ufficiali: parti dalla directory Multisport e segui i collegamenti della disciplina che ti interessa.</p>'
+'<div class="grid tiles">'+tile("multisport","Multisport","Federazioni e fonti ufficiali","◎")+tile("notizie","Notizie","Testate e fonti da consultare","▤")+tile("community","Community","Angoli tematici per disciplina","☏")+'</div>';
}
function storiaPage(){
const seasons=italySeasons().slice(0,8);
return heading("Storia e record","La memoria dello sport si costruisce su archivi verificabili: qui trovi le stagioni già consultabili da fonti aperte e le schede enciclopediche libere, senza record inventati.")
+section("Archivi stagionali consultabili")
+'<div class="panel"><p class="muted mini">Calendari, risultati, classifiche calcolate e marcatori dagli archivi OpenFootball (CC0), dove la copertura lo consente. La completezza di ogni archivio è dichiarata nella pagina Copertura dati.</p><div class="row wrap">'
+seasons.map(s=>'<a class="badge" href="#calcio-italiano?cat=Serie%20A&amp;stagione='+esc(s)+'&amp;vista=Risultati">Serie A '+esc(s.replace("-","/"))+'</a>').join("")
+'</div><div class="row wrap" style="margin-top:10px"><a href="#confronto">Testa a testa e marcatori →</a><a href="#copertura">Copertura degli archivi →</a><a href="#europa">Bundesliga storica OpenLigaDB →</a></div></div>'
+section("Schede enciclopediche libere (Wikidata, CC0)")
+'<div class="panel"><form id="storia-wikidata-form"><div class="controls"><label>Cerca squadra, atleta o competizione<input name="term" required maxlength="80" placeholder="Es. nome di una squadra storica"></label><button class="primary">Cerca su Wikidata</button></div></form>'
+'<div id="storia-wikidata-result"><p class="muted mini">La ricerca parte solo al clic, su dati strutturati con licenza CC0. Possibili omonimie: verifica sempre l’entità prima di citare un dato.</p></div></div>'
+section("Musei e archivi ufficiali")
+'<div class="panel"><p class="muted mini">Per la storia olimpica e i record ufficiali rimandiamo alle istituzioni che li custodiscono, senza copiarne contenuti.</p><div class="row wrap">'
+externalLink("https://www.olympics.com/","Olympics.com — Comitato Olimpico Internazionale")
+externalLink("https://www.coni.it/","CONI — sport italiano")
+'</div></div>'
+section("Percorso di verifica storica")
+'<div class="panel"><ol><li><strong>Parti dalla fonte primaria:</strong> archivio della lega, federazione o dataset aperto con licenza dichiarata.</li><li><strong>Controlla stagione e copertura:</strong> un archivio parziale non va presentato come completo.</li><li><strong>Confronta le omonimie:</strong> squadre e atleti con nomi simili vanno distinti prima di citare un dato.</li><li><strong>Riporta fonte e data:</strong> ogni record pubblicato deve poter essere riverificato da chi legge.</li></ol></div>'
+section("Come leggiamo i record")
+'<div class="grid">'
+'<article class="panel"><h3>Fonti prima dei numeri</h3><p class="muted mini">Un record senza fonte e data di verifica non viene pubblicato. Albi d’oro e primati ufficiali restano competenza di federazioni e leghe: li colleghiamo, non li copiamo.</p></article>'
+'<article class="panel"><h3>Derby e rivalità</h3><p class="muted mini">Per i confronti tra due squadre usiamo solo le partite presenti negli archivi aperti: il testa a testa stagionale è nella sezione Confronto, con copertura dichiarata.</p></article>'
+'<article class="panel"><h3>Regolamenti</h3><p class="muted mini">Regole di gioco e regolamenti federali si consultano sui siti ufficiali delle federazioni, sempre aggiornati: li trovi nella directory Multisport.</p></article>'
+'<article class="panel"><h3>Memoria locale</h3><p class="muted mini">La storia del calcio di paese vive nei comunicati dei comitati e negli archivi delle società: le segnalazioni revisionate alimentano l’archivio locale di PiazzaSportiva.</p></article>'
+'</div>'
+'<div class="grid tiles">'+tile("quiz","Quiz sportivi","Metti alla prova la memoria","?")+tile("segnalazioni","Segnala risultato","Contribuisci all’archivio locale","✎")+tile("fonti","Fonti dei dati","Licenze e trasparenza","≡")+'</div>';
}
function inclusionePage(){
return heading("Sport inclusivo","Lo sport è di tutti, nessuno escluso: discipline paralimpiche, sport femminile e giovanile, e un sito accessibile. Qui trovi i collegamenti ufficiali e gli strumenti per personalizzare la lettura.")
+section("Accessibilità di PiazzaSportiva")
+'<div class="panel"><p class="muted mini">Preferenze salvate solo sul tuo dispositivo. Il sito rispetta anche l’impostazione di sistema per la riduzione delle animazioni ed è navigabile da tastiera.</p><div class="row wrap">'
+'<button data-pref="contrast" aria-pressed="'+saved.prefs.contrast+'">'+(saved.prefs.contrast?"✓ ":"")+'Contrasto elevato</button>'
+'<button data-pref="largeText" aria-pressed="'+!!saved.prefs.largeText+'">'+(saved.prefs.largeText?"✓ ":"")+'Testo più grande</button>'
+'<button data-pref="reduceMotion" aria-pressed="'+!!saved.prefs.reduceMotion+'">'+(saved.prefs.reduceMotion?"✓ ":"")+'Riduci animazioni</button>'
+'<button data-pref="roomyText" aria-pressed="'+!!saved.prefs.roomyText+'">'+(saved.prefs.roomyText?"✓ ":"")+'Spaziatura ampia</button>'
+'</div><p class="muted mini">Hai trovato una barriera di accessibilità? Annotala qui sotto in locale: prima del lancio pubblico raccoglieremo le segnalazioni con un contatto dedicato.</p></div>'
+section("Navigazione da tastiera")
+'<div class="panel"><ul><li><strong>/</strong> — vai alla ricerca globale.</li><li><strong>Alt+H</strong> — Home · <strong>Alt+G</strong> — Le mie giocate · <strong>Alt+Q</strong> — Quiz · <strong>Alt+S</strong> — Squadre · <strong>Alt+M</strong> — Multisport · <strong>Alt+T</strong> — Talenti · <strong>Alt+A</strong> — Risultati aggiornati.</li><li><strong>Tab / Maiusc+Tab</strong> — scorri collegamenti e controlli; il focus è sempre visibile.</li><li><strong>Salta al contenuto</strong> — primo collegamento a inizio pagina per saltare la navigazione.</li></ul><p class="muted mini">Le scorciatoie non si attivano mentre scrivi in un campo di testo.</p></div>'
+section("Collegamenti ufficiali")
+'<div class="grid">'
+'<article class="panel"><div class="row wrap"><strong>'+externalLink("https://www.comitatoparalimpico.it/","Comitato Italiano Paralimpico")+'</strong>'+status("Ufficiale",true)+'</div><p class="muted mini">Sport paralimpico in Italia: federazioni, eventi e iniziative di inclusione.</p></article>'
+'<article class="panel"><div class="row wrap"><strong>'+externalLink("https://www.paralympic.org/","International Paralympic Committee")+'</strong>'+status("Ufficiale",true)+'</div><p class="muted mini">Giochi Paralimpici, classificazioni e discipline a livello mondiale.</p></article>'
+'<article class="panel"><div class="row wrap"><strong>'+externalLink("https://www.coni.it/","CONI")+'</strong>'+status("Ufficiale",true)+'</div><p class="muted mini">Federazioni sportive nazionali, sport giovanile e iniziative per la pratica di base.</p></article>'
+'<article class="panel"><div class="row wrap"><strong>'+externalLink("https://specialolympics.it/","Special Olympics Italia")+'</strong>'+status("Ufficiale",true)+'</div><p class="muted mini">Sport e inclusione per atlete e atleti con disabilità intellettiva: team locali, scuola e volontariato.</p></article>'
+'<article class="panel"><div class="row wrap"><strong>'+externalLink("https://www.figc.it/","FIGC")+'</strong>'+status("Ufficiale",true)+'</div><p class="muted mini">Calcio femminile, giovanile e attività di base della federazione calcistica.</p></article>'
+'</div>'
+section("Domande da fare a una società")
+'<div class="panel"><ul><li>L\u2019impianto e gli spogliatoi sono accessibili? A chi posso chiedere prima di venire?</li><li>Esistono percorsi per principianti, sport femminile, giovanile o paralimpico?</li><li>Quali sono costi, agevolazioni e regole di tutela dei minori?</li><li>Chi è il referente per segnalazioni su discriminazioni o barriere?</li></ul><p class="muted mini">Domande originali di PiazzaSportiva per orientarsi: le risposte ufficiali spettano a società e federazioni.</p></div>'
+section("Checklist inclusiva per società e organizzatori")
+'<div class="panel"><ul>'
+'<li>Impianto raggiungibile senza barriere e spogliatoi accessibili, dichiarati in anticipo.</li>'
+'<li>Orari e costi trasparenti, con agevolazioni per giovani e famiglie in difficoltà.</li>'
+'<li>Comunicazioni leggibili: testo chiaro, contrasto adeguato, alternative testuali alle immagini.</li>'
+'<li>Regole contro discriminazioni e molestie, con un referente riconoscibile.</li>'
+'<li>Tutela dei minori: adulti formati, consenso dei genitori per foto e dati, niente contatti privati.</li>'
+'<li>Accoglienza di atlete e atleti di ogni livello, con percorsi non solo agonistici.</li>'
+'</ul><p class="muted mini">Checklist originale di PiazzaSportiva, a carattere orientativo: per gli obblighi ufficiali valgono norme e regolamenti federali.</p></div>'
+noteBox("inclusione");
}
document.addEventListener("submit",e=>{
const f=e.target;
if(f.id==="pagelle-form"){e.preventDefault();const fd=new FormData(f);
const player=String(fd.get("player")||"").trim().slice(0,60),vote=Number(fd.get("vote"));
if(!player||!Number.isFinite(vote)||vote<0||vote>10)return;
if(!Array.isArray(saved.pagelle))saved.pagelle=[];
saved.pagelle.unshift({player,team:String(fd.get("team")||"").trim().slice(0,60),match:String(fd.get("match")||"").trim().slice(0,80),vote:Math.round(vote*2)/2,note:String(fd.get("note")||"").trim().slice(0,200),date:new Date().toLocaleDateString("it-IT")});
saved.pagelle=saved.pagelle.slice(0,500);persist();render();return}
if(f.id==="storia-wikidata-form"){e.preventDefault();const term=String(new FormData(f).get("term")||"").trim().slice(0,80);const node=$("#storia-wikidata-result");if(term&&node)wikidataSearch(term,node)}
});
document.addEventListener("click",e=>{
const del=e.target.closest("[data-pagella-del]"),exp=e.target.closest("[data-pagelle-export]"),clr=e.target.closest("[data-pagelle-clear]");
if(del){if(confirm("Eliminare questa pagella locale?")){saved.pagelle.splice(Number(del.dataset.pagellaDel),1);persist();render()}return}
if(exp){downloadJson("piazzasportiva-pagelle.json",{format:"piazzasportiva-pagelle-v1",items:saved.pagelle||[]});return}
if(clr&&confirm("Svuotare tutte le pagelle locali?")){saved.pagelle=[];persist();render()}
});
/* ---------- Risultati aggiornati (football-data.org, piano gratuito) ----------
* Dati RITARDATI, mai in diretta. La chiave API sta solo lato server nella
* Pages Function /api/football (secret FOOTBALL_DATA_TOKEN): qui non c'è
* nessuna chiave e nessun logo di club. Attribuzione obbligatoria in pagina. */
const fdCompetitions=[["SA","Serie A"],["PL","Premier League"],["PD","La Liga"],["BL1","Bundesliga"],["FL1","Ligue 1"],["CL","Champions League"],["ELC","Championship"],["DED","Eredivisie"],["PPL","Primeira Liga"],["BSA","Brasileirão Série A"],["WC","Coppa del Mondo"],["EC","Campionato Europeo"]];
const fdState={competition:"SA",tab:"partite"};
const fdCache=new Map();
const FD_ATTRIBUTION="Football data provided by the Football-Data.org API";
function aggiornatiPage(){
return heading("Risultati aggiornati","Partite, classifica e marcatori di 12 competizioni da football-data.org. Attenzione: nel piano gratuito i punteggi sono ritardati, non in diretta.")
+liveSources()+'<div class="panel" style="margin-top:12px"><div class="notice mini"><strong>Punteggi ritardati, non in diretta.</strong> Il piano gratuito di football-data.org aggiorna risultati e calendari con ritardo; per il live servirebbe un piano a pagamento. Nessun logo di club viene mostrato.</div>'
+'<div class="controls"><label>Competizione<select id="fd-competition">'+fdCompetitions.map(([code,name])=>'<option value="'+code+'" '+(code===fdState.competition?"selected":"")+'>'+esc(name)+'</option>').join("")+'</select></label>'
+'<div class="row wrap" role="group" aria-label="Vista">'+[["partite","Partite"],["classifica","Classifica"],["marcatori","Marcatori"]].map(([id,label])=>'<button type="button" class="'+(fdState.tab===id?"primary":"ghost")+'" data-fd-tab="'+id+'" aria-pressed="'+(fdState.tab===id)+'">'+label+'</button>').join("")+'</div></div>'
+'<div id="fd-feed"><p class="muted" role="status">Caricamento…</p></div>'
+'<p class="muted mini">'+FD_ATTRIBUTION+'. Dati ritardati (piano gratuito), cache condivisa di 10 minuti. <a href="https://www.football-data.org/" target="_blank" rel="noopener noreferrer">football-data.org ↗</a> · <a href="#fonti">Fonti e licenze</a></p></div>'+liveOptionsPanel();
}
function fdDateTime(iso){
const d=new Date(iso);if(isNaN(d))return "Data non indicata";
return d.toLocaleDateString("it-IT",{day:"2-digit",month:"2-digit",year:"numeric"})+" · "+d.toLocaleTimeString("it-IT",{hour:"2-digit",minute:"2-digit"});
}
const fdStatusLabels={FINISHED:"Terminata",TIMED:"In programma",SCHEDULED:"In programma",IN_PLAY:"In corso (dato ritardato)",PAUSED:"Intervallo (dato ritardato)",POSTPONED:"Rinviata",SUSPENDED:"Sospesa",CANCELLED:"Annullata",AWARDED:"Assegnata a tavolino"};
function fdMatchRow(m){
const ft=m.score?.fullTime||{},ht=m.score?.halfTime||{};
const played=Number.isInteger(ft.home)&&Number.isInteger(ft.away);
const half=Number.isInteger(ht.home)&&Number.isInteger(ht.away)?" ("+ht.home+"-"+ht.away+" p.t.)":"";
return '<div class="listrow"><div><strong>'+esc(m.homeTeam)+' – '+esc(m.awayTeam)+'</strong><small>'+esc(fdDateTime(m.utcDate))+(m.matchday?" · Giornata "+m.matchday:"")+" · "+esc(fdStatusLabels[m.status]||m.status||"Stato non indicato")+'</small></div><strong>'+(played?ft.home+" : "+ft.away+half:"—")+'</strong></div>';
}
function fdMatchesMarkup(data){
const matches=Array.isArray(data?.matches)?data.matches:[];
if(!matches.length)return empty("Nessuna partita","La fonte non riporta partite per questa competizione in questo momento (stagione non iniziata o conclusa).");
const finished=matches.filter(m=>m.status==="FINISHED"||Number.isInteger(m.score?.fullTime?.home));
const upcoming=matches.filter(m=>!finished.includes(m));
let html="";
if(finished.length)html+=section("Ultimi risultati registrati")+'<div>'+finished.slice(-10).reverse().map(fdMatchRow).join("")+'</div>';
if(upcoming.length)html+=section("Prossime partite")+'<div>'+upcoming.slice(0,10).map(fdMatchRow).join("")+'</div>';
return html||empty("Nessuna partita","La fonte non riporta partite per questa competizione.");
}
function fdStandingsMarkup(data){
const groups=(Array.isArray(data?.standings)?data.standings:[]).filter(g=>Array.isArray(g.table)&&g.table.length);
if(!groups.length)return empty("Classifica non disponibile","La fonte non riporta una classifica per questa competizione (torneo a eliminazione o stagione non iniziata).");
return groups.map(g=>{
const title=g.group?esc(g.group):(g.type==="TOTAL"?"Classifica":esc(g.type||"Classifica"));
const rows=g.table.map(r=>'<tr><td>'+(r.position??"—")+'</td><td>'+esc(r.team)+'</td>'+[r.played,r.won,r.draw,r.lost,r.goalsFor,r.goalsAgainst,r.goalDifference,r.points].map(v=>'<td>'+(v??"—")+'</td>').join("")+'<td>'+esc(r.form||"—")+'</td></tr>').join("");
return section(title)+'<div class="table-scroll"><table class="score-table"><thead><tr>'+["#","Squadra","G","V","N","P","GF","GS","DR","Pt","Forma"].map(h=>'<th scope="col">'+h+'</th>').join("")+'</tr></thead><tbody>'+rows+'</tbody></table></div>';
}).join("");
}
function fdScorersMarkup(data){
const scorers=Array.isArray(data?.scorers)?data.scorers:[];
if(!scorers.length)return empty("Marcatori non disponibili","La fonte non riporta marcatori per questa competizione nel piano gratuito, oppure la stagione non è iniziata.");
const rows=scorers.slice(0,20).map((s,i)=>'<tr><td>'+(i+1)+'</td><td>'+esc(s.player)+'</td><td>'+esc(s.team)+'</td><td>'+(s.goals??"—")+'</td><td>'+(s.assists??"—")+'</td><td>'+(s.penalties??"—")+'</td></tr>').join("");
return section("Classifica marcatori")+'<div class="table-scroll"><table class="score-table"><thead><tr>'+["#","Giocatore","Squadra","Gol","Assist","Rigori"].map(h=>'<th scope="col">'+h+'</th>').join("")+'</tr></thead><tbody>'+rows+'</tbody></table></div>';
}
function fdNotConfiguredMarkup(){
return empty("Attivazione in attesa","Questa sezione è pronta, ma la chiave gratuita football-data.org non è ancora stata impostata lato server su Cloudflare Pages (secret FOOTBALL_DATA_TOKEN). Appena il gestore la attiva, qui compariranno partite, classifica e marcatori con punteggi ritardati.")
+'<p class="muted mini">Nel frattempo puoi consultare gli archivi OpenFootball e OpenLigaDB nelle altre sezioni. '+FD_ATTRIBUTION+'.</p>';
}
async function fdFetch(resource){
const key=fdState.competition+"/"+resource;
const cached=fdCache.get(key);
if(cached&&Date.now()-cached.at<600000)return cached.data;
const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
let response,data;
try{
response=await fetch("/api/football?competition="+encodeURIComponent(fdState.competition)+"&resource="+resource,{signal:controller.signal,credentials:"same-origin"});
data=await response.json().catch(()=>null);
}finally{clearTimeout(timer)}
if(!data||typeof data!=="object")throw Error("Risposta non valida dal server.");
if(response.ok&&data.ok)fdCache.set(key,{at:Date.now(),data});
return {...data,_status:response.status};
}
async function loadAggiornati(){
const el=$("#fd-feed");if(!el)return;
const competition=fdState.competition,tab=fdState.tab;
const resource=tab==="classifica"?"standings":tab==="marcatori"?"scorers":"matches";
el.innerHTML='<p class="muted" role="status">Caricamento dati ritardati…</p>';
try{
const data=await fdFetch(resource);
if($("#fd-feed")!==el||fdState.competition!==competition||fdState.tab!==tab)return;
if(data.error==="not_configured"){el.innerHTML=fdNotConfiguredMarkup();return}
if(!data.ok){
el.innerHTML=empty("Dati non disponibili",data.message||"La fonte non ha risposto.")+'<p><button type="button" data-retry-fd>Riprova</button></p>';
return;
}
const updated=data.fetchedAt?'<p class="muted mini">Ultimo aggiornamento dalla fonte: '+esc(fdDateTime(data.fetchedAt))+' · punteggi ritardati, non in diretta.</p>':"";
el.innerHTML=updated+(resource==="matches"?fdMatchesMarkup(data):resource==="standings"?fdStandingsMarkup(data):fdScorersMarkup(data));
}catch{
if($("#fd-feed")===el)el.innerHTML=empty("Fonte non raggiungibile","Non è stato possibile contattare il servizio risultati aggiornati. Riprova più tardi.")+'<p><button type="button" data-retry-fd>Riprova</button></p>';
}
}
/* ---------- Le mie giocate (registro personale del gestore) ----------
* Dati forniti dal gestore (registro dicembre 2026). La voce "storico
* precedente" è stata rimossa su sua richiesta: le statistiche riguardano
* solo questo registro. Nessun collegamento a bookmaker, nessuna garanzia. */
const giocateRegistro=[
["2026-12-15","Man City–Bradford 5-0: Over 2,5 City (1,53); Omonia Aradippou–Omonia Nicosia 2-2: MG 2-5 ospite (1,44)",24,54.45,"Vinta"],
["2026-12-16","PSG–Mamelodi Sundowns 2-0: Over 2,5 PSG (1,44); Al Feiha–Al Nassr 2-4: MG 2-5 ospite (1,40)",28,0,"Persa"],
["2026-12-16","PSV–Vitesse 3-0: Over 2,5 PSV (1,44); Arosa–Atletico Madrid 0-5: Over 2,5 Atletico (1,53)",26,58.99,"Vinta"],
["2026-12-17","Real Avila–Real Madrid 1-3: Over 2,5 Real (1,40); Benfica–Tondela 3-1: Over 2,5 Benfica (1,57)",32,72.14,"Vinta"],
["2026-12-17","Atalanta–Mjällby 4-0: MG 2-5 casa (1,33); Al Hilal–Abha 1-0: Over 2,5 Al Hilal (1,57)",27,0,"Persa"],
["2026-12-18","Lecce–Inter 1-5: MG 2-5 ospite (1,40); Bayern Monaco–Werder Brema 2-0: MG 2-5 casa (1,33)",33,63.12,"Vinta"],
["2026-12-19","Ujpest–Ferencvaros 1-1: Over 1,5 (1,30); Asteras Tripolis–PAOK 1-2: Over 1,5 (1,44)",34,65.42,"Vinta"],
["2026-12-19","Galatasaray–Alanyaspor 1-1: MG 2-5 casa (1,33); Barcellona–Real Sociedad 3-0: Over 2,5 Barcellona (1,40)",33,0,"Persa"],
["2026-12-20","Panathinaikos–Iraklis 3-1: MG 2-5 casa (1,36); Olympiakos–Panetolikos 4-0: MG 2-5 casa (1,33)",35,65.18,"Vinta"],
["2026-12-21","Imisli–Sabah 0-5: MG 2-5 ospite (1,44); Al Riyadh–Al Hilal 0-4: MG 2-5 ospite (1,33)",31,61.16,"Vinta"],
["2026-12-21","Craiova–Otelul Galati 6-0: MG 2-5 casa (1,40); Rio Ave–Benfica 2-5: MG 2-5 ospite (1,33)",33,0,"Persa"],
["2026-12-22","Fenerbahce–24 Erzincanspor 6-1: Over 4,5 casa (1,44); Sporting–Estoril 3-1: MG 2-5 casa (1,33)",31,61.16,"Vinta"],
["2026-12-23","PAOK Salonicco–Larissa 4-0: Over 4,5 (2,10)",28,0,"Persa"],
["2026-12-24","Trabzonspor–Sebat Genclikspor 4-1: Over 3,5 casa (1,44); Besiktas–Eskisehirspor 5-0: MG 2-6 casa (1,30)",34,65.42,"Vinta"],
["2026-12-26","Celtic–Motherwell 1-1: MG 2-5 casa (1,33); Kilmarnock–Rangers 1-4: MG 2-5 ospite (1,40)",33,0,"Persa"],
["2026-12-27","Manchester Utd–Nottingham Forest 2-0: MG 1-3 casa (1,30); Crystal Palace–Arsenal 1-1: MG 2-5 ospite (1,50)",25,0,"Persa"],
["2026-12-28","Al Jandal–Al-Ula 0-1: Over 1,5 (1,90); Porto–Nacional 3-1: MG 2-5 casa (1,30)",28,0,"Persa"],
["2026-12-28","Porto–Nacional 3-1: MG 2-5 casa (1,30); AFC Fylde–Gateshead 2-1: Over 1,5 casa (1,61)",28,60.25,"Vinta"],
["2026-12-29","Al Nasr SC–Samail SC 2-0: MG 2-5 casa (1,66); Al-Wehda–Jeddah 2-0: MG 2-5 casa (1,40)",23,53.45,"Vinta"],
["2026-12-30","Al Jazira–Baniyas 4-1: MG 2-5 casa (1,53); Rangers–Dundee 3-0: MG 2-5 casa (1,33)",28,58.64,"Vinta"],
["2026-12-31","The New Saints–Holywell Town 4-1: MG 2-6 casa (1,36); Al Ittihad–Al Taawon 2-2: MG 2-5 casa (1,53)",27,57.82,"Vinta"]
];
const giocateGennaio=[["2027-01-01","Bnei Yehuda–Hapoel Acre 3-2; Pen-y-Bont–Cambrian United 4-0; MG 2-5 casa entrambe; quota 1,80",25,45.15,"Vinta"]];
const giocateMesi={"2026-12":{label:"Dicembre 2026",items:giocateRegistro},"2027-01":{label:"Gennaio 2027",items:giocateGennaio}};
let giocateFiltro="tutte",giocateMese="2027-01";
function giocateItems(){return (giocateMesi[giocateMese]||giocateMesi["2026-12"]).items}
function giocateGrafico(){
const items=giocateItems();let cum=0;const punti=[0,...items.map(g=>cum+=g[3]-g[2])];
const min=Math.min(0,...punti),max=Math.max(0,...punti),W=640,H=180,P=28;
const x=i=>P+i*(W-2*P)/(punti.length-1),y=v=>H-P-(v-min)*(H-2*P)/((max-min)||1);
const linea=punti.map((v,i)=>(i?"L":"M")+x(i).toFixed(1)+" "+y(v).toFixed(1)).join(" ");
return '<figure style="margin:14px 0"><svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Grafico dell\u2019utile cumulativo del registro: da 0 a '+esc(euro(punti[punti.length-1]))+' in '+items.length+' giocate" style="width:100%;height:auto;background:#191919;border:1px solid var(--line);border-radius:10px">'
+'<line x1="'+P+'" y1="'+y(0)+'" x2="'+(W-P)+'" y2="'+y(0)+'" stroke="#555" stroke-dasharray="4 4"/>'
+'<path d="'+linea+'" fill="none" stroke="#ffdb27" stroke-width="3" stroke-linejoin="round"/>'
+punti.map((v,i)=>'<circle cx="'+x(i)+'" cy="'+y(v)+'" r="3.5" fill="'+(v>=0?"#ffdb27":"#ff8c86")+'"><title>Giocata '+i+': '+esc(euro(v))+'</title></circle>').join("")
+'<text x="'+P+'" y="16" fill="#a9aaa9" font-size="12">Utile cumulativo · max '+esc(euro(max))+'</text>'
+'<text x="'+(W-P)+'" y="'+(H-6)+'" fill="#a9aaa9" font-size="12" text-anchor="end">finale '+esc(euro(punti[punti.length-1]))+'</text></svg>'
+'<figcaption class="muted mini">Andamento dell\u2019utile cumulativo giocata dopo giocata ('+esc(giocateMesi[giocateMese].label)+'). Risultati passati, nessuna previsione.</figcaption></figure>';
}
const euro=n=>(n<0?"−":"")+Math.abs(n).toLocaleString("it-IT",{minimumFractionDigits:2,maximumFractionDigits:2})+" €";
function giocatePage(){
const items=[...giocateItems()].sort(giocateSort==="vecchie"?(x,y)=>x[0].localeCompare(y[0]):giocateSort==="utile"?(x,y)=>(y[3]-y[2])-(x[3]-x[2]):(x,y)=>y[0].localeCompare(x[0])),meseLabel=giocateMesi[giocateMese].label;const puntato=items.reduce((s,g)=>s+g[2],0),incassato=items.reduce((s,g)=>s+g[3],0),utile=incassato-puntato;
const vinte=items.filter(g=>g[4]==="Vinta").length,perse=items.length-vinte;
const roi=puntato?utile/puntato*100:0;
const stats=[["Giocate",items.length],["Vinte / Perse",vinte+" / "+perse],["Totale puntato",euro(puntato)],["Totale incassato",euro(incassato)],["Utile netto",euro(utile)],["ROI",roi.toLocaleString("it-IT",{maximumFractionDigits:1})+"%"]];
return heading("Le mie giocate","Registro personale multi-mese: ultima giocata in evidenza e ogni giocata copiabile con un tocco. 18+.")
+latestGiocataPanel("giocate")+giocateRecentPanel()+giocateStreakPanel()+giocateAveragesPanel()+giocateExtremesPanel()+giocateMonthsPanel()+giocateMarkdownPanel()+giocateBudgetPanel()+giocateRecentExportPanel()+giocateUpdatePanel()
+'<div class="row wrap" role="group" aria-label="Mese del registro">'+Object.entries(giocateMesi).map(([k,v])=>'<button type="button" class="'+(giocateMese===k?"primary":"ghost")+'" data-giocate-mese="'+k+'" aria-pressed="'+(giocateMese===k)+'">'+esc(v.label)+'</button>').join("")+'</div>'
+'<div class="panel"><div class="notice mini"><strong>18+ · Gioca responsabilmente.</strong> Queste sono le giocate personali del gestore, pubblicate a scopo informativo: copiarle non garantisce nessuna vincita e puoi perdere quanto puntato. I risultati passati non prevedono quelli futuri. Nessun collegamento a bookmaker.</div>'
+'<div class="grid tiles">'+stats.map(([k,v])=>'<div class="tile"><span>'+esc(k)+'</span><strong style="font-size:20px;color:var(--yellow)">'+esc(String(v))+'</strong></div>').join("")+'</div>'
+'<p class="muted mini">Budget mensile fisso 150 € · Regole del registro: niente aumento delle puntate per recuperare, nessuna ricarica oltre il capitale, tutte le giocate registrate comprese le perdite.</p>'
+'<p class="muted mini">Totale registro Dicembre 2026 + Gennaio 2027: 22 giocate (14 vinte / 8 perse) · puntato '+euro(646)+' · incassato '+euro(842.35)+' · utile netto '+euro(196.35)+' · ROI 30,4%. Risultati passati, nessuna garanzia.</p>'
+(items.length?giocateGrafico():'<p class="muted">Nessuna giocata registrata per '+esc(meseLabel)+': il registro è predisposto e verrà aggiornato con le giocate reali del mese.</p>')
+'<div class="row wrap"><button type="button" class="primary" data-copy-giocate-tutte>Copia tutte le giocate</button><button type="button" data-share-giocate>Condividi</button><button type="button" data-giocate-csv>Esporta mese CSV</button><button type="button" data-giocate-total-csv>Esporta totale CSV</button><label>Ordina registro'+sortOptions("giocate-sort",giocateSort,[["recente","Più recenti"],["vecchie","Più vecchie"],["utile","Utile maggiore"]])+'</label><span class="muted mini" id="giocate-copy-msg" role="status"></span></div></div>'
+section("Registro "+meseLabel+" ("+items.length+" giocate)")
+'<div class="row wrap" role="group" aria-label="Filtro esito">'+[["tutte","Tutte"],["Vinta","Vinte"],["Persa","Perse"]].map(([v,l])=>'<button type="button" class="'+(giocateFiltro===v?"primary":"ghost")+'" data-giocate-filtro="'+v+'" aria-pressed="'+(giocateFiltro===v)+'">'+l+'</button>').join("")+'</div>'
+'<div class="panel">'+items.slice().reverse().filter(g=>giocateFiltro==="tutte"||g[4]===giocateFiltro).map(g=>{
const i=items.indexOf(g),bilancio=g[3]-g[2];
return '<div class="listrow"><div><strong>'+esc(g[0].split("-").reverse().join("/"))+' · '+esc(g[4])+'</strong><small>'+esc(g[1])+'</small><small>Puntata '+euro(g[2])+' · Incasso '+euro(g[3])+' · Bilancio '+euro(bilancio)+'</small></div>'
+'<button type="button" data-copy-giocata="'+i+'">Copia</button></div>'}).join("")+'</div>';
}
document.addEventListener("click",async e=>{
const mese=e.target.closest("[data-giocate-mese]");
if(mese){giocateMese=mese.dataset.giocateMese;giocateFiltro="tutte";render();return}
const filtro=e.target.closest("[data-giocate-filtro]");
if(filtro){giocateFiltro=filtro.dataset.giocateFiltro;render();return}
const share=e.target.closest("[data-share-giocate]");
if(share){const testo="Le mie giocate · PiazzaSportiva ("+giocateMesi[giocateMese].label+") — 18+, nessuna garanzia di vincita";const msg=$("#giocate-copy-msg");
try{if(navigator.share){await navigator.share({title:"Le mie giocate · PiazzaSportiva",text:testo,url:location.href});if(msg)msg.textContent="Condivisione avviata ✓"}
else{await navigator.clipboard.writeText(testo+" "+location.href);if(msg)msg.textContent="Link copiato negli appunti ✓"}}
catch{if(msg)msg.textContent="Condivisione annullata o non riuscita."}return}
const one=e.target.closest("[data-copy-giocata]"),all=e.target.closest("[data-copy-giocate-tutte]");
if(!one&&!all)return;
const fmt=g=>g[0].split("-").reverse().join("/")+" — "+g[1]+" — Puntata "+euro(g[2])+" — "+g[4];
const text=all?"Le mie giocate · PiazzaSportiva ("+giocateMesi[giocateMese].label+")\n"+giocateItems().map(fmt).join("\n"):fmt(giocateItems()[Number(one.dataset.copyGiocata)]);
const msg=$("#giocate-copy-msg");
try{await navigator.clipboard.writeText(text);if(msg)msg.textContent="Copiato negli appunti ✓"}
catch{if(msg)msg.textContent="Copia non riuscita: seleziona il testo manualmente."}
});
document.addEventListener("input",e=>{
if(e.target.matches("[data-board-filter]")){boardState.q=e.target.value;const pos=e.target.selectionStart;render();const el=$("[data-board-filter]");if(el){el.focus();el.setSelectionRange(pos,pos)}}
});
document.addEventListener("change",e=>{
const t=e.target;
if(t.matches("[data-board-hide-expired]")){boardState.hideExpired=t.checked;render();return}
if(t.matches("[data-board-sort]")){boardState.sort=t.value;render();return}
if(t.matches("[data-fanta-module]")){saved.fantaFormation.module=t.value;persist();render();return}
const imp=t.closest("[data-board-import]");
if(imp&&t.files&&t.files[0]){const kind=imp.dataset.boardImport,file=t.files[0];
if(file.size>1000000){alert("File troppo grande.");return}
file.text().then(text=>{const j=JSON.parse(text);
if(j.format!=="piazzasportiva-board-v1"||!Array.isArray(j.items))throw Error();
const clean=j.items.filter(x=>x&&typeof x.title==="string"&&x.title.trim()).slice(0,100).map(x=>({title:x.title.trim().slice(0,100),place:String(x.place||"").slice(0,80),desc:String(x.desc||"").slice(0,600),when:String(x.when||"").slice(0,40),expires:/^\d{4}-\d{2}-\d{2}$/.test(x.expires||"")?x.expires:"",date:String(x.date||"").slice(0,40)}));
saved.boards[kind]=[...clean,...(saved.boards[kind]||[])].slice(0,100);persist();render();
}).catch(()=>alert("File schede non valido."));}
});
document.addEventListener("click",e=>{
const st=e.target.closest("[data-fanta-starter]"),cap=e.target.closest("[data-fanta-captain]"),exp=e.target.closest("[data-fanta-formation-export]");
if(st){const n=st.dataset.fantaStarter,f=saved.fantaFormation;
f.starters=f.starters.includes(n)?f.starters.filter(x=>x!==n):[...f.starters,n].slice(0,11);
if(!f.starters.includes(f.captain))f.captain="";persist();render();return}
if(cap){saved.fantaFormation.captain=cap.dataset.fantaCaptain;
if(!saved.fantaFormation.starters.includes(cap.dataset.fantaCaptain))saved.fantaFormation.starters=[...saved.fantaFormation.starters,cap.dataset.fantaCaptain].slice(0,11);
persist();render();return}
if(exp){downloadJson("piazzasportiva-formazione.json",{format:"piazzasportiva-fanta-formation-v1",formation:saved.fantaFormation,roster:saved.fanta});return}
});
document.addEventListener("keydown",e=>{
const tag=(e.target.tagName||"").toLowerCase();
if(tag==="input"||tag==="textarea"||tag==="select"||e.target.isContentEditable)return;
if(e.key==="/"&&!e.altKey&&!e.ctrlKey&&!e.metaKey){e.preventDefault();const s=$("#global-search");if(s)s.focus();return}
if(e.altKey&&!e.ctrlKey&&!e.metaKey){const k=e.key.toLowerCase();
if(k==="h"){e.preventDefault();navigate("home")}
else if(k==="g"){e.preventDefault();navigate("giocate")}
else if(k==="q"){e.preventDefault();navigate("quiz")}else if(k==="s"){e.preventDefault();navigate("squadre")}else if(k==="m"){e.preventDefault();navigate("multisport")}else if(k==="t"){e.preventDefault();navigate("talenti")}else if(k==="a"){e.preventDefault();navigate("aggiornati")}}
});
document.addEventListener("input",e=>{if(e.target.id==="pagelle-search"){pagelleQuery=e.target.value;scheduleSearchRender("pagelle-search")}});
document.addEventListener("input",e=>{if(e.target.id==="talenti-search"){talentiQuery=e.target.value;scheduleSearchRender("talenti-search")}});
document.addEventListener("input",e=>{if(e.target.id==="multisport-search"){multisportQuery=e.target.value;scheduleSearchRender("multisport-search")}});
document.addEventListener("input",e=>{if(e.target.id==="media-search"){mediaQuery=e.target.value;scheduleSearchRender("media-search")}});
document.addEventListener("change",e=>{if(e.target.id==="multisport-sort"){multisportSort=e.target.value;render()}});
document.addEventListener("change",e=>{if(e.target.id==="media-type"){mediaType=e.target.value;render()}});
let teamSort="nome",newsSort="nome",newsScope="Tutte",pagelleSort="media",talentiSport="Tutti",talentiSort="piazza",fontiQuery="",fontiTipo="Tutti",giocateSort="recente",liveOptFilter="Tutte";
function normText(x){return String(x??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("it")}
function csvCell(x){const s=String(x??"");return /[";\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s}
function toCsv(rows){return rows.map(r=>r.map(csvCell).join(";")).join("\n")}
function downloadCsv(name,rows){const blob=new Blob(["\ufeff"+toCsv(rows)],{type:"text/csv;charset=utf-8"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function sortOptions(id,current,options){return '<select id="'+id+'" aria-label="Ordinamento">'+options.map(([v,l])=>'<option value="'+v+'" '+(current===v?"selected":"")+'>'+l+'</option>').join("")+'</select>'}
let searchRenderTimer=null;
function scheduleSearchRender(id){clearTimeout(searchRenderTimer);searchRenderTimer=setTimeout(()=>{const el=document.querySelector("#"+id);const pos=el?el.selectionStart:null;render();const n=document.querySelector("#"+id);if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch{}}},120)}
const liveProviderConfig={provider:null,mode:"link-diretti",widgetSlotEnabled:false,note:"Attivare solo con widget ufficiale o API licenziata; chiave lato server, mai nel codice pubblico."};
const liveOptions=[
["Link diretti Diretta / Sofascore / Futbol24","Gratis","Tutte le partite sui siti originali","Uso personale sui loro siti; PiazzaSportiva collega soltanto, non copia dati","Attivo ora"],
["Widget ufficiali Sofascore (iframe)","Gratis con chiarimento","Classifiche/formazioni per competizione, aggiornamento live nel widget","Sofascore li dichiara gratuiti senza limiti, ma i Termini limitano la piattaforma a uso personale/non commerciale: chiarimento scritto prima di pubblicità/monetizzazione","Predisposto, non attivo"],
["football-data.org Free (già predisposto)","Gratis","12 competizioni top, punteggi ritardati non live","Chiave lato server + attribuzione; conferma commerciale scritta prima di monetizzare","Attivo, token da reinserire"],
["football-data.org Livescores","12 €/mese","Live per le stesse 12 competizioni","Piano a pagamento, IVA possibile; verifica termini commerciali","A pagamento"],
["API-Football (API-Sports)","19 $/mese Pro","1.000+ competizioni, live ~15s, 7.500 richieste/giorno; free 100/giorno ma stagioni limitate","Widget ufficiali con chiave account; loghi/marchi restano dei titolari","A pagamento"],
["TheSportsDB Small Business","20 $/mese","Multisport, livescore ogni 2 minuti (non istantaneo)","Free solo sviluppo; uso commerciale nel piano Small Business, attribuzione richiesta","A pagamento"],
["Sportmonks Starter / Growth","29 / 99 €/mese","5 / 30 leghe a scelta, live ed eventi","Piani commerciali mensili, trial 14 giorni; free solo 2 leghe estere","A pagamento"],
["RSS / notizie ANSA e testate","Permesso scritto","Titoli e notizie, non punteggi live strutturati","Feed pubblico non è licenza di ripubblicazione: ANSA richiede accordo scritto per uso editoriale/commerciale","Solo link ora"],
["Scraping Diretta/Futbol24/Sofascore","Vietato","—","Termini Livesport/Sofascore: uso personale, niente estrazione automatica senza consenso espresso","Mai"]
];
function liveOptionsPanel(){
const shown=liveOptions.filter(o=>liveOptFilter==="Tutte"||(liveOptFilter==="Gratis"&&o[1].startsWith("Gratis"))||(liveOptFilter==="Pagamento"&&o[4]==="A pagamento")||(liveOptFilter==="Permesso"&&(o[1].includes("chiarimento")||o[1].includes("Permesso"))));
return section("Notizie e punteggi in tempo reale: opzioni legali")
+'<div class="panel"><p class="muted mini">Come Diretta.it/Futbol24 per <strong>tutte le partite in tempo reale</strong> non esiste un feed gratuito riutilizzabile con licenza pulita per un sito che potrà monetizzare. Gratis legalmente: link diretti, widget ufficiali con chiarimento scritto e dati ritardati dichiarati. Live vero dentro PiazzaSportiva richiede API a pagamento o permesso scritto. Nessuno scraping.</p>'
+'<div class="controls"><label>Mostra<select id="live-opt-filter">'+["Tutte","Gratis","Pagamento","Permesso"].map(v=>'<option '+(liveOptFilter===v?"selected":"")+'>'+v+'</option>').join("")+'</select></label><button type="button" data-live-opt-csv>Esporta confronto CSV</button></div>'
+'<p class="muted mini" role="status">'+shown.length+' opzioni su '+liveOptions.length+' · prezzi verificati 01/01/2027 sulle pagine dei fornitori, da riconfermare prima di acquistare</p>'
+'<div class="grid">'+shown.map(o=>'<article class="panel"><div class="row wrap"><strong>'+esc(o[0])+'</strong>'+status(o[4],o[4]==="Attivo ora")+'</div><p><strong>'+esc(o[1])+'</strong> · '+esc(o[2])+'</p><p class="muted mini">'+esc(o[3])+'</p></article>').join("")+'</div>'
+'<div class="notice">Predisposizione tecnica senza chiavi: spazio widget disattivato ('+(liveProviderConfig.widgetSlotEnabled?"attivo":"non attivo")+'), modalità attuale "'+esc(liveProviderConfig.mode)+'". '+esc(liveProviderConfig.note)+' Fonti: '+externalLink("https://corporate.sofascore.com/widgets","Widget Sofascore")+' · '+externalLink("https://www.sportmonks.com/football-api/plans-pricing/","Prezzi Sportmonks")+' · '+externalLink("https://api-sports.io/documentation/widgets/v3","Widget API-Sports")+'</div></div>';
}
function fontiDirectory(){
const rows=[...newsSources.map(x=>[x[0],"Notizie",x[1],x[3]]),...Object.entries(federationLinks).flatMap(([sport,links])=>links.map(([n,u])=>[n,"Federazione · "+sport,u,sport]))];
const q=normText(fontiQuery);
const shown=rows.filter(r=>(fontiTipo==="Tutti"||r[1].startsWith(fontiTipo))&&(!q||normText(r.join(" ")).includes(q)));
return section("Directory collegamenti verificati")
+'<div class="panel"><div class="controls"><label>Cerca un collegamento<input id="fonti-search" type="search" value="'+esc(fontiQuery)+'" placeholder="Es. FIGC, rugby, ANSA" aria-label="Cerca nella directory collegamenti"></label><label>Tipo<select id="fonti-tipo">'+["Tutti","Notizie","Federazione"].map(v=>'<option '+(fontiTipo===v?"selected":"")+'>'+v+'</option>').join("")+'</select></label><button type="button" data-fonti-csv>Esporta directory CSV</button></div>'
+'<p class="muted mini" role="status">'+shown.length+' collegamenti su '+rows.length+' · solo link esterni, nessun contenuto copiato</p>'
+(shown.length?'<div class="grid">'+shown.slice(0,60).map(r=>'<article class="panel"><strong>'+externalLink(r[2],r[0])+'</strong><p class="muted mini">'+esc(r[1])+' · '+esc(r[3])+'</p></article>').join("")+'</div>'+(shown.length>60?'<p class="muted mini">Mostrati i primi 60: restringi la ricerca per vedere gli altri.</p>':""):empty("Nessun collegamento trovato","Prova un altro termine o azzera i filtri."))
+'</div>';
}
document.addEventListener("change",e=>{
const id=e.target.id,v=e.target.value;
if(id==="team-sort"){teamSort=v;render()}else if(id==="news-sort"){newsSort=v;render()}else if(id==="news-scope"){newsScope=v;render()}
else if(id==="pagelle-sort"){pagelleSort=v;render()}else if(id==="talenti-sport"){talentiSport=v;render()}else if(id==="talenti-sort"){talentiSort=v;render()}
else if(id==="fonti-tipo"){fontiTipo=v;render()}else if(id==="giocate-sort"){giocateSort=v;render()}else if(id==="live-opt-filter"){liveOptFilter=v;render()}
});
document.addEventListener("input",e=>{if(e.target.id==="fonti-search"){fontiQuery=e.target.value;scheduleSearchRender("fonti-search")}});
document.addEventListener("click",e=>{
const b=e.target.closest?e.target.closest("button"):null;if(!b)return;
if(b.hasAttribute("data-live-opt-csv"))downloadCsv("piazzasportiva-opzioni-live.csv",[["Opzione","Costo","Copertura","Licenza/condizioni","Stato"],...liveOptions]);
else if(b.hasAttribute("data-fonti-csv")){const rows=[...newsSources.map(x=>[x[0],"Notizie",x[1],x[3]]),...Object.entries(federationLinks).flatMap(([sport,links])=>links.map(([n,u])=>[n,"Federazione · "+sport,u,sport]))];downloadCsv("piazzasportiva-directory-collegamenti.csv",[["Nome","Tipo","URL","Ambito"],...rows])}
else if(b.hasAttribute("data-teams-csv"))downloadCsv("piazzasportiva-squadre.csv",[["Squadra","Città","Regione","Categoria da dataset"],...teams().map(t=>[t.name,t.city,t.region,t.category||""])]);
else if(b.hasAttribute("data-news-csv"))downloadCsv("piazzasportiva-fonti-notizie.csv",[["Fonte","URL","Dominio","Ambito"],...newsSources.map(x=>[x[0],x[1],x[2],x[3]])]);
else if(b.hasAttribute("data-pagelle-csv"))downloadCsv("piazzasportiva-pagelle.csv",[["Atleta","Squadra","Evento","Voto","Nota","Data"],...(saved.pagelle||[]).map(x=>[x.player,x.team,x.match,x.vote,x.note,x.date])]);
else if(b.hasAttribute("data-giocate-csv"))downloadCsv("piazzasportiva-giocate-"+giocateMese+".csv",[["Data","Giocata","Puntata","Incasso","Esito"],...giocateItems().map(g=>[g[0],g[1],g[2],g[3],g[4]])]);
else if(b.hasAttribute("data-talenti-csv"))downloadCsv("piazzasportiva-talenti.csv",[["Nome","Sport/ambito","Fonti"],...talentiStorie.map(s=>[s[0],s[1],s[3].map(x=>x[1]).join(" ")])]);
else if(b.hasAttribute("data-multisport-csv"))downloadCsv("piazzasportiva-multisport-fonti.csv",[["Disciplina","Fonte ufficiale","URL"],...Object.entries(federationLinks).flatMap(([sport,links])=>links.map(([n,u])=>[sport,n,u]))]);
else if(b.hasAttribute("data-reset-team-filters")){state.q="";state.region="";state.teamCategory="";teamSort="nome";render()}
});
const extraPanelsData={};
function extraPanels(page){const p=extraPanelsData[page];if(!p)return "";const list=typeof p[0]==="string"?[p]:p;return list.map(q=>section(q[0])+'<div class="panel"><ul>'+q[1].map(x=>'<li>'+x+'</li>').join("")+'</ul><p class="muted mini">'+q[2]+'</p></div>').join("")}
function addExtraPanel(page,panel){const cur=extraPanelsData[page];if(!cur)extraPanelsData[page]=[panel];else if(typeof cur[0]==="string")extraPanelsData[page]=[cur,panel];else cur.push(panel)}
extraPanelsData["home"]=["Orientarsi nella piazza", ["<strong>Vuoi i risultati:</strong> parti da Risultati e Calcio italiano, con fonte e stagione sempre indicate.", "<strong>Vuoi una squadra:</strong> usa l'indice Squadre e i filtri per regione e categoria da dataset.", "<strong>Vuoi partecipare:</strong> pagelle, quiz e bacheche funzionano in locale, senza account.", "<strong>Vuoi capire i dati:</strong> Fonti e Copertura spiegano cosa è integrato e cosa è solo collegato."], "Guida originale PiazzaSportiva: nessuna sezione richiede registrazione in questa versione."];
extraPanelsData["risultati"]=["Come leggere un calendario", ["<strong>Stagione:</strong> controlla sempre l'annata: archivi e stagione corrente non vanno mescolati.", "<strong>Punteggio assente:</strong> significa gara non ancora registrata nella fonte, non necessariamente rinviata.", "<strong>Fonte:</strong> i calendari aperti possono aggiornarsi con ritardo rispetto ai comunicati ufficiali.", "<strong>Verifica:</strong> per date e orari ufficiali fanno fede lega e federazione."], "Contenuto originale: PiazzaSportiva non presenta mai dati ritardati come diretta."];
extraPanelsData["calcio-italiano"]=["Glossario delle categorie", ["<strong>Promozione e retrocessione:</strong> salita o discesa di categoria secondo regolamento della competizione.", "<strong>Playoff e playout:</strong> spareggi finali previsti solo da alcuni regolamenti, non ovunque.", "<strong>Girone:</strong> raggruppamento territoriale o tecnico dentro la stessa categoria.", "<strong>Comunicato ufficiale:</strong> il documento che rende definitivi risultati, classifiche e sanzioni."], "Definizioni generali originali: per la singola stagione vale sempre il regolamento ufficiale."];
extraPanelsData["squadre"]=["Come verificare una squadra", ["<strong>Nome ufficiale:</strong> denominazioni simili possono indicare società diverse o stagioni diverse.", "<strong>Affiliazione:</strong> per i dilettanti verifica registri CONI/Sport e Salute e comitato di competenza.", "<strong>Categoria:</strong> qui è mostrata solo se presente nel dataset, con la sua stagione.", "<strong>Omonimie:</strong> anche la scheda Wikidata va controllata: città e disciplina devono coincidere."], "Guida originale: l'indice non è un censimento ufficiale delle società italiane."];
extraPanelsData["confronto"]=["Errori da evitare nel confronto", ["<strong>Stagioni diverse:</strong> confrontare annate lontane senza dirlo rende i numeri fuorvianti.", "<strong>Piccoli campioni:</strong> poche gare producono medie instabili.", "<strong>Contesto:</strong> casa e trasferta, avversari e momento della stagione contano.", "<strong>Previsioni:</strong> lo storico descrive il passato, non garantisce il prossimo risultato."], "Contenuto originale basato solo su dati d'archivio con licenza aperta."];
extraPanelsData["analisi-dati"]=["Limiti dell'analisi storica", ["<strong>Copertura:</strong> frequenze e medie valgono per le gare registrate nella fonte aperta.", "<strong>Tempi di gioco:</strong> senza dati per frazione non si calcolano statistiche primo/secondo tempo.", "<strong>Formazioni:</strong> assenze e cambi allenatore non sono nel dataset e non vengono stimati.", "<strong>Uso corretto:</strong> descrizione storica, mai consiglio di scommessa. 18+."], "Guida originale PiazzaSportiva sugli indicatori calcolati in pagina."];
extraPanelsData["multisport"]=["Scegliere una disciplina", ["<strong>Prova prima:</strong> molte società offrono lezioni di prova: chiedi costi e attrezzatura necessaria.", "<strong>Federazione:</strong> la scheda disciplina rimanda al sito ufficiale per regole e tesseramento.", "<strong>Età e livello:</strong> verifica categorie giovanili, master e percorsi inclusivi disponibili.", "<strong>Sicurezza:</strong> certificato medico e istruttori qualificati sono la base, in ogni sport."], "Guida originale: i collegamenti ufficiali restano la fonte per regole e affiliazioni."];
extraPanelsData["talenti"]=["Segnalare una storia di talento", ["<strong>Fonte pubblica:</strong> servono articoli o comunicati verificabili, mai voci di corridoio.", "<strong>Solo fatti sportivi:</strong> risultati e percorso, senza dati personali o contatti.", "<strong>Minori protetti:</strong> niente foto, scuole, recapiti o previsioni sul futuro.", "<strong>Testo originale:</strong> le storie sono riscritte da noi e rimandano alla fonte."], "Regole originali PiazzaSportiva per le storie di talenti."];
extraPanelsData["inclusione"]=["Sport per tutte le età", ["<strong>Bambini:</strong> gioco, motricità e niente specializzazione precoce forzata.", "<strong>Adolescenti:</strong> continuità e gruppo contano quanto il risultato.", "<strong>Adulti:</strong> obiettivi realistici e controllo medico prima di carichi intensi.", "<strong>Over:</strong> attività adattata e supervisione qualificata per restare attivi in sicurezza."], "Indicazioni generali originali, non consigli medici personalizzati."];
extraPanelsData["media"]=["Diritti e finestre televisive", ["<strong>Diritti:</strong> chi trasmette una competizione lo decide chi detiene i diritti per quel territorio.", "<strong>Finestre:</strong> anticipi e posticipi dipendono da calendario ufficiale e scelte televisive.", "<strong>Streaming legale:</strong> usa solo piattaforme ufficiali; gli stream pirata sono illegali e rischiosi.", "<strong>Giovanili:</strong> per minori valgono tutele rafforzate su immagini e trasmissioni."], "Guida originale: qui solo collegamenti ufficiali, nessuno stream incorporato."];
extraPanelsData["storia"]=["Archivi aperti da consultare", ["<strong>Dataset aperti:</strong> OpenFootball (CC0) per calendari e punteggi storici di calcio.", "<strong>Dati strutturati:</strong> Wikidata (CC0) per schede di squadre e atleti, da verificare.", "<strong>Fonti primarie:</strong> albi d'oro e comunicati di federazioni e leghe.", "<strong>Citazione:</strong> riporta sempre fonte, stagione e data di consultazione."], "Elenco originale di tipologie di archivio con licenza aperta o fonte ufficiale."];
extraPanelsData["notizie"]=["Mercato: come leggere le voci", ["<strong>Ufficialità:</strong> un trasferimento è certo solo con comunicato di club o lega.", "<strong>Gradi di voce:</strong> interesse, trattativa e accordo sono fasi diverse.", "<strong>Agenti e indiscrezioni:</strong> alcune voci servono a muovere il mercato, non a informare.", "<strong>Minori:</strong> niente voci di mercato su ragazzi: valgono le regole di tutela."], "Guida originale PiazzaSportiva alla lettura delle notizie di mercato."];
extraPanelsData["fanta"]=["Regole di lega da fissare prima dell'asta", ["<strong>Budget e rosa:</strong> crediti, numero giocatori e moduli vanno decisi prima, per iscritto.", "<strong>Scambi e svincoli:</strong> finestre, limiti e criteri di approvazione chiari per tutti.", "<strong>Formazione mancata:</strong> regola unica su recupero o formazione precedente.", "<strong>Premi:</strong> eventuali quote e premi vanno concordati in trasparenza tra partecipanti."], "Guida originale: il fantacalcio in pagina resta locale e senza denaro reale."];
extraPanelsData["pagelle"]=["Votare i giovani con misura", ["<strong>Prestazione, non persona:</strong> il voto riguarda la partita, mai il ragazzo.", "<strong>Contesto:</strong> età, categoria ed esperienza pesano nel giudizio.", "<strong>Niente etichette:</strong> evita giudizi definitivi su atleti in formazione.", "<strong>Incoraggiamento:</strong> una pagella può criticare una scelta di gioco senza umiliare."], "Regole originali PiazzaSportiva a tutela dei giovani atleti."];
extraPanelsData["community"]=["Cosa succede a una segnalazione", ["<strong>Oggi:</strong> note e schede sono locali sul dispositivo, senza pubblicazione.", "<strong>Domani:</strong> con community pubblica serviranno moderazione e tempi di risposta dichiarati.", "<strong>Criteri:</strong> insulti, dati personali, spam e contenuti illegali vengono rimossi.", "<strong>Ricorso:</strong> chi pubblica deve poter chiedere revisione della decisione."], "Impegni originali di progetto per la futura community pubblica."];
extraPanelsData["profilo"]=["I tuoi dati restano sul dispositivo", ["<strong>Nessun account:</strong> preferiti, note, pagelle e rosa fantacalcio vivono nel browser.", "<strong>Backup:</strong> esporta i dati locali prima di cambiare telefono o browser.", "<strong>Cancellazione:</strong> puoi azzerare tutto dalla sezione dati locali in questa pagina.", "<strong>Condivisione:</strong> i collegamenti condivisi non contengono le tue note private."], "Informazioni originali sul funzionamento locale di PiazzaSportiva."];
extraPanelsData["fonti"]=["Come decidiamo una fonte", ["<strong>Licenza esplicita:</strong> senza licenza chiara e compatibile, il dato non viene integrato.", "<strong>Attribuzione:</strong> fonte e licenza sono sempre indicate in pagina.", "<strong>Niente scraping:</strong> non raccogliamo dati da siti che non lo autorizzano.", "<strong>Verifica periodica:</strong> copertura e condizioni vengono ricontrollate e documentate."], "Criteri originali del progetto, dettagli nel registro fonti."];
extraPanelsData["progetto"]=["Roadmap in sintesi", ["<strong>Ora:</strong> anteprima 2.4 con calcio italiano, multisport, talenti e strumenti locali.", "<strong>Prossimo:</strong> verifica completa in anteprima e decisione sulla pubblicazione.", "<strong>Dati:</strong> nuove competizioni solo con fonti licenziate o permessi scritti.", "<strong>Community:</strong> apertura pubblica solo con account, moderazione e informative complete."], "Sintesi originale: nessuna data di lancio viene promessa senza verifiche."];
addExtraPanel("home",["Il fine settimana in piazza",["<strong>Prima:</strong> controlla calendario e fonte ufficiale per orari e rinvii.", "<strong>Durante:</strong> i punteggi aperti possono essere ritardati: non sono una diretta.", "<strong>Dopo:</strong> pagelle e note restano locali e puoi esportarle in backup.", "<strong>Giovanili:</strong> tifo e commenti sempre rispettosi, soprattutto con minori in campo."],"Checklist originale PiazzaSportiva per seguire lo sport senza confondere ritardo e diretta."]);
addExtraPanel("risultati",["Rinvii, recuperi e gare da definire",["<strong>Rinvio:</strong> la nuova data la fissa l'organizzatore, non il calendario aperto.", "<strong>Recupero:</strong> la gara resta nella giornata originaria anche se giocata dopo.", "<strong>Da definire:</strong> orario o sede non ancora ufficiali: verifica prima di partire.", "<strong>Classifica:</strong> con recuperi pendenti la posizione è provvisoria."],"Definizioni generali originali: fanno fede comunicati di lega e federazione."]);
addExtraPanel("calcio-italiano",["Dalla Serie A ai dilettanti: chi organizza",["<strong>Serie A e B:</strong> leghe professionistiche con calendari e comunicati propri.", "<strong>Serie C:</strong> Lega Pro, tre gironi e regole nazionali.", "<strong>Serie D ed Eccellenza in giù:</strong> LND e Comitati Regionali per gironi e gare.", "<strong>Qui:</strong> dati solo da fonti licenziate, altrimenti collegamenti ufficiali dichiarati."],"Mappa originale degli organizzatori, senza dati inventati sulle categorie inferiori."]);
addExtraPanel("squadre",["Seguire una squadra piccola", ["<strong>Canali ufficiali:</strong> sito e social della società sono la prima fonte per gare e biglietti.", "<strong>Comitato:</strong> calendari e comunicati dilettanti passano da LND e Comitati Regionali.", "<strong>Qui:</strong> categoria mostrata solo se nel dataset licenziato, con stagione.", "<strong>Rispetto:</strong> piccole realtà vivono di volontari: critiche sì, insulti no."], "Guida originale: nessun dato inventato sulle categorie senza fonte licenziata."]);
addExtraPanel("talenti",["Tifare i giovani senza pressioni", ["<strong>Parole:</strong> incoraggiare senza paragoni con campioni adulti.", "<strong>Social:</strong> niente contatti privati o dati personali di minori.", "<strong>Errori:</strong> fanno parte della crescita sportiva, non sono colpe.", "<strong>Qui:</strong> solo fatti sportivi pubblici, testi originali, nessuna previsione."], "Regole originali di tutela minori per le storie Talenti."]);
addExtraPanel("multisport",["Sport di squadra e individuali", ["<strong>Squadra:</strong> ruoli, collaborazione e calendario condiviso.", "<strong>Individuale:</strong> tempi e obiettivi personali, ma staff e compagni contano.", "<strong>Prova:</strong> molte federazioni indicano società e corsi sul sito ufficiale.", "<strong>Scelta:</strong> divertimento e costanza valgono più della moda del momento."], "Guida originale: regole e tesseramento restano sui siti ufficiali."]);
addExtraPanel("europa",["Coppe europee: cosa serve", ["<strong>Qualificazione:</strong> dipende da campionato, coppe nazionali e ranking UEFA.", "<strong>Calendario:</strong> sorteggi e date ufficiali solo da UEFA e leghe.", "<strong>Qui:</strong> Bundesliga OpenLigaDB e collegamenti ufficiali, nessuna diretta inventata.", "<strong>Diritti TV:</strong> cambiano per stagione e paese: verifica le finestre ufficiali."], "Guida originale: nessuna competizione viene presentata come live senza fonte autorizzata."]);
addExtraPanel("risultati",["Classifiche: parità e scontri diretti", ["<strong>Punti:</strong> tre per la vittoria, uno per il pareggio, salvo regolamenti speciali.", "<strong>Parità:</strong> criteri diversi per lega: scontri diretti, differenza reti o spareggio.", "<strong>Provisoria:</strong> con recuperi pendenti la classifica non è definitiva.", "<strong>Ufficiale:</strong> fa fede il comunicato dell organizzatore."], "Definizioni generali originali: per ogni stagione vale il regolamento ufficiale."]);
addExtraPanel("confronto",["Casa e trasferta nel confronto", ["<strong>Contesto:</strong> rendimento interno ed esterno possono differire molto.", "<strong>Campione:</strong> poche gare in trasferta rendono le medie fragili.", "<strong>Avversari:</strong> il calendario affrontato pesa sui numeri.", "<strong>Uso:</strong> descrizione storica, mai previsione garantita."], "Guida originale basata solo su dati d archivio licenziati."]);
addExtraPanel("media",["Podcast sportivi: scegliere bene", ["<strong>Fonte:</strong> preferisci emittenti, leghe e federazioni ufficiali.", "<strong>Data:</strong> controlla quando la puntata è stata registrata.", "<strong>Opinioni:</strong> distinguile dai fatti verificati.", "<strong>Qui:</strong> solo directory di collegamenti ufficiali, nessuno stream incorporato."], "Guida originale: i diritti restano dei rispettivi titolari."]);
addExtraPanel("notizie",["Titoli e clickbait", ["<strong>Titolo:</strong> se promette troppo, leggi il testo e cerca la fonte primaria.", "<strong>Data:</strong> notizie vecchie riciclate sono un classico dei social.", "<strong>Virgolette:</strong> una citazione senza contesto può dire il contrario.", "<strong>Verifica:</strong> comunicati ufficiali prima di condividere."], "Guida originale di lettura critica, solo collegamenti alle fonti."]);
addExtraPanel("storia",["Almanacchi e archivi aperti", ["<strong>Archivi:</strong> dataset CC0 e fonti primarie permettono verifiche libere.", "<strong>Stagioni:</strong> annate lontane avevano regole e formati diversi.", "<strong>Record:</strong> vanno citati con competizione e periodo.", "<strong>Qui:</strong> storia da OpenFootball/Wikidata con attribuzione."], "Contenuto originale: nessun testo copiato da archivi protetti."]);
addExtraPanel("fanta",["Gestione cambi e infortuni", ["<strong>Regole lega:</strong> cambi e finestre dipendono dal regolamento concordato.", "<strong>Notizie:</strong> infortuni solo da comunicati ufficiali della società.", "<strong>Budget:</strong> tieni traccia locale di costi e crediti residui.", "<strong>Divertimento:</strong> il fantacalcio è un gioco, non una promessa di vincita."], "Guida originale: nessuna consulenza di scommessa."]);
addExtraPanel("pagelle",["Pagelle di squadra", ["<strong>Insieme:</strong> il voto collettivo non è la media automatica dei singoli.", "<strong>Contesto:</strong> avversario, campo e posta in palio contano.", "<strong>Giovani:</strong> misura e rispetto, soprattutto con minori.", "<strong>Locale:</strong> le tue pagelle restano sul dispositivo ed esportabili."], "Guida originale per le pagelle locali."]);
addExtraPanel("quiz",["Allenarsi con il quiz", ["<strong>Record:</strong> il miglior punteggio resta salvato in locale.", "<strong>Tempo:</strong> il cronometro è facoltativo e non penalizza.", "<strong>Domande:</strong> originali, su regole e cultura sportiva generale.", "<strong>Verifica:</strong> per i regolamenti fanno fede le federazioni."], "Contenuto originale del quiz PiazzaSportiva."]);
addExtraPanel("inclusione",["Impianti accessibili: cosa chiedere", ["<strong>Accessi:</strong> ingressi, spogliatoi e tribune senza barriere.", "<strong>Trasporti:</strong> parcheggi riservati e fermate vicine.", "<strong>Personale:</strong> referenti formati e procedure chiare.", "<strong>Verifica:</strong> chiedi sempre alla società e al gestore dell impianto."], "Checklist originale: le informazioni ufficiali restano a società e gestori."]);
addExtraPanel("locale",["Volontariato sportivo", ["<strong>Ruoli:</strong> segreteria, campo, eventi e comunicazione.", "<strong>Formazione:</strong> corsi di federazioni e CONI per dirigenti e tecnici.", "<strong>Tutela:</strong> con minori servono regole e referenti safeguarding.", "<strong>Riconoscimento:</strong> il volontariato tiene vive le piccole società."], "Guida originale: verifica requisiti presso federazione e società."]);
addExtraPanel("community",["Foto e privacy in piazza", ["<strong>Consenso:</strong> pubblica foto di altri solo con permesso, mai minori senza autorizzazione.", "<strong>Dati personali:</strong> niente telefoni, indirizzi o documenti nelle schede.", "<strong>Luoghi:</strong> evita di esporre abitudini e orari di persone fragili.", "<strong>Oggi:</strong> le bacheche sono locali, senza pubblicazione."], "Regole originali di privacy per la community."]);
addExtraPanel("progetto",["Come nasce una funzione", ["<strong>Idea:</strong> deve servire ai tifosi senza inventare dati.", "<strong>Fonte:</strong> licenza verificata prima di scrivere codice.", "<strong>Anteprima:</strong> ogni versione si prova su branch separato.", "<strong>Pubblicazione:</strong> solo con esplicita approvazione di Matteo."], "Metodo originale del progetto PiazzaSportiva."]);
addExtraPanel("fonti",["Licenze aperte in parole semplici", ["<strong>CC0:</strong> dati liberi, attribuzione comunque indicata per trasparenza.", "<strong>ODbL:</strong> riuso con attribuzione e condivisione alle stesse condizioni.", "<strong>Condizionate:</strong> chiavi lato server, cache e conferme scritte prima di monetizzare.", "<strong>Scartate:</strong> licenze non commerciali o solo per test non entrano nel sito."], "Sintesi originale: dettagli nel registro fonti."]);
addExtraPanel("profilo",["Preferiti e dati locali", ["<strong>Preferiti:</strong> salvati nel browser, senza account.", "<strong>Backup:</strong> esporta prima di cambiare dispositivo.", "<strong>Privacy:</strong> nessun dato locale viene pubblicato dalle bacheche.", "<strong>Azzeramento:</strong> puoi cancellare tutto dalla pagina profilo."], "Informazioni originali sul funzionamento locale."]);
addExtraPanel("home",["Seguire lo sport senza account",["<strong>Locale:</strong> preferiti, pagelle e note vivono nel browser.", "<strong>Condivisione:</strong> i link di sezione non contengono dati privati.", "<strong>Backup:</strong> esporta i dati locali prima di cambiare dispositivo."],"Guida originale: nessuna registrazione richiesta in questa versione."]);
addExtraPanel("aggiornati",["Risultati ritardati: cosa significa",["<strong>Ritardo:</strong> i punteggi football-data.org gratuiti non sono in diretta.", "<strong>Cache:</strong> la risposta condivisa si aggiorna al massimo ogni dieci minuti.", "<strong>Ufficiale:</strong> per esiti definitivi fanno fede lega e federazione."],"Avvertenza originale: mai presentare dati ritardati come live."]);
addExtraPanel("giocate",["Giocate: leggere il registro con calma",["<strong>18+:</strong> il gioco è vietato ai minori e può creare dipendenza.", "<strong>Storico:</strong> vittorie e sconfitte sono entrambe registrate.", "<strong>Nessuna garanzia:</strong> copiare una giocata non garantisce vincite e puoi perdere quanto puntato."],"Regole originali 18+: nessun collegamento a bookmaker."]);
addExtraPanel("europa",["Bundesliga: leggere i dati OpenLigaDB",["<strong>Fonte:</strong> OpenLigaDB con licenza ODbL e attribuzione in pagina.", "<strong>Non live:</strong> risultati e marcatori possono aggiornarsi con ritardo.", "<strong>Loghi:</strong> nessun crest di club viene mostrato."],"Guida originale sui dati europei integrati."]);
addExtraPanel("copertura",["Copertura: integrato o collegato",["<strong>Integrato:</strong> dato da fonte licenziata mostrato in pagina.", "<strong>Collegato:</strong> solo rimando al sito ufficiale, senza copia dei dati.", "<strong>Attesa:</strong> nessuna fonte gratuita compatibile ancora trovata."],"Definizioni originali del registro di copertura."]);
addExtraPanel("legale",["Regole in breve",["<strong>Dati:</strong> fonti e licenze sono dichiarate in pagina Fonti.", "<strong>Minori:</strong> tutela rafforzata per storie, foto e commenti.", "<strong>Gioco:</strong> contenuti 18+ senza garanzie né bookmaker."],"Sintesi originale: il testo completo è in questa pagina."]);
addExtraPanel("squadre",["Cercare una squadra nell indice",[ "<strong>Nome:</strong> prova denominazione completa e nome breve.", "<strong>Regione:</strong> il filtro usa la regione presente nel dataset.", "<strong>Categoria:</strong> opzioni solo da dataset, con stagione indicata.", "<strong>Assente:</strong> se non c e, non viene inventata: verifica sui registri ufficiali."],"Guida originale all indice squadre da fonti licenziate."]);
addExtraPanel("calcio-italiano",["Comunicati ufficiali: perché contano",[ "<strong>Definitive:</strong> risultati e classifiche diventano ufficiali col comunicato.", "<strong>Sanzioni:</strong> squalifiche e penalizzazioni solo da documenti ufficiali.", "<strong>Qui:</strong> dati aperti possono precedere o seguire il comunicato.", "<strong>Verifica:</strong> lega, LND e Comitati sono la fonte finale."],"Guida originale: nessuna sanzione viene riportata senza fonte ufficiale."]);
addExtraPanel("multisport",["Federazioni e tesseramento",[ "<strong>Federazione:</strong> regole, calendari e affiliazioni sul sito ufficiale.", "<strong>Società:</strong> verifica affiliazione e istruttori qualificati.", "<strong>Certificato:</strong> visita medica secondo disciplina ed eta.", "<strong>Qui:</strong> 26 discipline con collegamenti ufficiali, nessun logo."],"Guida originale multisport."]);
addExtraPanel("talenti",["Storie verificate: come le scegliamo",[ "<strong>Fonti:</strong> articoli e comunicati pubblici collegati in scheda.", "<strong>Testo:</strong> originale, mai copiato.", "<strong>Minori:</strong> solo fatti sportivi, niente foto o contatti.", "<strong>Aggiornamenti:</strong> nuove storie solo con fonte verificabile."],"Metodo originale Talenti."]);
addExtraPanel("notizie",["Verificare prima di condividere",[ "<strong>Fonte primaria:</strong> cerca comunicato di club, lega o federazione.", "<strong>Data e contesto:</strong> controlla quando e dove e stato detto.", "<strong>Seconda conferma:</strong> due fonti indipendenti valgono piu di dieci copie.", "<strong>Qui:</strong> directory di fonti ufficiali, nessun titolo copiato."],"Guida originale anti-disinformazione sportiva."]);
addExtraPanel("media",["Guardare legalmente",[ "<strong>Piattaforme ufficiali:</strong> solo servizi autorizzati per il tuo paese.", "<strong>Free to air:</strong> alcune gare sono in chiaro per legge o scelta dell emittente.", "<strong>Pirateria:</strong> illegale e rischiosa per sicurezza e privacy.", "<strong>Qui:</strong> collegamenti ufficiali, nessuno stream incorporato."],"Guida originale sui diritti audiovisivi."]);
addExtraPanel("fanta",["Asta: preparare la lista",[ "<strong>Ruoli:</strong> budget per reparto deciso prima dell asta.", "<strong>Alternative:</strong> almeno due nomi per fascia di prezzo.", "<strong>Regole:</strong> moduli e cambi concordati per iscritto.", "<strong>Gioco:</strong> divertimento senza denaro reale in questa pagina."],"Guida originale fantacalcio locale."]);
addExtraPanel("quiz",["Cultura sportiva senza barare",[ "<strong>Domande originali:</strong> regole e storia generale dello sport.", "<strong>Record locale:</strong> salvato solo sul dispositivo.", "<strong>Tempo facoltativo:</strong> il cronometro non penalizza.", "<strong>Approfondisci:</strong> regolamenti ufficiali nelle federazioni."],"Contenuto originale del quiz."]);
addExtraPanel("inclusione",["Sport e disabilità: diritti e percorsi",[ "<strong>Paralimpico:</strong> CIP e federazioni indicano discipline e società.", "<strong>Accessibilità:</strong> impianti e trasporti da verificare con la società.", "<strong>Classificazioni:</strong> categorie funzionali secondo regolamenti ufficiali.", "<strong>Rispetto:</strong> la persona prima dell'etichetta."],"Guida originale con rimandi ufficiali CIP/IPC."]);
addExtraPanel("locale",["Trovare una società vicino a casa",[ "<strong>Registri:</strong> CONI, Sport e Salute e comitati territoriali.", "<strong>Prova:</strong> chiedi lezioni di prova, costi e attrezzatura.", "<strong>Tutela minori:</strong> referente safeguarding e regole chiare.", "<strong>Qui:</strong> collegamenti ufficiali, nessun censimento inventato."],"Guida originale sport locale."]);
addExtraPanel("community",["Discussioni rispettose",[ "<strong>Fatti e opinioni:</strong> distingui sempre le due cose.", "<strong>Niente insulti:</strong> critica la prestazione, non la persona.", "<strong>Minori:</strong> tutela rafforzata, niente dati personali.", "<strong>Oggi:</strong> bacheche locali senza pubblicazione."],"Regole originali della piazza."]);
addExtraPanel("progetto",["Anteprima e pubblicazione",[ "<strong>Branch separato:</strong> la 2.4 si prova senza toccare il pubblico 2.3.", "<strong>Test:</strong> validate e unit verdi prima di ogni caricamento.", "<strong>Cache:</strong> versione aggiornata a ogni round.", "<strong>Pubblicazione:</strong> solo con esplicita approvazione di Matteo."],"Metodo originale del progetto."]);
addExtraPanel("home",["Gennaio in piazza: ripartire bene",["<strong>Calendari:</strong> gennaio mescola recuperi e nuove giornate: controlla stagione e fonte.", "<strong>Locale:</strong> preferiti e note restano sul dispositivo, senza account.", "<strong>Giovanili:</strong> ripresa con rispetto per tempi di crescita e scuola."],"Checklist originale di inizio anno, senza dati inventati."]);
addExtraPanel("squadre",["Squadre omonime: non confonderle",["<strong>Città:</strong> stessa denominazione in luoghi diversi indica società diverse.", "<strong>Stagione:</strong> categoria e girone cambiano negli anni: leggi sempre l'annata del dataset.", "<strong>Verifica:</strong> registri ufficiali e comitato competente per l'affiliazione."],"Guida originale all'indice squadre da fonti licenziate."]);
addExtraPanel("talenti",["Talenti: risultati, non etichette",["<strong>Fatti:</strong> gare, categorie e percorso verificabile dalle fonti collegate.", "<strong>Niente pronostici:</strong> nessuna previsione sul futuro di un giovane.", "<strong>Minori:</strong> solo fatti sportivi pubblici, niente foto o contatti."],"Regole originali Talenti a tutela dei giovani."]);
addExtraPanel("calcio-italiano",["Coppe e playoff: formati diversi",["<strong>Regolamento:</strong> ogni competizione ha formato e criteri propri, stagione per stagione.", "<strong>Playoff:</strong> previsti solo dove il regolamento li prevede, non ovunque.", "<strong>Ufficiale:</strong> date e accoppiamenti solo da lega, LND o comitato."],"Definizioni generali originali, nessun calendario inventato."]);
addExtraPanel("multisport",["Attrezzatura: iniziare senza spendere troppo",["<strong>Prova:</strong> chiedi alla società se presta attrezzatura per le prime lezioni.", "<strong>Sicurezza:</strong> protezioni e certificato medico non sono optional.", "<strong>Federazione:</strong> regole su materiali e categorie sul sito ufficiale."],"Guida originale multisport, zero budget come principio."]);
addExtraPanel("media",["Highlights e riassunti: diritti chiari",["<strong>Canali ufficiali:</strong> riassunti solo da leghe, federazioni ed emittenti autorizzate.", "<strong>Riutilizzo:</strong> scaricare e ripubblicare video altrui viola i diritti.", "<strong>Qui:</strong> collegamenti ufficiali, nessuno stream incorporato."],"Guida originale sui contenuti audiovisivi."]);
addExtraPanel("fanta",["Mercato di riparazione al fantacalcio",["<strong>Regole lega:</strong> finestre e crediti concordati prima, per iscritto.", "<strong>Notizie:</strong> trasferimenti veri solo da comunicati ufficiali.", "<strong>Equilibrio:</strong> non smantellare la rosa per una sola giornata.", "<strong>Gioco:</strong> divertimento locale, nessuna promessa di vincita."],"Guida originale fantacalcio locale."]);
addExtraPanel("pagelle",["Pagelle: arbitro e contesto",["<strong>Decisioni:</strong> valuta l'episodio, non la persona.", "<strong>Contesto:</strong> ritmo, campo e posta in palio influenzano la gara.", "<strong>Locale:</strong> le tue pagelle restano sul dispositivo."],"Regole originali per pagelle rispettose."]);
addExtraPanel("quiz",["Quiz: imparare dagli errori",["<strong>Rileggi:</strong> dopo l'errore cerca la regola sul sito della federazione.", "<strong>Record:</strong> miglior punteggio salvato solo in locale.", "<strong>Domande:</strong> originali, cultura sportiva generale."],"Contenuto originale del quiz."]);
addExtraPanel("inclusione",["Genitori a bordo campo",["<strong>Tifo:</strong> incoraggiare senza sostituirsi a tecnici e arbitri.", "<strong>Minori:</strong> niente foto o video pubblicati senza autorizzazione.", "<strong>Dialogo:</strong> dubbi e problemi si portano alla società, con calma."],"Guida originale per famiglie e società."]);
addExtraPanel("locale",["Campi e impianti del territorio",["<strong>Gestore:</strong> orari e prenotazioni solo da comune o gestore ufficiale.", "<strong>Accessibilità:</strong> verifica ingressi, spogliatoi e tribune.", "<strong>Qui:</strong> registri ufficiali, nessun censimento inventato."],"Guida originale sport locale."]);
addExtraPanel("community",["Bacheche locali: usarle bene",["<strong>Oggi:</strong> annunci ed eventi sono locali, senza pubblicazione.", "<strong>Scadenza:</strong> imposta una data e nascondi gli scaduti.", "<strong>Privacy:</strong> niente telefoni o dati personali nelle schede."],"Regole originali delle bacheche locali."]);
addExtraPanel("notizie",["Interviste: contesto e virgolette",["<strong>Domanda completa:</strong> una risposta senza domanda può ingannare.", "<strong>Traduzioni:</strong> dichiarazioni tradotte vanno verificate alla fonte.", "<strong>Qui:</strong> directory ufficiale, nessun testo copiato."],"Guida originale di lettura critica."]);
addExtraPanel("storia",["Record: come citarli correttamente",["<strong>Competizione e periodo:</strong> un record senza contesto non dice nulla.", "<strong>Formati cambiati:</strong> stagioni lontane non sono sempre confrontabili.", "<strong>Fonti:</strong> archivi aperti e albi ufficiali con attribuzione."],"Metodo originale per la storia sportiva."]);
addExtraPanel("progetto",["Verso la pubblicazione 2.2",["<strong>Anteprima:</strong> branch separato, pubblico 2.1 intoccato.", "<strong>Verifica:</strong> test verdi e controllo dal vivo prima di decidere.", "<strong>Decisione:</strong> pubblicazione solo con esplicita approvazione di Matteo."],"Stato originale del progetto, nessuna data promessa."]);
addExtraPanel("home",["Inverno sportivo in piazza",["<strong>Calendari:</strong> tra recuperi e giornate regolari controlla sempre stagione, fonte e data di aggiornamento.","<strong>Al chiuso:</strong> palestre e piscine richiedono prenotazioni e regole del gestore, non improvvisazioni.","<strong>Comunità:</strong> tifo e partecipazione restano rispettosi anche nelle giornate più fredde."],"Checklist originale stagionale, senza previsioni meteo o dati inventati."]);
addExtraPanel("risultati",["Orari e fusi nelle gare",["<strong>Ora locale:</strong> calendari internazionali possono mostrare orari del paese ospitante.","<strong>Verifica:</strong> per appuntamenti ufficiali fanno fede lega, federazione e comunicati.","<strong>Ritardo:</strong> una fonte aperta aggiornata dopo la gara non è una diretta."],"Guida originale alla lettura degli orari, nessun dato live promesso."]);
addExtraPanel("squadre",["Derby e rivalità rispettose",["<strong>Storia:</strong> una rivalità si racconta con fatti e contesto, non con insulti.","<strong>Giovani:</strong> nei derby giovanili tutela e fair play vengono prima del risultato.","<strong>Indice:</strong> nomi simili o città vicine non rendono due società la stessa."],"Regole originali per raccontare le rivalità senza odio sportivo."]);
addExtraPanel("calcio-italiano",["Giovanili e prime squadre",["<strong>Percorso:</strong> categorie giovanili e prima squadra hanno regole e obiettivi diversi.","<strong>Scuola:</strong> crescita sportiva e studio devono poter convivere.","<strong>Ufficiale:</strong> tesseramenti e passaggi solo secondo norme FIGC e comitati."],"Definizioni generali originali, nessun percorso individuale promesso."]);
addExtraPanel("multisport",["Sport outdoor e meteo",["<strong>Sicurezza:</strong> temporali, ghiaccio e caldo estremo possono fermare attività e gare.","<strong>Decisioni:</strong> sospensioni e recuperi li stabiliscono organizzatori e ufficiali di gara.","<strong>Attrezzatura:</strong> abbigliamento adeguato e acqua non sostituiscono il buon senso."],"Indicazioni generali originali, non previsioni meteorologiche."]);
addExtraPanel("media",["Radio e cronache audio",["<strong>Diritti:</strong> anche le cronache audio dipendono da autorizzazioni e territori.","<strong>Accessibilità:</strong> l'audio aiuta chi non può guardare uno schermo, se ben descritto.","<strong>Qui:</strong> solo collegamenti a emittenti e canali ufficiali."],"Guida originale sui contenuti audio sportivi."]);
addExtraPanel("fanta",["Capitano e vice al fantacalcio",["<strong>Regole lega:</strong> bonus, malus e sostituzioni vanno fissati prima dell'inizio.","<strong>Scelta:</strong> continuità di impiego conta più di una singola giornata brillante.","<strong>Gioco:</strong> in questa pagina nessun denaro reale e nessuna promessa."],"Guida originale fantacalcio locale."]);
addExtraPanel("pagelle",["Pagelle dopo una sconfitta",["<strong>Respiro:</strong> votare a caldo amplifica rabbia e delusione.","<strong>Prestazione:</strong> giudica scelte e impegno nella gara, non la persona.","<strong>Giovani:</strong> dopo una sconfitta servono misura e incoraggiamento."],"Regole originali per pagelle rispettose anche nelle giornate storte."]);
addExtraPanel("quiz",["Quiz in famiglia",["<strong>Turni:</strong> una domanda a testa rende il gioco più equilibrato.","<strong>Spiegazioni:</strong> dopo la risposta, cercate insieme la regola ufficiale.","<strong>Record:</strong> il punteggio personale resta salvato solo sul dispositivo."],"Contenuto originale del quiz, domande di cultura sportiva generale."]);
addExtraPanel("inclusione",["Trasporti per andare a giocare",["<strong>Accesso:</strong> fermate, parcheggi e percorsi senza barriere vanno verificati prima.","<strong>Tempi:</strong> arrivare con margine riduce stress per atleti e famiglie.","<strong>Informazioni:</strong> gestori e società sono la fonte per servizi e variazioni."],"Guida originale sull'accessibilità del viaggio sportivo."]);
addExtraPanel("locale",["Palestre scolastiche e orari",["<strong>Concessioni:</strong> l'uso fuori dall'orario scolastico dipende da accordi e regolamenti.","<strong>Responsabilità:</strong> referente, pulizia e custodia degli spazi devono essere chiari.","<strong>Qui:</strong> registri e collegamenti ufficiali, nessun elenco inventato."],"Guida originale sport locale e impianti condivisi."]);
addExtraPanel("community",["Eventi in piazza senza spam",["<strong>Chiarezza:</strong> titolo, luogo, data e organizzatore devono essere verificabili.","<strong>Privacy:</strong> niente telefoni, indirizzi privati o dati di minori nelle schede.","<strong>Oggi:</strong> le bacheche restano locali e non pubblicano nulla."],"Regole originali per eventi e annunci locali."]);
addExtraPanel("notizie",["Statistiche citate nelle notizie",["<strong>Definizione:</strong> chiediti cosa misura davvero il numero citato.","<strong>Campione:</strong> poche gare o avversari deboli possono gonfiare una media.","<strong>Fonte:</strong> dataset, stagione e metodo devono essere dichiarati."],"Guida originale alla lettura critica dei numeri nello sport."]);
addExtraPanel("storia",["Musei e sale trofei",["<strong>Memoria:</strong> cimeli e trofei raccontano persone e comunità, non solo vittorie.","<strong>Verifica:</strong> date e attribuzioni vanno controllate su archivi e fonti primarie.","<strong>Foto:</strong> immagini storiche possono avere diritti anche se circolano online."],"Metodo originale per la storia sportiva e i suoi archivi."]);
addExtraPanel("progetto",["Controllo qualità prima del lancio",["<strong>Test:</strong> validate e unit verdi prima di ogni caricamento in anteprima.","<strong>Dal vivo:</strong> la verifica sul sito conta più del solo codice caricato.","<strong>Decisione:</strong> pubblicazione 2.2 solo con esplicita approvazione di Matteo."],"Metodo originale del progetto, nessuna data di lancio promessa."]);
addExtraPanel("home",["La piazza in tasca: usare il telefono bene",["<strong>Schermo piccolo:</strong> menu e ricerca restano raggiungibili anche da mobile, senza account.","<strong>Connessione lenta:</strong> le pagine locali si aprono anche con dati salvati sul dispositivo.","<strong>Condivisione:</strong> i collegamenti alle sezioni si possono inviare senza esporre note private."],"Guida originale all'uso mobile di PiazzaSportiva."]);
addExtraPanel("risultati",["Giornate regolari e turni infrasettimanali",["<strong>Calendario:</strong> anticipi e posticipi li decidono lega e diritti televisivi, non la fonte aperta.","<strong>Recuperi:</strong> una gara spostata resta legata alla giornata originaria nelle classifiche.","<strong>Verifica:</strong> orari ufficiali solo da comunicati di lega e federazione."],"Definizioni generali originali, nessun orario inventato."]);
addExtraPanel("squadre",["Colori sociali e maglie senza loghi",["<strong>Identità:</strong> i colori raccontano una società anche senza stemmi ufficiali.","<strong>Diritti:</strong> loghi e marchi dei club non si usano senza autorizzazione verificata.","<strong>Qui:</strong> schede testuali con fonte e stagione, nessun marchio copiato."],"Regole originali sui marchi: niente loghi senza diritti."]);
addExtraPanel("calcio-italiano",["Coppe nazionali e categorie",["<strong>Partecipanti:</strong> ogni coppa ha criteri di ammissione propri, da regolamento ufficiale.","<strong>Sorteggi:</strong> tabelloni e date diventano ufficiali solo con comunicato dell'organizzatore.","<strong>Qui:</strong> struttura e collegamenti ufficiali, dati solo da fonti licenziate."],"Mappa originale delle competizioni, nessun tabellone inventato."]);
addExtraPanel("multisport",["Arbitri e ufficiali di gara",["<strong>Ruolo:</strong> senza ufficiali qualificati molte gare non possono disputarsi regolarmente.","<strong>Formazione:</strong> corsi e tesseramenti passano da federazioni e comitati ufficiali.","<strong>Rispetto:</strong> contestare una decisione non giustifica insulti, mai con i giovani."],"Guida originale sul rispetto degli ufficiali di gara."]);
addExtraPanel("media",["Fotografie sportive e diritti",["<strong>Autore:</strong> una foto online ha quasi sempre un autore e condizioni d'uso.","<strong>Minori:</strong> immagini di ragazzi richiedono tutele e consensi rafforzati.","<strong>Qui:</strong> nessuna foto copiata, solo collegamenti a canali ufficiali."],"Guida originale sui diritti delle immagini sportive."]);
addExtraPanel("fanta",["Mercato di riparazione senza fretta",["<strong>Lista prima:</strong> ruoli scoperti e budget residuo vanno scritti prima delle offerte.","<strong>Regole lega:</strong> svincoli, scambi e finestre devono essere uguali per tutti.","<strong>Gioco:</strong> fantacalcio locale, nessun denaro reale e nessuna promessa."],"Guida originale fantacalcio locale."]);
addExtraPanel("pagelle",["Pagelle e statistiche insieme",["<strong>Numeri:</strong> gol e assist non raccontano marcature, coperture e sacrificio.","<strong>Contesto:</strong> avversario, ruolo e momento della gara pesano nel voto.","<strong>Giovani:</strong> misura e incoraggiamento, mai etichette definitive."],"Regole originali per pagelle equilibrate."]);
addExtraPanel("quiz",["Imparare dagli errori del quiz",["<strong>Rileggi:</strong> dopo un errore cerca la regola o la fonte ufficiale collegata.","<strong>Record:</strong> punteggio e tempo restano solo sul tuo dispositivo.","<strong>Domande:</strong> cultura sportiva generale, nessuna scommessa e nessun premio."],"Contenuto originale del quiz PiazzaSportiva."]);
addExtraPanel("inclusione",["Accompagnatori e assistenza in tribuna",["<strong>Posti:</strong> disponibilità e prenotazioni dipendono da impianto e organizzatore.","<strong>Accessi:</strong> percorsi senza barriere e servizi vanno verificati prima dell'evento.","<strong>Informazioni:</strong> società e gestore sono la fonte ufficiale per l'assistenza."],"Guida originale sull'accessibilità degli eventi sportivi."]);
addExtraPanel("locale",["Campetti di quartiere e cura degli spazi",["<strong>Regole:</strong> orari, rumore e uso condiviso dipendono da comune e gestore.","<strong>Cura:</strong> lasciare pulito e segnalare danni tiene vivo uno spazio di tutti.","<strong>Qui:</strong> registri ufficiali, nessun censimento inventato degli impianti."],"Guida originale sport locale e spazi condivisi."]);
addExtraPanel("community",["Foto e privacy nelle bacheche",["<strong>Consenso:</strong> volti di minori e targhe non vanno pubblicati senza autorizzazione.","<strong>Dati personali:</strong> telefoni e indirizzi privati restano fuori dalle schede.","<strong>Oggi:</strong> bacheche locali sul dispositivo, nessuna pubblicazione."],"Regole originali di privacy per le bacheche locali."]);
addExtraPanel("notizie",["Social network e notizie sportive",["<strong>Account ufficiali:</strong> verifica nome e collegamenti dal sito della società o federazione.","<strong>Velocità:</strong> un post virale non è una conferma: cerca il comunicato.","<strong>Minori:</strong> niente voci o contatti privati su atleti giovani."],"Guida originale alla verifica delle notizie sui social."]);
addExtraPanel("storia",["Albi d'oro e verifiche incrociate",["<strong>Confronto:</strong> due fonti indipendenti valgono più di una pagina copiata.","<strong>Formati:</strong> titoli di epoche diverse vanno citati con competizione e stagione.","<strong>Licenze:</strong> dataset aperti e fonti primarie con attribuzione sempre."],"Metodo originale per la storia sportiva."]);
addExtraPanel("progetto",["Dopo la 2.2: cosa resta da decidere",["<strong>Pubblicazione:</strong> solo con esplicita approvazione di Matteo, dopo verifica dal vivo.","<strong>Dati:</strong> nuove categorie solo con fonti licenziate o permessi scritti.","<strong>Residui:</strong> token risultati aggiornati e icone PNG restano passi manuali noti."],"Stato originale del progetto, nessuna data promessa."]);
const analyticsConfig={provider:"Cloudflare Web Analytics",enabled:false,siteToken:null,cookies:false,profiling:false,note:"Predisposto senza account ne chiavi: attivare solo dal pannello Cloudflare, poi aggiornare CSP e informativa privacy."};
function analyticsPanel(){return section("Misurare il traffico senza tracciare le persone")+'<div class="panel"><div class="row wrap"><strong>'+esc(analyticsConfig.provider)+'</strong>'+status(analyticsConfig.enabled?"Attivo":"Predisposto, non attivo",analyticsConfig.enabled)+'</div><p class="muted mini">Obiettivo: capire quante visite riceve PiazzaSportiva prima di valutare costi futuri, per esempio un\u2019API live a pagamento. Scelta predisposta: statistiche aggregate, <strong>nessun cookie pubblicitario, nessuna profilazione, nessuna chiave nel codice</strong>. Oggi non viene caricato nessuno script di analytics.</p><ul><li><strong>Ora:</strong> costo 0 \u20ac, nessun account collegato, nessun token.</li><li><strong>Attivazione futura:</strong> Matteo abilita Web Analytics in Cloudflare Pages; solo allora si inserisce il codice ufficiale e si aggiorna la CSP.</li><li><strong>Decisione live:</strong> si rivaluta solo con traffico misurato per alcune settimane.</li></ul><p class="mini"><a href="#legale">Privacy e regole</a> \u00b7 '+externalLink("https://developers.cloudflare.com/web-analytics/","Documentazione Cloudflare Web Analytics")+'</p></div>'}
function shareSitePanel(){return '<div class="panel"><div class="row wrap"><h3>Condividi PiazzaSportiva</h3>'+status("Gratis",true)+'</div><p class="muted mini">Il traffico cresce anche cos\u00ec: invia la piazza a chi segue lo sport locale. Nessun tracciamento dei clic di condivisione.</p><div class="row wrap"><button type="button" class="primary" data-share-site>Condividi il sito</button><span class="muted mini" id="share-site-msg" role="status"></span></div></div>'}
function sponsorMessage(name,city,interest){return "Ciao, sono "+(name||"[nome attivit\u00e0]")+(city?" di "+city:"")+". Vorrei informazioni sugli spazi sponsor locali di PiazzaSportiva"+(interest?" ("+interest+")":"")+". Potete indicarmi formati disponibili, durata e condizioni? Grazie."}
function sponsorPage(){return heading("Sponsor locali","Societ\u00e0, impianti e attivit\u00e0 del territorio: visibilit\u00e0 trasparente nella piazza, senza prezzi inventati.")
+'<div class="panel"><div class="row wrap"><h3>Spazi in preparazione</h3>'+status("Contatti predisposti",true)+'</div><p>PiazzaSportiva sta crescendo a costo zero: prima traffico e contenuti utili, poi eventuali sponsor. Questa pagina predispone formati e regole; <strong>non pubblica prezzi, pacchetti o promesse di visite</strong> finch\u00e9 non ci saranno dati misurati e condizioni approvate da Matteo.</p><div class="grid sponsor-grid"><article class="panel sponsor-card"><h3>Chi pu\u00f2 esserci</h3><ul><li>Societ\u00e0 e associazioni sportive locali</li><li>Impianti, palestre e centri sportivi</li><li>Negozi di articoli sportivi e servizi per famiglie</li><li>Attivit\u00e0 del territorio coerenti con lo sport</li></ul></article><article class="panel sponsor-card"><h3>Formati possibili</h3><ul><li>Scheda sponsor etichettata come tale</li><li>Presenza in sezioni locali o eventi</li><li>Supporto a guide e storie del territorio</li><li>Nessun contenuto pubblicitario mascherato da notizia</li></ul></article><article class="panel sponsor-card"><h3>Regole chiare</h3><ul><li>Indipendenza editoriale e fonti sempre dichiarate</li><li>Niente scommesse/bookmaker e niente messaggi rivolti ai minori</li><li>Loghi solo con autorizzazione del titolare</li><li>Prezzo su accordo, solo in un\u2019offerta scritta approvata</li></ul></article></div></div>'
+section("Prepara il messaggio di contatto")+'<div class="panel"><p class="muted mini">Il modulo \u00e8 solo locale: non invia nulla, non salva dati e non crea un account. Compila, copia il testo e invialo dal canale che Matteo indicher\u00e0 quando i contatti sponsor saranno attivi.</p><div class="fields"><label>Nome attivit\u00e0<input id="sponsor-name" maxlength="80" autocomplete="organization" placeholder="Es. Polisportiva Aurora"></label><label>Comune<input id="sponsor-city" maxlength="60" autocomplete="address-level2" placeholder="Es. Sava"></label><label>Interesse<select id="sponsor-interest"><option value="">Informazioni generali</option><option>Scheda sponsor locale</option><option>Eventi e tornei</option><option>Sport giovanile e inclusione</option><option>Impianti e servizi</option></select></label></div><p><button type="button" class="primary" data-copy-sponsor>Copia messaggio</button> <span class="muted mini" id="sponsor-copy-msg" role="status"></span></p><p class="muted mini" id="sponsor-preview">'+esc(sponsorMessage("","",""))+'</p></div>'
+shareSitePanel()+shareToolkitPanel()+recentPanel()+analyticsPanel()}
document.addEventListener("input",e=>{if(["sponsor-name","sponsor-city","sponsor-interest"].includes(e.target.id)){const p=$("#sponsor-preview");if(p)p.textContent=sponsorMessage($("#sponsor-name")?.value.trim(),$("#sponsor-city")?.value.trim(),$("#sponsor-interest")?.value)}});
document.addEventListener("click",async e=>{
const copy=e.target.closest("[data-copy-sponsor]");
if(copy){const msg=$("#sponsor-copy-msg");try{await navigator.clipboard.writeText(sponsorMessage($("#sponsor-name")?.value.trim(),$("#sponsor-city")?.value.trim(),$("#sponsor-interest")?.value));if(msg)msg.textContent="Messaggio copiato \u2713"}catch{if(msg)msg.textContent="Copia non riuscita: seleziona il testo di anteprima."}return}
const share=e.target.closest("[data-share-site]");
if(share){const msg=$("#share-site-msg"),url="https://piazzasportiva.pages.dev/",text="PiazzaSportiva \u00b7 Una piazza per tutto lo sport: calcio italiano, multisport, talenti e link diretti per le partite in tempo reale.";try{if(navigator.share){await navigator.share({title:"PiazzaSportiva",text,url});if(msg)msg.textContent="Condivisione avviata \u2713"}else{await navigator.clipboard.writeText(text+" "+url);if(msg)msg.textContent="Link copiato negli appunti \u2713"}}catch{if(msg)msg.textContent="Condivisione annullata o non disponibile."}}
});
const shareChannels=[["whatsapp","WhatsApp"],["telegram","Telegram"],["email","Email"],["copia","Copia messaggio"]];
function inviteMessage(channel){const base="Ti segnalo PiazzaSportiva, una piazza per tutto lo sport: calcio italiano dalla Serie A alla Terza Categoria, multisport, talenti e link diretti gratuiti per le partite in tempo reale. https://piazzasportiva.pages.dev/";return channel==="email"?"Oggetto: PiazzaSportiva\n\nCiao,\n"+base+"\n\nA presto":base}
function shareChannelUrl(channel){const text=encodeURIComponent(inviteMessage(channel)),url=encodeURIComponent("https://piazzasportiva.pages.dev/");if(channel==="whatsapp")return "https://wa.me/?text="+text;if(channel==="telegram")return "https://t.me/share/url?url="+url+"&text="+text;if(channel==="email")return "mailto:?subject="+encodeURIComponent("PiazzaSportiva · Una piazza per tutto lo sport")+"&body="+text;return "#progetto"}
function shareToolkitPanel(){return '<div class="panel"><h3>Invita nella piazza</h3><p class="muted mini">Messaggi pronti, generati sul dispositivo: nessun tracciamento, nessun invio automatico, decidi tu a chi mandarli.</p><div class="row wrap">'+shareChannels.map(([id,label])=>id==="copia"?'<button type="button" data-copy-invite>Copia messaggio</button>':'<a class="button" target="_blank" rel="noopener" href="'+shareChannelUrl(id)+'">Condividi su '+label+'</a>').join("")+'<span class="muted mini" id="invite-msg" role="status"></span></div><p class="mini muted">'+esc(inviteMessage("copia"))+'</p></div>'}
const recentKey="piazzasportiva-recenti-v1";
function recentSections(){try{const x=JSON.parse(localStorage.getItem(recentKey)||"[]");return Array.isArray(x)?x.filter(v=>typeof v==="string").slice(0,6):[]}catch{return[]}}
function recordRecent(page){if(!page||page==="home")return;try{const list=[page,...recentSections().filter(x=>x!==page)].slice(0,6);localStorage.setItem(recentKey,JSON.stringify(list))}catch{}}
function recentPanel(){const list=recentSections();return '<div class="panel"><h3>Continua da dove eri</h3>'+(list.length?'<div class="row wrap">'+list.map(id=>link(id,id.replaceAll("-"," "))).join("")+'</div>':'<p class="muted mini">Le ultime sezioni visitate appariranno qui, salvate solo su questo dispositivo.</p>')+'<p class="mini"><button type="button" data-clear-recent>Cancella recenti locali</button></p></div>'}
window.addEventListener("hashchange",()=>{try{recordRecent(route().page)}catch{}});
document.addEventListener("click",async e=>{const c=e.target.closest("[data-copy-invite]");if(c){const m=$("#invite-msg");try{await navigator.clipboard.writeText(inviteMessage("copia"));if(m)m.textContent="Messaggio copiato ✓"}catch{if(m)m.textContent="Copia non riuscita."}return}const x=e.target.closest("[data-clear-recent]");if(x){try{localStorage.removeItem(recentKey)}catch{}render()}});
function localDataAudit(){let keys=[];try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith("piazzasportiva"))keys.push(k)}}catch{}const bytes=keys.reduce((a,k)=>{try{return a+(localStorage.getItem(k)||"").length*2}catch{return a}},0);return{keys:keys.sort(),count:keys.length,bytesApprox:bytes}}
function localDataPanel(){const a=localDataAudit();return '<div class="panel"><h3>Dati locali su questo dispositivo</h3><p class="muted mini">Audit locale senza invio dati: '+a.count+' chiavi PiazzaSportiva, circa '+Math.ceil(a.bytesApprox/1024)+' KB in localStorage. Nessun account, nessun cookie pubblicitario.</p><div class="row wrap"><button type="button" data-export-local-audit>Esporta riepilogo JSON</button><button type="button" data-clear-recent>Cancella solo recenti</button></div><p class="mini muted" id="local-audit-msg" role="status"></p></div>'}
function sectionSharePanel(){const page=(typeof route==="function"?route().page:"home")||"home";const url="https://piazzasportiva.pages.dev/#"+page;return '<div class="panel"><h3>Condividi questa sezione</h3><p class="muted mini">Link diretto senza parametri di tracciamento: '+esc(url)+'</p><div class="row wrap"><button type="button" data-copy-section-link="'+esc(url)+'">Copia link sezione</button><button type="button" data-print-section>Stampa / salva PDF</button><span class="muted mini" id="section-share-msg" role="status"></span></div></div>'}
function siteHealthPanel(){const rows=[["Budget servizi esterni","0 €"],["Analytics",analyticsConfig.enabled?"Attivo":"Predisposto, non attivo"],["Live interno",liveProviderConfig.provider||"Non attivo: solo link diretti"],["Widget Sofascore",liveProviderConfig.widgetSlotEnabled?"Attivo":"Non attivo"],["Dati locali","Solo sul dispositivo"]];return '<div class="panel"><h3>Salute del sito</h3>'+rows.map(([k,v])=>'<div class="listrow"><div><b>'+esc(k)+'</b></div><span class="muted mini">'+esc(v)+'</span></div>').join("")+'<p class="mini muted">Controllo trasparente della configurazione: nessuna chiave nel codice pubblico.</p><p><button type="button" data-health-csv>Esporta salute sito CSV</button></p></div>'}
document.addEventListener("click",async e=>{
const ex=e.target.closest("[data-export-local-audit]");if(ex){const a=localDataAudit();const blob=new Blob([JSON.stringify({generated:new Date().toISOString(),count:a.count,bytesApprox:a.bytesApprox,keys:a.keys},null,2)],{type:"application/json"});const aEl=document.createElement("a");aEl.href=URL.createObjectURL(blob);aEl.download="piazzasportiva-dati-locali.json";aEl.click();setTimeout(()=>URL.revokeObjectURL(aEl.href),1000);const m=$("#local-audit-msg");if(m)m.textContent="Riepilogo esportato ✓";return}
const cp=e.target.closest("[data-copy-section-link]");if(cp){const m=$("#section-share-msg");try{await navigator.clipboard.writeText(cp.dataset.copySectionLink);if(m)m.textContent="Link copiato ✓"}catch{if(m)m.textContent="Copia non riuscita."}return}
const pr=e.target.closest("[data-print-section]");if(pr){window.print()}
});
const auditTools=[["Collegamenti","node tools/link-audit.mjs","Solo HTTPS, domini e duplicati"],["SEO","node tools/seo-audit.mjs","Meta, canonical, JSON-LD, sitemap"],["Accessibilità","node tools/a11y-audit.mjs","Lang, focus, aria, noopener"],["Performance","node tools/perf-audit.mjs","Budget dimensioni statiche"],["Sicurezza","node tools/security-audit.mjs","Header, CSP, segreti, link esterni"],["PWA","node tools/pwa-audit.mjs","Manifest, icone, service worker"],["Completo","node tools/audit-all.mjs","Tutti gli audit in sequenza"]];
function auditCenterPanel(){return '<div class="panel"><h3>Centro audit locale (0 €)</h3><p class="muted mini">Controlli ripetibili sul codice, senza servizi esterni né chiavi. Copia un comando ed eseguilo nella cartella del progetto.</p>'+auditTools.map(([n,c,d])=>'<div class="listrow"><div><b>'+esc(n)+'</b><div class="muted mini">'+esc(d)+' · <code>'+esc(c)+'</code></div></div><button type="button" data-copy-audit="'+esc(c)+'">Copia</button></div>').join("")+'<p class="mini muted" id="audit-msg" role="status"></p></div>'}
function releaseReadinessRows(){return [["Anteprima separata dal pubblico","Pronto","Branch release/2.4, nessuna pubblicazione automatica"],["Budget servizi esterni","0 €","Nessuna API a pagamento attiva"],["Analytics","Non attivo","Predisposto, da attivare solo con approvazione"],["Live interno","Non attivo","Solo link diretti Diretta/Sofascore/Futbol24"],["Risultati aggiornati","Da verificare","football-data.org ritardato; token da reinserire pulito se HTTP 400"],["Icone PNG e workflow","Manuale","Caricamento via GitHub web, il connettore non li trasporta"],["Dati categorie inferiori","Solo link ufficiali","In attesa di fonte gratuita licenziata"],["Pubblicazione 2.4","Decisione di Matteo","Solo con esplicito pubblica/merge"]]}
function releaseReadinessPanel(){const rows=releaseReadinessRows();return '<div class="panel"><h3>Preparazione al rilascio 2.4</h3><p class="muted mini">Checklist trasparente: cosa è pronto, cosa resta manuale e cosa decide Matteo. Esportabile in locale, nessun invio.</p>'+rows.map(([a,b,c])=>'<div class="listrow"><div><b>'+esc(a)+'</b><div class="muted mini">'+esc(c)+'</div></div><span class="muted mini">'+esc(b)+'</span></div>').join("")+'<div class="row wrap"><button type="button" data-export-readiness>Esporta checklist Markdown</button><button type="button" data-export-readiness-csv>Esporta CSV</button></div><p class="mini muted" id="readiness-msg" role="status"></p></div>'}
function readinessMarkdown(){return "# PiazzaSportiva 2.4 — preparazione al rilascio\n\n"+releaseReadinessRows().map(([a,b,c])=>"- **"+a+"**: "+b+" — "+c).join("\n")+"\n\nAnteprima: https://release-2-4.piazzasportiva.pages.dev/\nPubblico: https://piazzasportiva.pages.dev/\n"}
document.addEventListener("click",async e=>{
const cp=e.target.closest("[data-copy-audit]");if(cp){const m=$("#audit-msg");try{await navigator.clipboard.writeText(cp.dataset.copyAudit);if(m)m.textContent="Comando copiato ✓"}catch{if(m)m.textContent="Copia non riuscita."}return}
const ex=e.target.closest("[data-export-readiness]");if(ex){const blob=new Blob([readinessMarkdown()],{type:"text/markdown;charset=utf-8"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="piazzasportiva-2.4-checklist.md";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);const m=$("#readiness-msg");if(m)m.textContent="Checklist esportata ✓";return}
const csv=e.target.closest("[data-export-readiness-csv]");if(csv&&typeof downloadCsv==="function")downloadCsv("piazzasportiva-2.4-checklist.csv",[["Voce","Stato","Nota"],...releaseReadinessRows()]);
});
function giocateTotals(){const items=[...giocateRegistro,...giocateGennaio];const puntato=items.reduce((s,g)=>s+g[2],0),incassato=items.reduce((s,g)=>s+g[3],0),vinte=items.filter(g=>g[4]==="Vinta").length;return{count:items.length,vinte,perse:items.length-vinte,puntato,incassato,utile:incassato-puntato,roi:puntato?(incassato-puntato)/puntato*100:0}}
function whatsNew24Panel(){const t=giocateTotals();return '<div class="panel"><h3>Novità 2.4 in anteprima</h3><div class="grid tiles">'+tile("giocate","Giocate aggiornate","Gennaio 2027 · totale "+euro(t.utile)+" · 18+","◎")+tile("aggiornati","Live 0 €","Link diretti, nessun costo attivo","◉")+tile("sponsor","Sponsor locali","Prezzo solo su accordo scritto","◇")+tile("progetto","Audit locali","Controlli ripetibili senza servizi esterni","✓")+'</div><p class="mini muted">Anteprima separata: il sito pubblico resta la 2.3 finché Matteo non approva la pubblicazione.</p></div>'}
function giocateTotalCsvRows(){return [["Data","Giocata","Puntata","Incasso","Esito"],...[...giocateRegistro,...giocateGennaio].map(g=>[g[0],g[1],g[2],g[3],g[4]])]}
function version24Panel(){return '<div class="panel"><h3>Versione e cache</h3><p class="muted mini">BETA 2.4 · cache piazzasportiva-v2.4.133 · asset versionati. Se vedi ancora la 2.3, applica “Aggiorna ora” quando compare.</p></div>'}
document.addEventListener("click",e=>{const b=e.target.closest("[data-giocate-total-csv]");if(b&&typeof downloadCsv==="function")downloadCsv("piazzasportiva-giocate-totale.csv",giocateTotalCsvRows())});
const agendaKey="piazzasportiva-agenda-v1";let agendaQuery="";
function agendaFiltered(list,q){const n=normText(q||"");return list.map((i,x)=>({...i,x})).filter(i=>!n||normText(i.title+" "+i.day).includes(n))}
function agendaItems(){try{const x=JSON.parse(localStorage.getItem(agendaKey)||"[]");return Array.isArray(x)?x.filter(i=>i&&typeof i.title==="string"&&typeof i.day==="string").slice(0,30):[]}catch{return[]}}
function agendaAdd(title,day){const t=String(title||"").trim().slice(0,80),d=String(day||"").trim().slice(0,30);if(!t||!d)return agendaItems();const cur=agendaItems();if(cur.some(i=>normText(i.title)===normText(t)&&normText(i.day)===normText(d)))return cur;const list=[...cur,{title:t,day:d}].slice(0,30);try{localStorage.setItem(agendaKey,JSON.stringify(list))}catch{}return list}
function agendaPanel(){const list=agendaItems(),shown=agendaFiltered(list,agendaQuery);return '<div class="panel"><h3>La mia agenda sportiva (locale)</h3><p class="muted mini">Promemoria sul dispositivo, nessun account e nessun invio: partite da seguire, allenamenti, scadenze. Massimo 30 voci.</p><div class="fields"><label>Cosa<input id="agenda-title" maxlength="80" placeholder="Es. Seguire la squadra del paese"></label><label>Quando<input id="agenda-day" maxlength="30" placeholder="Es. Domenica 15:00"></label><label>Cerca in agenda<input id="agenda-search" maxlength="40" value="'+esc(agendaQuery)+'" placeholder="Es. domenica, allenamento"></label></div><p><button type="button" class="primary" data-agenda-add>Aggiungi promemoria</button> <button type="button" data-agenda-csv>Esporta agenda CSV</button> <button type="button" data-agenda-ics>Esporta agenda ICS</button> <button type="button" data-agenda-clear>Svuota agenda</button> <span class="muted mini" id="agenda-msg" role="status">'+shown.length+' di '+list.length+' promemoria</span></p>'+(shown.length?shown.map(i=>'<div class="listrow"><div><b>'+esc(i.title)+'</b><div class="muted mini">'+esc(i.day)+'</div></div><button type="button" data-agenda-del="'+i.x+'">Rimuovi</button></div>').join(""):'<p class="muted mini">'+(list.length?'Nessun promemoria con questa ricerca.':'Nessun promemoria: aggiungi il primo qui sopra.')+'</p>')+'</div>'}
function trafficBreakEven(visits,rpm,cost){const v=Math.max(0,Number(visits)||0),r=Math.max(0,Number(rpm)||0),c=Math.max(0,Number(cost)||0);const revenue=v/1000*r;return{revenue,needed:r>0?Math.ceil(c/r*1000):null,surplus:revenue-c}}
function trafficScenarioRows(cost){return [["Guadagno ogni 1.000 visite (€)","Visite/mese per pareggio","Costo API (€/mese)"],...[2,5,10,20].map(r=>[r,trafficBreakEven(0,r,cost).needed,Number(cost)||0])]}
function trafficPanel(){const s=trafficSaved(),b=trafficBreakEven(s.visits,s.rpm,s.cost);return '<div class="panel"><h3>Quando conviene il live a pagamento?</h3><p class="muted mini">Stima educativa, nessuna promessa di guadagno: con i valori salvati in locale, la pubblicità varrebbe circa '+euro(b.revenue)+'/mese contro il costo API indicato. Sotto quel traffico, strategia 0 €.</p><div class="fields"><label>Visite al mese<input id="traffic-visits" type="number" min="0" value="'+s.visits+'"></label><label>Guadagno ogni 1.000 visite (€)<input id="traffic-rpm" type="number" min="0" step="0.5" value="'+s.rpm+'"></label><label>Costo API live (€/mese)<input id="traffic-cost" type="number" min="0" value="'+s.cost+'"></label></div><p><button type="button" data-traffic-calc>Calcola pareggio</button> <button type="button" data-traffic-csv>Esporta scenari CSV</button> <button type="button" data-traffic-save>Salva scenario in locale</button> <span class="muted mini" id="traffic-msg" role="status"></span></p></div>'}
function sectionFinderPanel(){return '<div class="panel"><h3>Trova una sezione</h3><p class="muted mini">Filtra le sezioni del sito per nome, in locale e senza tracciamento. <span id=\"section-finder-count\">"+(nav.length-1)+" sezioni</span>.</p><p><button type="button" data-sections-csv>Esporta elenco sezioni CSV</button></p><label>Cerca sezione<input id="section-finder" maxlength="40" placeholder="Es. talenti, sponsor, quiz"></label><div class="row wrap" id="section-finder-results" style="margin-top:10px">'+nav.filter(n=>n[0]!=="home").map(n=>link(n[0],n[2])).join("")+'</div></div>'}
function prefsBackupRows(){return[["Chiave","Valore"],...localDataAudit().keys.map(k=>[k,(localStorage.getItem(k)||"").slice(0,200)])]}
function prefsSummary(){const a=localDataAudit();return{keys:a.keys.length,bytes:a.bytesApprox}}
function prefsBackupPanel(){const ps=prefsSummary();return '<div class="panel"><h3>Backup mirato delle preferenze</h3><p class="muted mini">Chiavi locali: '+ps.keys+' · dimensione stimata: '+ps.bytes+' byte.</p><p class="muted mini">Esporta in CSV le chiavi locali PiazzaSportiva (preferiti, recenti, agenda, preferenze) prima di cambiare telefono o browser. Nessun invio: il file resta tuo.</p><p><button type="button" data-prefs-csv>Esporta preferenze CSV</button> <button type="button" data-prefs-json>Esporta backup JSON</button> <span class="muted mini" id="prefs-msg" role="status"></span></p></div>'}
document.addEventListener("click",e=>{
const add=e.target.closest("[data-agenda-add]");if(add){agendaAdd($("#agenda-title")?.value,$("#agenda-day")?.value);render();return}
const del=e.target.closest("[data-agenda-del]");if(del){const list=agendaItems();list.splice(Number(del.dataset.agendaDel),1);try{localStorage.setItem(agendaKey,JSON.stringify(list))}catch{}render();return}
const ac=e.target.closest("[data-agenda-csv]");if(ac&&typeof downloadCsv==="function"){downloadCsv("piazzasportiva-agenda.csv",[["Cosa","Quando"],...agendaItems().map(i=>[i.title,i.day])]);return}
const tc=e.target.closest("[data-traffic-calc]");if(tc){const b=trafficBreakEven($("#traffic-visits")?.value,$("#traffic-rpm")?.value,$("#traffic-cost")?.value);const m=$("#traffic-msg");if(m)m.textContent="Stima pubblicità "+euro(b.revenue)+"/mese · pareggio a circa "+(b.needed===null?"—":b.needed.toLocaleString("it-IT"))+" visite/mese · differenza "+euro(b.surplus)+". Stima, non promessa.";return}
const pc=e.target.closest("[data-prefs-csv]");if(pc&&typeof downloadCsv==="function"){downloadCsv("piazzasportiva-preferenze.csv",prefsBackupRows());const m=$("#prefs-msg");if(m)m.textContent="Preferenze esportate ✓"}
});
function agendaIcs(){const escIcs=x=>String(x).replace(/\\/g,"\\\\").replace(/;/g,"\\;").replace(/,/g,"\\,").replace(/\n/g,"\\n");return "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//PiazzaSportiva//Agenda locale//IT\r\n"+agendaItems().map((i,x)=>"BEGIN:VEVENT\r\nUID:piazzasportiva-agenda-"+x+"@locale\r\nSUMMARY:"+escIcs(i.title+" — "+i.day)+"\r\nDESCRIPTION:Promemoria locale PiazzaSportiva; orario da verificare alla fonte ufficiale.\r\nEND:VEVENT\r\n").join("")+"END:VCALENDAR\r\n"}
document.addEventListener("input",e=>{if(e.target.id==="agenda-search"){agendaQuery=e.target.value;scheduleSearchRender("agenda-search")}});
document.addEventListener("click",e=>{const ics=e.target.closest("[data-agenda-ics]");if(ics){const blob=new Blob([agendaIcs()],{type:"text/calendar;charset=utf-8"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="piazzasportiva-agenda.ics";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);return}const tc=e.target.closest("[data-traffic-csv]");if(tc&&typeof downloadCsv==="function")downloadCsv("piazzasportiva-scenari-live.csv",trafficScenarioRows($("#traffic-cost")?.value||17))});
document.addEventListener("input",e=>{if(e.target.id!=="section-finder")return;const q=normText(e.target.value||"");const box=$("#section-finder-results");if(!box)return;const hits=nav.filter(n=>n[0]!=="home"&&(!q||normText(n[2]+" "+n[0]).includes(q)));const cnt=$("#section-finder-count");if(cnt)cnt.textContent=hits.length+" sezioni";box.innerHTML=hits.length?hits.map(n=>link(n[0],n[2])).join(""):'<span class="muted mini">Nessuna sezione con quel nome.</span>'});
const trafficKey="piazzasportiva-traffico-v1";
function trafficSaved(){try{const x=JSON.parse(localStorage.getItem(trafficKey)||"{}");return{visits:Math.max(0,Number(x.visits)||3500),rpm:Math.max(0,Number(x.rpm)||5),cost:Math.max(0,Number(x.cost)||17)}}catch{return{visits:3500,rpm:5,cost:17}}}
function trafficSave(v,r,c){const s={visits:Math.max(0,Number(v)||0),rpm:Math.max(0,Number(r)||0),cost:Math.max(0,Number(c)||0)};try{localStorage.setItem(trafficKey,JSON.stringify(s))}catch{}return s}
function sectionCsvRows(){return[["Sezione","Collegamento"],...nav.filter(n=>n[0]!=="home").map(n=>[n[2],"https://piazzasportiva.pages.dev/#"+n[0]])]}
function prefsBackupJson(){const data={};for(const k of localDataAudit().keys){try{data[k]=localStorage.getItem(k)}catch{}}return JSON.stringify({app:"PiazzaSportiva",version:"2.4",exported:new Date().toISOString(),keys:Object.keys(data).length,data},null,2)}
function siteHealthRows(){return[["Budget servizi esterni","0 €"],["Analytics",analyticsConfig.enabled?"Attivo":"Predisposto, non attivo"],["Live interno",liveProviderConfig.provider||"Non attivo: solo link diretti"],["Widget Sofascore",liveProviderConfig.widgetSlotEnabled?"Attivo":"Non attivo"],["Dati locali","Solo sul dispositivo"],["Versione","BETA 2.4"],["Cache","piazzasportiva-v2.4.133"]]}
function downloadText(name,text,type){const blob=new Blob([text],{type:type||"text/plain;charset=utf-8"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
document.addEventListener("click",e=>{
const clear=e.target.closest("[data-agenda-clear]");if(clear){try{localStorage.removeItem(agendaKey)}catch{}agendaQuery="";render();return}
const ts=e.target.closest("[data-traffic-save]");if(ts){trafficSave($("#traffic-visits")?.value,$("#traffic-rpm")?.value,$("#traffic-cost")?.value);const m=$("#traffic-msg");if(m)m.textContent="Scenario salvato solo su questo dispositivo ✓";return}
const sc=e.target.closest("[data-sections-csv]");if(sc&&typeof downloadCsv==="function"){downloadCsv("piazzasportiva-sezioni.csv",sectionCsvRows());return}
const pj=e.target.closest("[data-prefs-json]");if(pj){downloadText("piazzasportiva-backup-preferenze.json",prefsBackupJson(),"application/json");const m=$("#prefs-msg");if(m)m.textContent="Backup JSON esportato ✓";return}
const hc=e.target.closest("[data-health-csv]");if(hc&&typeof downloadCsv==="function")downloadCsv("piazzasportiva-salute-sito.csv",[["Voce","Stato"],...siteHealthRows()]);
});
let agendaSort="insert";
function agendaSorted(list,mode){const arr=list.map((i,x)=>({...i,x}));if(mode==="az")arr.sort((a,b)=>normText(a.title).localeCompare(normText(b.title))||normText(a.day).localeCompare(normText(b.day)));if(mode==="za")arr.sort((a,b)=>normText(b.title).localeCompare(normText(a.title)));return arr}
function agendaText(){const l=agendaItems();return l.length?l.map(i=>"- "+i.title+" — "+i.day).join("\n"):"Agenda sportiva vuota."}
function agendaToolsPanel(){const l=agendaItems();return '<div class="panel"><h3>Ordina e condividi l’agenda</h3><p class="muted mini">'+l.length+' promemoria locali. Ordinamento solo di lettura: i dati salvati non cambiano e nulla viene inviato.</p><div class="row wrap"><button type="button" data-agenda-sort="az">Ordina A–Z</button><button type="button" data-agenda-sort="za">Ordina Z–A</button><button type="button" data-agenda-sort="insert">Ordine inserimento</button><button type="button" data-agenda-copy>Copia agenda testo</button><span class="muted mini" id="agenda-tools-msg" role="status"></span></div><div id="agenda-sorted">'+agendaSorted(l,agendaSort).map(i=>'<div class="listrow"><div><b>'+esc(i.title)+'</b><div class="muted mini">'+esc(i.day)+'</div></div></div>').join("")+'</div></div>'}
function trafficAnnual(visits,rpm,cost){const b=trafficBreakEven(visits,rpm,cost);return{revenueYear:b.revenue*12,costYear:(Math.max(0,Number(cost)||0))*12,surplusYear:b.surplus*12,needed:b.needed}}
function trafficAnnualPanel(){const s=trafficSaved(),a=trafficAnnual(s.visits,s.rpm,s.cost);return '<div class="panel"><h3>Scenario live su 12 mesi</h3><p class="muted mini">Stima educativa dai valori salvati: ricavo pubblicitario circa '+euro(a.revenueYear)+'/anno contro costo API '+euro(a.costYear)+'/anno, differenza '+euro(a.surplusYear)+'. Nessuna promessa: sotto pareggio resta strategia 0 €.</p><p><button type="button" data-traffic-reset>Ripristina scenario di esempio</button> <span class="muted mini" id="traffic-annual-msg" role="status"></span></p></div>'}
const essentialSections=[["home","Home"],["aggiornati","Partite in diretta (link)"],["calcio-italiano","Calcio italiano"],["squadre","Squadre"],["talenti","Talenti"],["multisport","Multisport"],["giocate","Le mie giocate 18+"],["sponsor","Sponsor locali"]];
function sectionsMarkdown(){return "# PiazzaSportiva — sezioni essenziali\n\n"+essentialSections.map(([id,label])=>"- ["+label+"](https://piazzasportiva.pages.dev/#"+id+")").join("\n")+"\n"}
function essentialPanel(){return '<div class="panel"><h3>Sezioni essenziali</h3><p class="muted mini">Scorciatoie senza tracciamento per condividere la piazza.</p><div class="row wrap">'+essentialSections.map(([id,label])=>link(id,label)).join("")+'</div><p><button type="button" data-sections-md>Esporta sezioni Markdown</button> <button type="button" data-sections-copy>Copia elenco sezioni</button> <span class="muted mini" id="essential-msg" role="status"></span></p></div>'}
function restorePrefsData(obj){if(!obj||obj.app!=="PiazzaSportiva"||!obj.data||typeof obj.data!=="object")return{ok:false,restored:0};let n=0;for(const [k,v] of Object.entries(obj.data)){if(k.startsWith("piazzasportiva")&&typeof v==="string"&&v.length<=200000){try{localStorage.setItem(k,v);n++}catch{}}}return{ok:n>0,restored:n}}
function restorePanel(){return '<div class="panel"><h3>Ripristina backup preferenze</h3><p class="muted mini">Importa il JSON esportato da PiazzaSportiva: vengono accettate solo chiavi locali PiazzaSportiva, nessun invio e nessun account. Fai prima un export se vuoi conservare lo stato attuale.</p><label>File backup JSON<input id="prefs-restore-file" type="file" accept="application/json,.json"></label><p class="mini muted" id="restore-msg" role="status"></p></div>'}
document.addEventListener("click",async e=>{
const so=e.target.closest("[data-agenda-sort]");if(so){agendaSort=so.dataset.agendaSort;render();return}
const cp=e.target.closest("[data-agenda-copy]");if(cp){const m=$("#agenda-tools-msg");try{await navigator.clipboard.writeText(agendaText());if(m)m.textContent="Agenda copiata ✓"}catch{if(m)m.textContent="Copia non riuscita."}return}
const tr=e.target.closest("[data-traffic-reset]");if(tr){trafficSave(3500,5,17);render();return}
const md=e.target.closest("[data-sections-md]");if(md){downloadText("piazzasportiva-sezioni.md",sectionsMarkdown(),"text/markdown;charset=utf-8");return}
const sc=e.target.closest("[data-sections-copy]");if(sc){const m=$("#essential-msg");try{await navigator.clipboard.writeText(sectionsMarkdown());if(m)m.textContent="Elenco copiato ✓"}catch{if(m)m.textContent="Copia non riuscita."}return}
});
document.addEventListener("change",async e=>{if(e.target.id!=="prefs-restore-file")return;const file=e.target.files&&e.target.files[0];const m=$("#restore-msg");if(!file)return;try{const obj=JSON.parse(await file.text());const r=restorePrefsData(obj);if(m)m.textContent=r.ok?("Ripristinate "+r.restored+" chiavi locali ✓ Ricarica la pagina per applicarle."):"File non valido: nessun dato ripristinato."}catch{if(m)m.textContent="File non leggibile: nessun dato ripristinato."}});
function agendaImportParse(text){return String(text||"").split(/\r?\n/).map(l=>l.trim()).filter(Boolean).slice(0,30).map(l=>{const p=l.split(/[;|]/).map(x=>x.trim());return p.length>1?{title:p[0].slice(0,80),day:p.slice(1).join(" ").slice(0,30)}:{title:l.slice(0,80),day:"Da definire"}}).filter(i=>i.title)}
function agendaImportPanel(){return '<div class="panel"><h3>Importa agenda da testo</h3><p class="muted mini">Una riga per promemoria, formato “Cosa; Quando”. Solo locale, duplicati ignorati, massimo 30 voci.</p><label>Promemoria<textarea id="agenda-import" rows="4" maxlength="3000" placeholder="Allenamento; Lunedì 18:00"></textarea></label><p><button type="button" data-agenda-import>Importa in agenda</button> <span class="muted mini" id="agenda-import-msg" role="status"></span></p></div>'}
function trafficGrowth(visits,growthPct,months){const v=Math.max(0,Number(visits)||0),g=Math.max(-90,Number(growthPct)||0)/100,m=Math.min(24,Math.max(1,Math.round(Number(months)||12)));return Array.from({length:m},(_,i)=>({month:i+1,visits:Math.round(v*Math.pow(1+g,i))}))}
function trafficGrowthPanel(){const s=trafficSaved(),rows=trafficGrowth(s.visits,10,12);return '<div class="panel"><h3>Crescita traffico: scenario prudente</h3><p class="muted mini">Dalle visite salvate ('+s.visits.toLocaleString("it-IT")+'/mese), crescita ipotetica 10% mensile: mese 12 circa '+rows[11].visits.toLocaleString("it-IT")+' visite. Scenario educativo, non una previsione: il live a pagamento si valuta solo su traffico misurato.</p><p><button type="button" data-traffic-growth-csv>Esporta crescita CSV</button></p></div>'}
const pinnedKey="piazzasportiva-fissate-v1";
function pinnedSections(){try{const x=JSON.parse(localStorage.getItem(pinnedKey)||"[]");return Array.isArray(x)?x.filter(id=>nav.some(n=>n[0]===id)).slice(0,8):[]}catch{return[]}}
function pinnedToggle(id){let list=pinnedSections();list=list.includes(id)?list.filter(x=>x!==id):[...list,id].slice(0,8);try{localStorage.setItem(pinnedKey,JSON.stringify(list))}catch{}return list}
function pinnedSectionsPanel(){const pinned=pinnedSections();return '<div class="panel"><h3>Sezioni fissate</h3><p class="muted mini">Fissa fino a 8 sezioni sul dispositivo per ritrovarle subito. Nessun account, nessun tracciamento.</p><div class="row wrap">'+essentialSections.map(([id,label])=>'<button type="button" data-pin-section="'+id+'" aria-pressed="'+pinned.includes(id)+'">'+(pinned.includes(id)?"★ ":"☆ ")+esc(label)+'</button>').join("")+'</div><p class="muted mini">'+(pinned.length?pinned.length+" sezioni fissate.":"Nessuna sezione fissata.")+'</p></div>'}
document.addEventListener("click",e=>{
const imp=e.target.closest("[data-agenda-import]");if(imp){const items=agendaImportParse($("#agenda-import")?.value);items.forEach(i=>agendaAdd(i.title,i.day));render();return}
const tg=e.target.closest("[data-traffic-growth-csv]");if(tg&&typeof downloadCsv==="function"){downloadCsv("piazzasportiva-crescita-traffico.csv",[["Mese","Visite stimate"],...trafficGrowth(trafficSaved().visits,10,12).map(r=>[r.month,r.visits])]);return}
const pin=e.target.closest("[data-pin-section]");if(pin){pinnedToggle(pin.dataset.pinSection);render();return}
});
function pinnedCsvRows(){return [["Sezione","Collegamento"],...pinnedSections().map(id=>{const n=nav.find(x=>x[0]===id);return [n?n[2]:id,"https://piazzasportiva.pages.dev/#"+id]})]}
function pinnedToolsPanel(){const pinned=pinnedSections();return '<div class="panel"><h3>Le tue sezioni fissate</h3><p class="muted mini">'+pinned.length+' di 8 sezioni fissate sul dispositivo. Esporta o azzera in locale, nessun tracciamento.</p><div class="row wrap">'+(pinned.length?pinned.map(id=>{const n=nav.find(x=>x[0]===id);return link(id,"★ "+(n?n[2]:id))}).join(""):'<span class="muted mini">Nessuna sezione fissata: usa il pannello Sezioni fissate.</span>')+'</div><p><button type="button" data-pinned-csv>Esporta fissate CSV</button> <button type="button" data-pinned-clear>Azzera fissate</button> <span class="muted mini" id="pinned-msg" role="status"></span></p></div>'}
function agendaStats(list){const items=list||agendaItems();const days={};items.forEach(i=>{const k=normText(i.day).split(" ")[0]||"da-definire";days[k]=(days[k]||0)+1});return{count:items.length,groups:Object.keys(days).length,top:Object.entries(days).sort((a,b)=>b[1]-a[1])[0]||null}}
function agendaStatsPanel(){const st=agendaStats();return '<div class="panel"><h3>Agenda in numeri</h3><p class="muted mini">'+st.count+' promemoria locali in '+st.groups+' gruppi di quando'+(st.top?'; gruppo più frequente: '+esc(st.top[0])+' ('+st.top[1]+')':'')+'. Solo conteggi sul dispositivo, nessun invio.</p><p><button type="button" data-agenda-stats-csv>Esporta agenda in numeri CSV</button></p></div>'}
function trafficDecision(visits,rpm,cost){const b=trafficBreakEven(visits,rpm,cost);const ok=b.needed!==null&&Number(visits)>=b.needed;return{ready:ok,needed:b.needed,surplus:b.surplus,label:ok?"Valutare API live":"Restare a 0 €"}}
function trafficDecisionPanel(){const s=trafficSaved(),d=trafficDecision(s.visits,s.rpm,s.cost);return '<div class="panel"><h3>Decisione live: 0 € o API?</h3><p class="muted mini">Con lo scenario salvato ('+s.visits.toLocaleString("it-IT")+' visite/mese, pareggio circa '+(d.needed===null?"—":d.needed.toLocaleString("it-IT"))+'), la scelta prudente è: <b>'+esc(d.label)+'</b>. Decisione solo su traffico misurato, nessuna promessa di guadagno.</p><p><button type="button" data-traffic-decision-md>Esporta decisione Markdown</button></p></div>'}
function trafficDecisionMarkdown(){const s=trafficSaved(),d=trafficDecision(s.visits,s.rpm,s.cost);return "# PiazzaSportiva — decisione live\n\n- Visite scenario: "+s.visits+"/mese\n- Pareggio stimato: "+(d.needed===null?"n/d":d.needed+" visite/mese")+"\n- Scelta prudente: "+d.label+"\n- Nota: stima educativa, decidere solo su traffico misurato.\n"}
function localCleanupPanel(){const a=localDataAudit();return '<div class="panel"><h3>Pulizia dati locali</h3><p class="muted mini">'+a.count+' chiavi locali PiazzaSportiva. Cancella solo ciò che scegli: recenti, fissate o scenario traffico. Agenda e preferenze restano finché non le svuoti dai loro pannelli.</p><div class="row wrap"><button type="button" data-clean-recent>Cancella recenti</button><button type="button" data-clean-pinned>Cancella fissate</button><button type="button" data-clean-traffic>Cancella scenario traffico</button><span class="muted mini" id="cleanup-msg" role="status"></span></div></div>'}
document.addEventListener("click",e=>{
const pc=e.target.closest("[data-pinned-csv]");if(pc&&typeof downloadCsv==="function"){downloadCsv("piazzasportiva-fissate.csv",pinnedCsvRows());return}
const pcl=e.target.closest("[data-pinned-clear]");if(pcl){try{localStorage.removeItem(pinnedKey)}catch{}render();return}
const ac=e.target.closest("[data-agenda-stats-csv]");if(ac&&typeof downloadCsv==="function"){const st=agendaStats();downloadCsv("piazzasportiva-agenda-numeri.csv",[["Voce","Valore"],["Promemoria",st.count],["Gruppi quando",st.groups],["Gruppo frequente",st.top?st.top[0]:""]]);return}
const td=e.target.closest("[data-traffic-decision-md]");if(td){downloadText("piazzasportiva-decisione-live.md",trafficDecisionMarkdown(),"text/markdown;charset=utf-8");return}
const cr=e.target.closest("[data-clean-recent]");if(cr){try{localStorage.removeItem(recentKey)}catch{}render();return}
const cp2=e.target.closest("[data-clean-pinned]");if(cp2){try{localStorage.removeItem(pinnedKey)}catch{}render();return}
const ct=e.target.closest("[data-clean-traffic]");if(ct){try{localStorage.removeItem(trafficKey)}catch{}render();return}
});
function agendaMarkdown(){const l=agendaSorted(agendaItems(),"az");return "# PiazzaSportiva — agenda sportiva locale\n\n"+(l.length?l.map(i=>"- **"+i.title+"** — "+i.day).join("\n"):"Nessun promemoria.")+"\n\nOrari da verificare alla fonte ufficiale.\n"}
function agendaMarkdownPanel(){return '<div class="panel"><h3>Agenda in Markdown</h3><p class="muted mini">Esporta o copia i promemoria locali in formato Markdown, senza invio né account. Verifica sempre gli orari alla fonte ufficiale.</p><p><button type="button" data-agenda-md>Esporta agenda Markdown</button> <button type="button" data-agenda-md-copy>Copia agenda Markdown</button> <span class="muted mini" id="agenda-md-msg" role="status"></span></p></div>'}
function pinnedMove(id,dir){const list=pinnedSections(),i=list.indexOf(id),j=i+(dir<0?-1:1);if(i<0||j<0||j>=list.length)return list;[list[i],list[j]]=[list[j],list[i]];try{localStorage.setItem(pinnedKey,JSON.stringify(list))}catch{}return list}
function pinnedOrderPanel(){const pinned=pinnedSections();return '<div class="panel"><h3>Ordine delle sezioni fissate</h3><p class="muted mini">Riordina le sezioni fissate sul dispositivo con pulsanti accessibili da tastiera.</p>'+(pinned.length?pinned.map(id=>{const n=nav.find(x=>x[0]===id);return '<div class="listrow"><div><b>★ '+esc(n?n[2]:id)+'</b></div><span class="row"><button type="button" data-pin-up="'+id+'" aria-label="Sposta su '+esc(n?n[2]:id)+'">↑</button><button type="button" data-pin-down="'+id+'" aria-label="Sposta giù '+esc(n?n[2]:id)+'">↓</button></span></div>'}).join(""):'<p class="muted mini">Nessuna sezione fissata.</p>')+'</div>'}
function trafficSensitivityRows(cost){return [2,5,10,20].map(rpm=>[rpm,trafficBreakEven(0,rpm,cost).needed])}
function trafficSensitivityPanel(){const s=trafficSaved();return '<div class="panel"><h3>Sensibilità del pareggio live</h3><p class="muted mini">Visite mensili necessarie con costo API '+euro(s.cost)+'/mese al variare del guadagno ogni 1.000 visite. Stima educativa, nessuna promessa.</p>'+trafficSensitivityRows(s.cost).map(([rpm,needed])=>'<div class="listrow"><div><b>'+euro(rpm)+' / 1.000 visite</b></div><span class="muted mini">'+(needed===null?"n/d":needed.toLocaleString("it-IT")+" visite/mese")+'</span></div>').join("")+'<p><button type="button" data-traffic-sensitivity-csv>Esporta sensibilità CSV</button></p></div>'}
function localStorageSummary(){const a=localDataAudit();return{keys:a.count,bytes:a.bytesApprox||a.bytes||0,agenda:agendaItems().length,pinned:pinnedSections().length}}
function localSummaryPanel(){const s=localStorageSummary();return '<div class="panel"><h3>Riepilogo dati sul dispositivo</h3><p class="muted mini">'+s.keys+' chiavi locali, circa '+s.bytes+' byte, '+s.agenda+' promemoria e '+s.pinned+' sezioni fissate. Nessun dato lascia il dispositivo.</p><p><button type="button" data-local-summary-csv>Esporta riepilogo CSV</button> <button type="button" data-clean-agenda>Svuota solo agenda</button></p></div>'}
document.addEventListener("click",async e=>{
const md=e.target.closest("[data-agenda-md]");if(md){downloadText("piazzasportiva-agenda.md",agendaMarkdown(),"text/markdown;charset=utf-8");return}
const mc=e.target.closest("[data-agenda-md-copy]");if(mc){const m=$("#agenda-md-msg");try{await navigator.clipboard.writeText(agendaMarkdown());if(m)m.textContent="Agenda Markdown copiata ✓"}catch{if(m)m.textContent="Copia non riuscita."}return}
const up=e.target.closest("[data-pin-up]");if(up){pinnedMove(up.dataset.pinUp,-1);render();return}
const dn=e.target.closest("[data-pin-down]");if(dn){pinnedMove(dn.dataset.pinDown,1);render();return}
const ts=e.target.closest("[data-traffic-sensitivity-csv]");if(ts&&typeof downloadCsv==="function"){downloadCsv("piazzasportiva-sensibilita-pareggio.csv",[["Guadagno per 1000 visite","Visite mese pareggio"],...trafficSensitivityRows(trafficSaved().cost)]);return}
const ls=e.target.closest("[data-local-summary-csv]");if(ls&&typeof downloadCsv==="function"){const s=localStorageSummary();downloadCsv("piazzasportiva-dati-locali.csv",[["Voce","Valore"],["Chiavi",s.keys],["Byte circa",s.bytes],["Promemoria",s.agenda],["Sezioni fissate",s.pinned]]);return}
const ca=e.target.closest("[data-clean-agenda]");if(ca){try{localStorage.removeItem(agendaKey)}catch{}render();return}
});
function latestGiocata(){const all=Object.entries(giocateMesi).flatMap(([mese,v])=>v.items.map((g,i)=>({mese,label:v.label,index:i,date:g[0],text:g[1],stake:g[2],returned:g[3],result:g[4]})));return all.sort((a,b)=>a.date.localeCompare(b.date)||a.index-b.index).at(-1)}
function latestGiocataLabel(today){const g=latestGiocata();const iso=today||new Date().toLocaleDateString("en-CA");return g&&g.date===iso?"Giocata di oggi":"Ultima giocata registrata"}
function giocateDateLabel(iso){return new Date(iso+"T12:00:00").toLocaleDateString("it-IT",{day:"numeric",month:"long",year:"numeric"})}
function latestGiocataText(){const g=latestGiocata();return "Ultima giocata · PiazzaSportiva ("+giocateDateLabel(g.date)+")\n"+g.text+"\nPuntata "+euro(g.stake)+" · Incasso "+euro(g.returned)+" · Utile "+euro(g.returned-g.stake)+" · "+g.result+"\n18+, nessuna garanzia di vincita."}
function latestGiocataPanel(context){const g=latestGiocata(),profit=g.returned-g.stake;return '<section class="panel latest-bet" aria-label="'+esc(latestGiocataLabel())+'"><div class="row wrap"><span class="eyebrow">'+esc(latestGiocataLabel())+' · '+esc(giocateDateLabel(g.date))+'</span><span class="status ready">'+esc(g.result)+'</span></div><h2>Le mie giocate: '+esc(g.label)+'</h2><p class="latest-bet-text">'+esc(g.text)+'</p><div class="latest-bet-stats"><span><small>Puntata</small><strong>'+euro(g.stake)+'</strong></span><span><small>Incasso</small><strong>'+euro(g.returned)+'</strong></span><span><small>Utile</small><strong>'+(profit>=0?"+":"")+euro(profit)+'</strong></span></div><div class="row wrap"><button type="button" class="primary" data-copy-latest-giocata>Copia ultima giocata</button><button type="button" data-share-latest-giocata>Condividi ultima giocata</button>'+(context==="home"?'<button type="button" data-nav="giocate">Apri il registro completo</button>':"")+'<span class="muted mini" id="latest-giocata-msg" role="status"></span></div><p class="muted mini">18+ · Gioca responsabilmente. Registro personale informativo: copiarla non garantisce nessuna vincita e puoi perdere quanto puntato. Nessun collegamento a bookmaker.</p></section>'}
function giocateRecentSummary(n){const all=[...giocateRegistro,...giocateGennaio].slice(-(n||5));const stake=all.reduce((s,g)=>s+g[2],0),returned=all.reduce((s,g)=>s+g[3],0);return{count:all.length,won:all.filter(g=>g[4]==="Vinta").length,lost:all.filter(g=>g[4]==="Persa").length,stake,returned,profit:returned-stake}}
function giocateRecentPanel(){const r=giocateRecentSummary(5);return '<div class="panel"><h3>Ultime 5 giocate</h3><p class="muted mini">'+r.won+' vinte · '+r.lost+' perse · puntato '+euro(r.stake)+' · incassato '+euro(r.returned)+' · utile '+(r.profit>=0?"+":"")+euro(r.profit)+'. Risultati passati, nessuna previsione. 18+.</p></div>'}
document.addEventListener("click",async e=>{
const copy=e.target.closest("[data-copy-latest-giocata]"),share=e.target.closest("[data-share-latest-giocata]");
if(!copy&&!share)return;
const msg=$("#latest-giocata-msg"),text=latestGiocataText();
try{
if(share&&navigator.share){await navigator.share({title:"Ultima giocata · PiazzaSportiva",text,url:location.origin+location.pathname+"#giocate"});if(msg)msg.textContent="Condivisione avviata ✓";return}
await navigator.clipboard.writeText(text);if(msg)msg.textContent="Ultima giocata copiata ✓";
}catch{if(msg)msg.textContent="Copia non riuscita: seleziona il testo della giocata."}
});
/*124-128*/
function giocateAll(){return [...giocateRegistro,...giocateGennaio]}
function giocateStreak(){const all=giocateAll();let current=0,bestWin=0,bestLoss=0,run=0,last=null;for(const g of all){if(g[4]===last)run++;else{last=g[4];run=1}if(g[4]==="Vinta")bestWin=Math.max(bestWin,run);else bestLoss=Math.max(bestLoss,run)}for(let i=all.length-1;i>=0;i--){if(all[i][4]===all.at(-1)[4])current++;else break}return{current,currentResult:all.at(-1)[4],bestWin,bestLoss}}
function giocateStreakPanel(){const r=giocateStreak();return '<div class="panel"><h3>Serie del registro</h3><p class="muted mini">Serie attuale: '+r.current+' '+(r.currentResult==="Vinta"?"vittorie":"sconfitte")+' di fila · miglior serie vinte '+r.bestWin+' · peggior serie perse '+r.bestLoss+'. Passato, nessuna previsione. 18+.</p></div>'}
function giocateAverages(){const all=giocateAll(),stake=all.reduce((a,g)=>a+g[2],0),returned=all.reduce((a,g)=>a+g[3],0);const odds=all.map(g=>{const m=String(g[1]).match(/quota\s*([0-9]+[.,][0-9]+)/i);return m?parseFloat(m[1].replace(",",".")):null}).filter(Boolean);return{count:all.length,avgStake:stake/all.length,avgReturned:returned/all.length,avgProfit:(returned-stake)/all.length,avgOdds:odds.length?odds.reduce((a,b)=>a+b,0)/odds.length:null,oddsCount:odds.length}}
function giocateAveragesPanel(){const a=giocateAverages();return '<div class="panel"><h3>Medie del registro</h3><p class="muted mini">Su '+a.count+' giocate: puntata media '+euro(a.avgStake)+' · incasso medio '+euro(a.avgReturned)+' · utile medio '+euro(a.avgProfit)+(a.avgOdds?' · quota media indicata '+a.avgOdds.toLocaleString("it-IT",{maximumFractionDigits:2})+' ('+a.oddsCount+' giocate con quota nel testo)':'')+'. Nessuna garanzia. 18+.</p></div>'}
function giocateRecentText(){const r=giocateRecentSummary(5);return "Ultime 5 giocate · PiazzaSportiva\n"+r.won+" vinte · "+r.lost+" perse · puntato "+euro(r.stake)+" · incassato "+euro(r.returned)+" · utile "+euro(r.profit)+"\n18+, nessuna garanzia di vincita."}
function giocateRecentExportPanel(){return '<div class="panel"><h3>Esporta ultime giocate</h3><p class="muted mini">Scarica o copia il riepilogo, senza invio.</p><p><button type="button" data-giocate-recent-csv>Esporta ultime 5 CSV</button> <button type="button" data-giocate-recent-copy>Copia riepilogo ultime 5</button> <span class="muted mini" id="giocate-recent-msg" role="status"></span></p></div>'}
function giocateUpdateChecklist(){return ["Invia registro aggiornato con data, selezione, quota, puntata, incasso, esito","Controlla totali e utile cumulativo","Verifica avviso 18+, nessuna garanzia, nessun bookmaker","Pubblica solo dopo approvazione esplicita"]}
function giocateUpdatePanel(){return '<div class="panel"><h3>Aggiornare il registro</h3><p class="muted mini">Serve il registro aggiornato: nessuna giocata viene inventata.</p><ul>'+giocateUpdateChecklist().map(x=>'<li>'+esc(x)+'</li>').join("")+'</ul><p><button type="button" data-giocate-update-copy>Copia checklist aggiornamento</button> <span class="muted mini" id="giocate-update-msg" role="status"></span></p></div>'}
document.addEventListener("click",async e=>{
const csv=e.target.closest("[data-giocate-recent-csv]");if(csv&&typeof downloadCsv==="function"){const rows=giocateAll().slice(-5).map(g=>[g[0],g[1],g[2],g[3],g[4]]);downloadCsv("piazzasportiva-ultime-5-giocate.csv",[["Data","Giocata","Puntata","Incasso","Esito"],...rows]);return}
const cp=e.target.closest("[data-giocate-recent-copy]");if(cp){const m=$("#giocate-recent-msg");try{await navigator.clipboard.writeText(giocateRecentText());if(m)m.textContent="Riepilogo copiato ✓"}catch{if(m)m.textContent="Copia non riuscita."}return}
const up=e.target.closest("[data-giocate-update-copy]");if(up){const m=$("#giocate-update-msg");try{await navigator.clipboard.writeText(giocateUpdateChecklist().join("\n"));if(m)m.textContent="Checklist copiata ✓"}catch{if(m)m.textContent="Copia non riuscita."}return}
});
/*129-133*/
function giocateExtremes(){const all=giocateAll().map(g=>({date:g[0],text:g[1],stake:g[2],returned:g[3],result:g[4],profit:g[3]-g[2]}));return{best:[...all].sort((a,b)=>b.profit-a.profit)[0],worst:[...all].sort((a,b)=>a.profit-b.profit)[0]}}
function giocateExtremesPanel(){const x=giocateExtremes();return '<div class="panel"><h3>Migliore e peggiore del registro</h3><p class="muted mini">Miglior utile: <b>'+euro(x.best.profit)+'</b> ('+esc(x.best.date.split("-").reverse().join("/"))+') · peggior bilancio: <b>'+euro(x.worst.profit)+'</b> ('+esc(x.worst.date.split("-").reverse().join("/"))+'). Estremi passati, nessuna previsione. 18+.</p></div>'}
function giocateMonthSummary(items){const stake=items.reduce((a,g)=>a+g[2],0),returned=items.reduce((a,g)=>a+g[3],0);return{count:items.length,won:items.filter(g=>g[4]==="Vinta").length,stake,returned,profit:returned-stake,roi:stake?(returned-stake)/stake*100:0}}
function giocateMonthsPanel(){return '<div class="panel"><h3>Confronto tra mesi</h3>'+Object.values(giocateMesi).map(v=>{const r=giocateMonthSummary(v.items);return '<div class="listrow"><div><b>'+esc(v.label)+'</b><small>'+r.count+' giocate · '+r.won+' vinte · puntato '+euro(r.stake)+'</small></div><span class="muted mini">utile '+euro(r.profit)+' · ROI '+r.roi.toLocaleString("it-IT",{maximumFractionDigits:1})+'%</span></div>'}).join("")+'<p class="muted mini">Mesi con numerosità diversa: confronto descrittivo, nessuna garanzia. 18+.</p></div>'}
function giocateMarkdown(){const t=giocateTotals();return "# Le mie giocate · PiazzaSportiva\n\n22 giocate · 14 vinte / 8 perse · utile netto "+euro(t.utile)+" · ROI 30,4%\n\n"+giocateAll().map(g=>"- "+g[0].split("-").reverse().join("/")+" · "+g[4]+" · "+g[1]+" · puntata "+euro(g[2])+" · incasso "+euro(g[3])).join("\n")+"\n\n18+, nessuna garanzia di vincita, nessun bookmaker.\n"}
function giocateMarkdownPanel(){return '<div class="panel"><h3>Registro in Markdown</h3><p class="muted mini">Esporta o copia l’intero registro dicembre+gennaio in Markdown, senza invio.</p><p><button type="button" data-giocate-md>Esporta registro Markdown</button> <button type="button" data-giocate-md-copy>Copia registro Markdown</button> <span class="muted mini" id="giocate-md-msg" role="status"></span></p></div>'}
function giocateBudget(){const jan=giocateMonthSummary(giocateGennaio);return{budget:150,staked:jan.stake,remaining:150-jan.stake,profit:jan.profit}}
function giocateBudgetPanel(){const b=giocateBudget();return '<div class="panel"><h3>Budget di gennaio</h3><p class="muted mini">Budget mensile fisso '+euro(b.budget)+' · puntato a gennaio '+euro(b.staked)+' · margine di budget non usato '+euro(b.remaining)+' · utile gennaio '+euro(b.profit)+'. Il margine non è un invito a giocare. 18+.</p></div>'}
document.addEventListener("click",async e=>{
const md=e.target.closest("[data-giocate-md]");if(md){downloadText("piazzasportiva-registro-giocate.md",giocateMarkdown(),"text/markdown;charset=utf-8");return}
const cp=e.target.closest("[data-giocate-md-copy]");if(cp){const m=$("#giocate-md-msg");try{await navigator.clipboard.writeText(giocateMarkdown());if(m)m.textContent="Registro Markdown copiato ✓"}catch{if(m)m.textContent="Copia non riuscita."}return}
});
/*extra-panels-end*/
function notFoundPage(){return heading("Pagina non trovata","Il collegamento non corrisponde a una sezione di PiazzaSportiva.")+'<div class="panel">'+empty("404","Controlla l\u2019indirizzo oppure riparti da una di queste sezioni.")+'<div class="row wrap">'+link("home","Home")+link("risultati","Risultati")+link("calcio-italiano","Calcio italiano")+link("squadre","Squadre")+'</div></div>'}
applyHashParams();
render();
