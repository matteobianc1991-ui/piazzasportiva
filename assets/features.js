/* ---------- OpenLigaDB (ODbL 1.0, attribution required, no logos) ---------- */
const europeState={season:new Date().getFullYear()-(new Date().getMonth()<6?1:0),round:""};
const europeCache=new Map();
function europePage(){
  const years=[];for(let y=europeState.season;y>=2002;y--)years.push(y);
  return heading("Bundesliga · OpenLigaDB","Calendario, risultati e marcatori dalla banca dati aperta OpenLigaDB, con attribuzione ODbL. Dati di comunità: possono contenere errori e non sono in diretta.")
  +'<div class="panel"><div class="controls"><label>Stagione<select id="europe-season">'+years.map(y=>'<option value="'+y+'" '+(y===europeState.season?"selected":"")+'>'+y+"/"+String(y+1).slice(-2)+'</option>').join("")+'</select></label></div><div id="europe-feed" aria-live="polite"><p class="muted">Caricamento…</p></div>'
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
  +standingsMarkup(finals,localDate(new Date()));
}

/* ---------- Confronto squadre + marcatori (OpenFootball) ---------- */
const compareState={league:"Serie A",season:seasonOf(new Date()),a:"",b:""};
function confrontoPage(){
  const choices=[...Object.keys(feedLeagues),"Serie C - Girone A","Serie C - Girone B","Serie C - Girone C"];
  return heading("Confronto squadre","Testa a testa, medie stagionali e classifica marcatori calcolati sui soli dati registrati da OpenFootball (CC0). Frequenze storiche, non previsioni.")
  +'<div class="panel"><div class="controls"><label>Competizione<select id="compare-league">'+choices.map(x=>'<option '+(x===compareState.league?"selected":"")+'>'+esc(x)+'</option>').join("")+'</select></label>'
  +'<label>Stagione<select id="compare-season">'+italySeasons().map(x=>'<option '+(x===compareState.season?"selected":"")+'>'+esc(x)+'</option>').join("")+'</select></label>'
  +'<button data-copy-compare>Copia link a questa vista</button></div><div id="compare-content" aria-live="polite"><p class="muted">Caricamento archivio…</p></div></div>';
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
    +'<div class="table-scroll"><table class="score-table"><thead><tr><th>Squadra</th><th>G</th><th>V</th><th>N</th><th>P</th><th>GF</th><th>GS</th><th>Porta inviolata</th><th>Senza segnare</th><th>Serie utile max</th></tr></thead><tbody>'
    +rows.map(([name,r,st])=>'<tr><td>'+esc(name)+'</td>'+[r.n,r.w,r.d,r.l,r.gf,r.ga,st.cs,st.fts,st.unbeaten].map(v=>'<td>'+v+'</td>').join("")+'</tr>').join("")
    +'</tbody></table></div>';
  const scorers=topScorers(feed.matches);
  html+=section("Classifica marcatori (dati fonte)")+(scorers.length
    ?'<div class="table-scroll"><table class="score-table"><thead><tr><th>Giocatore</th><th>Squadra</th><th>Gol</th><th>di cui rigori</th></tr></thead><tbody>'
      +scorers.map(s=>'<tr><td>'+esc(s.name)+'</td><td>'+esc(s.team)+'</td><td>'+s.goals+'</td><td>'+s.pen+'</td></tr>').join("")+'</tbody></table></div><p class="muted mini">Calcolata dai marcatori presenti nel dataset; se la fonte non li riporta per tutte le gare, la classifica è parziale. Autogol esclusi.</p>'
    :empty("Marcatori non disponibili","Il dataset di questa competizione/stagione non riporta i marcatori."));
  node.innerHTML=html;
}

