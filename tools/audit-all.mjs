// Audit completo locale 0 euro: esegue tutti gli audit del progetto.
import {spawnSync} from "node:child_process";import {dirname,join} from "node:path";import {fileURLToPath} from "node:url";
const here=dirname(fileURLToPath(import.meta.url));
const audits=["link-audit.mjs","seo-audit.mjs","a11y-audit.mjs","perf-audit.mjs","security-audit.mjs","pwa-audit.mjs"];
let fail=0;
for(const a of audits){console.log("\n== "+a+" ==");const r=spawnSync(process.execPath,[join(here,a)],{stdio:"inherit"});if(r.status!==0)fail++;}
console.log("\nAudit completo: "+(audits.length-fail)+"/"+audits.length+" superati");
if(fail)process.exit(1);
