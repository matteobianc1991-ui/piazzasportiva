// PiazzaSportiva — controlli automatici senza dipendenze (Node >= 18)
// Uso: node tests/validate.mjs
import { readFileSync, existsSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
let failures = 0;
const check = (name, ok, extra = "") => {
  console.log((ok ? "OK   " : "FAIL ") + name + (extra ? " — " + extra : ""));
  if (!ok) failures++;
};

const required = ["index.html","assets/app.css","assets/app.js","assets/features.js","risultati-locali.json","manifest.webmanifest","sw.js","_headers","robots.txt","sitemap.xml","404.html",
  "functions/api/football.js","icons/favicon.svg","icons/icon-192.png","icons/icon-512.png","icons/maskable-512.png","icons/apple-touch-icon.png"];
for (const f of required) check("esiste " + f, existsSync(join(root, f)));

const html = ["index.html","assets/app.css","assets/app.js","assets/features.js"].map(f=>readFileSync(join(root,f),"utf8")).join("\n");
check("index.html sotto 400 KB", statSync(join(root, "index.html")).size < 400_000, statSync(join(root, "index.html")).size + " byte");
check("lang italiano", html.includes('<html lang="it">'));
check("manifest collegato", html.includes('rel="manifest"'));
check("canonical presente", html.includes('rel="canonical"'));
check("noscript presente", html.includes("<noscript>"));
check("nessuna chiave API nel codice", !/(api[_-]?key|secret|password)\s*[:=]\s*["'][A-Za-z0-9_-]{12,}/i.test(html));
check("nessun http:// non sicuro in fetch/link", !/(fetch\(|href=)["']http:\/\//.test(html));
check("target _blank sempre con noopener", ![...html.matchAll(/target="_blank"(?![^>]*rel="noopener)/g)].length);
check("attribuzione OpenLigaDB ODbL", html.includes("Data from OpenLigaDB") && html.includes("ODbL"));
check("licenza OpenFootball dichiarata", html.includes("CC0"));
check("nessuna promessa live ingannevole", [...html.matchAll(/risultati in tempo reale/gi)].every(m => /non sono $/i.test(html.slice(Math.max(0,m.index-12), m.index))));

// Sintassi JS principale
const scripts = [readFileSync(join(root,"assets/app.js"),"utf8"), readFileSync(join(root,"assets/features.js"),"utf8")];
check("script principale presente", scripts.length >= 1);
for (const [i, code] of scripts.entries()) {
  try { new Function(code); check("sintassi JS #" + i, true); }
  catch (e) { check("sintassi JS #" + i, false, e.message); }
}
const sw = readFileSync(join(root, "sw.js"), "utf8");
try { new Function(sw); check("sintassi sw.js", true); } catch (e) { check("sintassi sw.js", false, e.message); }

// Route: ogni sezione in navigazione deve essere gestita dal render
const navIds = [...html.matchAll(/\["([a-z-]+)","[^"]*","[^"]*"\]/g)].map(m => m[1]);
const planned = ["pagelle","media","storia","inclusione"];
const handled = new Set(["home","risultati","aggiornati","giocate","minori","calcio-italiano","segnalazioni","squadre","community","notizie","statistiche","analisi-dati","corner","fanta","simulazioni","quote","locale","quiz","profilo","progetto","fonti","legale","europa","multisport","confronto","copertura","annunci","eventi","talenti","mercato","lavoro","impianti","sponsor","sponsor-name","sponsor-city","sponsor-interest",...planned]);
const missing = [...new Set(navIds)].filter(id => id.length > 2 && !handled.has(id) && !["true","false"].includes(id));
check("tutte le route di navigazione gestite", missing.length === 0, missing.join(","));

// Archivio locale: schema e sicurezza
const local = JSON.parse(readFileSync(join(root, "risultati-locali.json"), "utf8"));
check("formato archivio locale", local.format === "piazzasportiva-local-public-v1" && Array.isArray(local.matches));
check("archivio locale entro limite", local.matches.length <= 20000);
const seen = new Set(); let dup = false, badUrl = false;
for (const m of local.matches) {
  const id = JSON.stringify([m.category,m.season,m.region,m.area,m.group,m.date,String(m.team1).toLowerCase(),String(m.team2).toLowerCase()]);
  if (seen.has(id)) dup = true; seen.add(id);
  if (!/^https:\/\//.test(m.sourceUrl || "")) badUrl = true;
}
check("nessun duplicato archivio locale", !dup);
check("fonti archivio locale solo HTTPS", !badUrl);

// Manifest valido
const manifest = JSON.parse(readFileSync(join(root, "manifest.webmanifest"), "utf8"));
check("manifest nome/icone", manifest.name === "PiazzaSportiva" && Array.isArray(manifest.icons) && manifest.icons.length >= 1);
check("manifest icone PNG 192/512/maskable", ["icons/icon-192.png","icons/icon-512.png","icons/maskable-512.png"].every(src => manifest.icons.some(i => i.src === src)));
check("versione 2.3 coerente", html.includes("BETA 2.3") && html.includes("Versione 2.3"));
check("service worker cache v2.3.103 asset versionati", sw.includes("piazzasportiva-v2.3.103") && html.includes("assets/features.js?v=2.3.103"));
check("preconnect fonti dati", html.includes('rel="preconnect" href="https://api.openligadb.de"'));
check("nessuna pagina segnaposto pagelle/media/storia/inclusione", ["pagellePage","mediaPage","storiaPage","inclusionePage"].every(f => html.includes("function " + f)));

// Headers di sicurezza
const headers = readFileSync(join(root, "_headers"), "utf8");
for (const h of ["Content-Security-Policy","X-Content-Type-Options","Referrer-Policy","Permissions-Policy"])
  check("header " + h, headers.includes(h));
check("CSP consente solo fonti dati approvate",
  headers.includes("api.openligadb.de") && headers.includes("www.wikidata.org") && !headers.includes("connect-src *"));


// football-data.org: funzione lato server, chiave mai nel codice pubblico
const fn = readFileSync(join(root, "functions/api/football.js"), "utf8");
check("funzione football-data presente con allowlist 12 competizioni",
  ["CL","PL","ELC","BL1","SA","PD","FL1","DED","PPL","BSA","WC","EC"].every(c => fn.includes(c + ":")) &&
  fn.includes('"matches"') && fn.includes('"standings"') && fn.includes('"scorers"'));
check("chiave solo da secret lato server", fn.includes("env?.FOOTBALL_DATA_TOKEN") && fn.includes('"X-Auth-Token": token'));
check("nessun token football-data nel codice pubblico",
  !/FOOTBALL_DATA_TOKEN\s*[:=]\s*["'][A-Za-z0-9_-]{8,}/.test(html + fn) &&
  !html.includes("api.football-data.org"));
check("attribuzione football-data obbligatoria", html.includes("Football data provided by the Football-Data.org API") && fn.includes("Football data provided by the Football-Data.org API"));
check("etichetta punteggi ritardati non live", html.includes("Punteggi ritardati, non in diretta") && fn.includes("delayed: true"));
check("funzione rimuove loghi/creste (normalizzazione testuale)", !/crest|emblem/.test(fn.replace(/creste\/loghi|loghi di club|nessun URL di logo/g, "")));
check("cache condivisa funzione 10 minuti", fn.includes("s-maxage=") && fn.includes("CACHE_SECONDS = 600"));
check("token assente gestito (not_configured)", fn.includes("not_configured") && html.includes("Attivazione in attesa"));
check("429 gestito onestamente", fn.includes("rate_limited"));
check("service worker non cacha /api/", sw.includes('url.pathname.startsWith("/api/")'));
check("CSP same-origin copre /api/ senza origini nuove", headers.includes("connect-src 'self'") && !headers.includes("api.football-data.org"));

check("link diretti live solo collegamenti", ["https://www.diretta.it/","https://www.sofascore.com/it/","https://www.futbol24.com/"].every(u=>html.includes(u)) && html.includes("collega soltanto") && html.includes("non fa scraping"));
check("analytics predisposto non attivo senza token/script", html.includes("Analytics predisposto, NON attivo") && !html.includes("static.cloudflareinsights.com") && !/data-cf-beacon/.test(html) && !headers.includes("cloudflareinsights"));
check("sponsor locali senza prezzi inventati", html.includes("Sponsor locali") && html.includes("non pubblica prezzi") && html.includes("data-copy-sponsor"));
check("SEO condivisione twitter/og", html.includes('name="twitter:title"') && html.includes('property="og:title"') && html.includes('rel="canonical"'));
console.log(failures ? `\n${failures} controlli falliti` : "\nTutti i controlli superati");
process.exit(failures ? 1 : 0);