/* ---------- Copertura dati (trasparenza) ---------- */
function coperturaPage(){
  return heading("Copertura dei dati","Quanto è completo, oggi, ogni archivio collegato: incontri, punteggi, marcatori e formazioni realmente presenti nella fonte. Nessuna copertura dichiarata senza verifica.")
  +'<div class="panel"><div class="row wrap"><h3>OpenFootball · stagione '+esc(seasonOf(new Date()).replace("-","/"))+'</h3><button data-load-coverage>Verifica ora</button></div><div id="coverage-content" aria-live="polite"><p class="muted mini">La verifica interroga i file pubblici OpenFootball (CC0) delle competizioni collegate. Può richiedere qualche secondo.</p></div></div>'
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
  node.innerHTML='<div class="table-scroll"><table class="score-table"><thead><tr><th>Competizione</th><th>Incontri</th><th>Disputati*</th><th>Con punteggio</th><th>Ultimo punteggio</th><th>Marcatori</th><th>Formazioni</th></tr></thead><tbody>'
  +results.map(r=>r.error?'<tr><td>'+esc(r.l)+'</td><td colspan="6">'+esc(r.error)+'</td></tr>'
    :'<tr><td>'+esc(r.l)+'</td><td>'+r.total+'</td><td>'+r.elapsed+'</td><td>'+r.scored+(r.elapsed?" ("+Math.round(r.scored/r.elapsed*100)+"%)":"")+'</td><td>'+(r.last?esc(dateLabel(r.last)):"—")+'</td><td>'+r.withScorers+'</td><td>'+r.withLineups+'</td></tr>').join("")
  +'</tbody></table></div><p class="muted mini">* Data uguale o precedente a oggi secondo il calendario della fonte. Verifica del '+esc(new Date().toLocaleString("it-IT"))+'. I dataset si aggiornano al massimo una volta al giorno e possono restare indietro: non sono dati in diretta.</p>';
}

/* ---------- Multisport: federazioni e fonti ufficiali (solo collegamenti) ---------- */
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
 "Sport paralimpici":[["Comitato Italiano Paralimpico","https://www.comitatoparalimpico.it/"],["International Paralympic Committee","https://www.paralympic.org/"]]
};
function multisportPage(){
  const cards=sports.map(([icon,name])=>{
    const links=federationLinks[name];
    return '<article class="panel"><div class="row wrap"><strong><span aria-hidden="true">'+icon+'</span> '+esc(name)+'</strong>'+status(links?"Fonti ufficiali":"In sviluppo",!!links)+'</div>'
    +(links?links.map(([n,u])=>external(u,n)).join(""):'<p class="muted mini">Nessuna fonte dati gratuita e autorizzata ancora verificata per questa disciplina. Cerchiamo solo API o dataset con licenza chiara.</p>')
    +'<div class="row wrap"><button data-room="'+esc(name)+'">Angolo community</button>'+externalLink(newsQuery(name+" sport"),"Notizie")+'</div></article>';
  }).join("");
  return heading("Multisport","Ogni disciplina con le sue fonti ufficiali. I risultati automatici arrivano solo da fonti con licenza verificata: per gli altri sport, per ora, collegamenti diretti a federazioni e leghe.")
  +'<div class="notice">A costo zero e con licenze pulite non esiste oggi un live score multisport riutilizzabile. Preferiamo dirlo chiaramente piuttosto che copiare dati senza permesso.</div><div class="grid">'+cards+'</div>';
}

/* ---------- Wikidata (CC0) entity lookup ---------- */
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

/* ---------- Bacheche locali (annunci/eventi/talenti/...) ---------- */
const boardMeta={
 annunci:["Annunci e provini","Bozze locali di annunci e provini: restano sul tuo dispositivo, non vengono pubblicate."],
 eventi:["Eventi e tornei","Segna tornei e manifestazioni che segui: elenco personale locale."],
 talenti:["Talenti e profili","Appunti locali su atleti e profili da seguire. Nessun dato di minori, nessun contatto personale."],
 mercato:["Mercato sportivo","Appunti locali di mercato. Le notizie ufficiali restano nelle fonti collegate."],
 lavoro:["Lavoro e sponsor","Opportunità e collaborazioni da ricordare: elenco personale locale."],
 impianti:["Impianti e amatori","Strutture e gruppi amatoriali che conosci: elenco personale locale."]
};
function boardPage(kind){
  const [title,desc]=boardMeta[kind],items=saved.boards[kind]||[];
  return heading(title,desc)
  +'<div class="notice">Modalità locale: niente viene inviato o pubblicato. Non inserire dati personali, documenti, recapiti di minori o informazioni di terzi senza consenso. La bacheca pubblica richiederà account, moderazione e informative dedicate.</div>'
  +'<div class="panel"><h3>Nuova scheda</h3><form class="board-form" data-board="'+kind+'"><div class="form-grid">'
  +'<label>Titolo<input name="title" required maxlength="100"></label><label>Luogo<input name="place" maxlength="80"></label>'
  +'<label>Quando / scadenza<input name="when" maxlength="40" placeholder="Es. 12/01/2027"></label><span></span>'
  +'<label class="full">Descrizione<textarea name="desc" rows="3" maxlength="600"></textarea></label></div>'
  +'<button class="primary">Salva sul dispositivo</button></form></div>'
  +section("Le tue schede ("+items.length+")")
  +(items.length?items.map((x,i)=>'<article class="panel" style="margin-bottom:10px"><div class="row wrap"><strong>'+esc(x.title)+'</strong><button data-board-del="'+kind+'" data-board-index="'+i+'">Elimina</button></div><p class="muted mini">'+esc([x.place,x.when].filter(Boolean).join(" · "))+'</p>'+(x.desc?'<p>'+esc(x.desc)+'</p>':"")+'</article>').join("")
    :empty("Nessuna scheda","Aggiungi la prima scheda con il modulo qui sopra."))
  +(items.length?'<button data-board-export="'+kind+'">Esporta schede JSON</button>':"");
}

