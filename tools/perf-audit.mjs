// Audit performance locale: budget dimensioni statiche.
import {statSync} from "node:fs";import {dirname,join} from "node:path";import {fileURLToPath} from "node:url";
const root=join(dirname(fileURLToPath(import.meta.url)),"..");
const budgets=[["index.html",20000],["assets/app.css",40000],["assets/app.js",180000],["assets/features.js",200000],["sw.js",10000]];
let fail=0;for(const [f,max] of budgets){const n=statSync(join(root,f)).size;const ok=n<=max;if(!ok)fail++;console.log((ok?"OK  ":"FAIL")+" "+f+" "+n+"/"+max+" byte")}
if(fail)process.exit(1);console.log("Perf audit superato: "+budgets.length+"/"+budgets.length);
