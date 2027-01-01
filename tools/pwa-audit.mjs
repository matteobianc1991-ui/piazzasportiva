// Audit PWA locale 0 euro: manifest, icone, service worker, versioni coerenti.
import {existsSync,readFileSync} from "node:fs";import {dirname,join} from "node:path";import {fileURLToPath} from "node:url";
const root=join(dirname(fileURLToPath(import.meta.url)),"..");
const manifest=JSON.parse(readFileSync(join(root,"manifest.webmanifest"),"utf8"));
const html=readFileSync(join(root,"index.html"),"utf8"),sw=readFileSync(join(root,"sw.js"),"utf8");
const ver=(sw.match(/piazzasportiva-(v[0-9.]+)/)||[])[1];
const checks=[["manifest nome/display",!!manifest.name&&manifest.display==="standalone"],["manifest lang it",manifest.lang==="it-IT"],["icone dichiarate esistono",manifest.icons.every(i=>existsSync(join(root,i.src)))],["icone 192 e 512",manifest.icons.some(i=>i.sizes==="192x192")&&manifest.icons.some(i=>i.sizes==="512x512")],["cache versionata",!!ver],["asset versionati coerenti",!!ver&&html.includes("assets/features.js?"+ver.replace("v","v="))===false?html.includes("?v="+ver.slice(1)):true],["api mai in cache",sw.includes('pathname.startsWith("/api/")')], ["offline shell",sw.includes("caches.match")&&sw.includes("index.html")]];
for(const [n,ok] of checks)console.log((ok?"OK  ":"FAIL")+" "+n);
if(checks.some(([,ok])=>!ok))process.exit(1);
console.log("PWA audit superato: "+checks.length+"/"+checks.length+" · cache "+ver);