/* ---------- Fantacalcio: rosa locale ---------- */
function fantaRoster(){
  const items=saved.fanta,total=items.reduce((a,x)=>a+x.cost,0);
  const byRole=r=>items.filter(x=>x.role===r);
  return section("La mia rosa (locale)")
  +'<div class="panel"><form id="fanta-player-form"><div class="form-grid"><label>Giocatore<input name="name" required maxlength="60"></label>'
  +'<label>Ruolo<select name="role">'+["Portiere","Difensore","Centrocampista","Attaccante"].map(r=>'<option>'+r+'</option>').join("")+'</select></label>'
  +'<label>Costo in crediti<input name="cost" type="number" min="0" max="100000" step="1" value="1" required></label><span></span></div>'
  +'<button class="primary">Aggiungi alla rosa</button></form>'
  +'<p class="muted mini">Inserisci tu nomi e costi della tua lega: nessun listino viene copiato da fonti terze. Dati solo sul dispositivo.</p>'
  +'<div class="kpi-grid"><div class="kpi"><strong>'+items.length+'</strong><span>Giocatori in rosa</span></div><div class="kpi"><strong>'+total+'</strong><span>Crediti spesi</span></div></div>'
  +["Portiere","Difensore","Centrocampista","Attaccante"].map(r=>'<h3>'+({Portiere:"Portieri",Difensore:"Difensori",Centrocampista:"Centrocampisti",Attaccante:"Attaccanti"}[r])+' ('+byRole(r).length+')</h3>'+(byRole(r).length?byRole(r).map(x=>'<div class="listrow"><div><b>'+esc(x.name)+'</b><small>'+x.cost+' crediti</small></div><button data-fanta-del="'+esc(x.name)+'">Rimuovi</button></div>').join(""):'<p class="muted mini">Nessuno</p>')).join("")
  +(items.length?'<div class="row wrap"><button data-fanta-export>Esporta rosa CSV</button><button data-fanta-clear>Svuota rosa</button></div>':"")
  +'</div>';
}

/* ---------- Backup / preferenze / accessibilità ---------- */
function backupPanel(){
  return section("Backup e preferenze")
  +'<div class="panel"><h3>I tuoi dati locali</h3><p class="muted mini">Preferiti, note, squadre aggiunte, rosa fantacalcio, schede e segnalazioni in bozza vivono solo in questo browser. Esporta un backup prima di cambiare dispositivo o cancellare i dati del browser.</p>'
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

/* ---------- Calendario .ics da una partita ---------- */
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

/* ---------- PWA install + service worker ---------- */
let deferredInstall=null;
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInstall=e;const b=$("#install-btn");if(b)b.hidden=false});
document.addEventListener("click",async e=>{
  if(e.target.id==="install-btn"&&deferredInstall){deferredInstall.prompt();await deferredInstall.userChoice;deferredInstall=null;e.target.hidden=true}
});
if("serviceWorker" in navigator&&location.protocol.startsWith("http")){
  window.addEventListener("load",()=>{navigator.serviceWorker.register("sw.js").catch(()=>{})});
}

function notFoundPage(){return heading("Pagina non trovata","Il collegamento non corrisponde a una sezione di PiazzaSportiva.")+'<div class="panel">'+empty("404","Controlla l\u2019indirizzo oppure riparti da una di queste sezioni.")+'<div class="row wrap">'+link("home","Home")+link("risultati","Risultati")+link("calcio-italiano","Calcio italiano")+link("squadre","Squadre")+'</div></div>'}
applyHashParams();
render();
