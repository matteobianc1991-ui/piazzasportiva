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
t("project v2", ev(`project()`).includes("Versione 2.0"));
t("quiz ampliato", ev(`quizQuestions.length`)>=8);
console.log("unit done");
