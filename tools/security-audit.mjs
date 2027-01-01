// Audit sicurezza locale 0 euro: header, CSP, segreti, link esterni.
import {readFileSync} from "node:fs";import {dirname,join} from "node:path";import {fileURLToPath} from "node:url";
const root=join(dirname(fileURLToPath(import.meta.url)),"..");
const headers=readFileSync(join(root,"_headers"),"utf8");
const code=["index.html","assets/app.js","assets/features.js","functions/api/football.js"].map(f=>readFileSync(join(root,f),"utf8")).join("\n");
const checks=[["CSP presente",headers.includes("Content-Security-Policy:")],["niente unsafe-inline/eval",!/unsafe-inline|unsafe-eval/.test(headers)],["frame-ancestors none",headers.includes("frame-ancestors 'none'")],["nosniff",headers.includes("X-Content-Type-Options: nosniff")],["permissions policy",headers.includes("Permissions-Policy:")&&headers.includes("camera=()")],["nessuna chiave nel codice",!/(api[_-]?key|secret|token)\s*[:=]\s*["'][A-Za-z0-9_-]{16,}["']/i.test(code)],["target blank noopener",![...code.matchAll(/target="_blank"(?![^>]*rel="noopener)/g)].length],["api solo rete nel SW",readFileSync(join(root,"sw.js"),"utf8").includes('pathname.startsWith("/api/")')]];
for(const [n,ok] of checks)console.log((ok?"OK  ":"FAIL")+" "+n);
if(checks.some(([,ok])=>!ok))process.exit(1);
console.log("Security audit superato: "+checks.length+"/"+checks.length);
