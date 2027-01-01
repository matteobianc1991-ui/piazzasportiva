// Audit accessibilità locale 0 euro.
import {readFileSync} from "node:fs";import {dirname,join} from "node:path";import {fileURLToPath} from "node:url";
const root=join(dirname(fileURLToPath(import.meta.url)),"..");
const html=["index.html","assets/app.js","assets/features.js","assets/app.css"].map(f=>readFileSync(join(root,f),"utf8")).join("\n");
const checks=[["lang it",html.includes('<html lang="it">')], ["viewport",html.includes('name="viewport"')], ["skip/aria",/aria-label|role="status"/.test(html)], ["focus visibile",/:focus/.test(html)], ["target noopener",![...html.matchAll(/target="_blank"(?![^>]*rel="noopener)/g)].length], ["alt immagini",![...html.matchAll(/<img(?![^>]*alt=)/g)].length], ["riduci animazioni",html.includes("prefers-reduced-motion")||html.includes("reduceMotion")]];
for(const [n,ok] of checks)console.log((ok?"OK  ":"FAIL")+" "+n);
if(checks.some(([,ok])=>!ok))process.exit(1);
console.log("A11y audit superato: "+checks.length+"/"+checks.length);
