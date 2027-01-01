// Audit SEO locale 0 euro: meta, canonical, JSON-LD, sitemap, robots.
import {readFileSync} from "node:fs";import {dirname,join} from "node:path";import {fileURLToPath} from "node:url";
const root=join(dirname(fileURLToPath(import.meta.url)),"..");
const html=readFileSync(join(root,"index.html"),"utf8"),sitemap=readFileSync(join(root,"sitemap.xml"),"utf8"),robots=readFileSync(join(root,"robots.txt"),"utf8");
const checks=[["title",/<title>[^<]{10,}<\/title>/.test(html)],["description",/name="description" content="[^"]{50,}"/.test(html)],["canonical",html.includes('rel="canonical" href="https://piazzasportiva.pages.dev/"')],["og",html.includes('property="og:title"')],["twitter",html.includes('name="twitter:card"')],["jsonld",html.includes('"@type":"WebSite"')&&html.includes('"@type":"ItemList"')],["robots",robots.includes("Sitemap:")],["sitemap",sitemap.includes("https://piazzasportiva.pages.dev/")]];
for(const [n,ok] of checks)console.log((ok?"OK  ":"FAIL")+" "+n);
if(checks.some(([,ok])=>!ok))process.exit(1);
console.log("SEO audit superato: "+checks.length+"/"+checks.length);
