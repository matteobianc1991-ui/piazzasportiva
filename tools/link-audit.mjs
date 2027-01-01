// Audit collegamenti esterni: solo HTTPS, conteggio domini e duplicati nelle directory.
// Uso: node tools/link-audit.mjs
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const code = ["assets/app.js", "assets/features.js"].map(f => readFileSync(join(root, f), "utf8")).join("\n");
const urls = [...code.matchAll(/https:\/\/[a-z0-9.-]+\.[a-z]{2,}[^\s"'<>)]*/gi)].map(m => m[0].replace(/[.,;]+$/, ""));
const insecure = [...code.matchAll(/(?:href=|fetch\()["']http:\/\//g)].length;
const domains = new Map();
for (const u of urls) { try { const d = new URL(u).hostname; domains.set(d, (domains.get(d) || 0) + 1); } catch { console.log("URL non valido:", u); process.exitCode = 1; } }
console.log(`URL HTTPS trovati: ${urls.length} · domini unici: ${domains.size} · riferimenti http:// insicuri: ${insecure}`);
console.log([...domains.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15).map(([d, n]) => `${n} ${d}`).join("\n"));
if (insecure) process.exit(1);
