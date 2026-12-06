// Liste les clés de traduction utilisées dans le code et signale celles qui n'ont aucune traduction
// (ni dans le backend, ni dans src/lib/dict*.ts).  Usage : node scripts/i18n-keys.mjs [urlBackend]
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const API = process.argv[2] || process.env.API_URL || 'http://localhost:4000';
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = walk('src').filter((f) => /\.(ts|tsx)$/.test(f));
const used = new Set();
for (const f of files) {
  const s = readFileSync(f, 'utf8');
  for (const m of s.matchAll(/\bt\(\s*'([a-zA-Z0-9_.]+)'/g)) used.add(m[1]);
  for (const m of s.matchAll(/\bt\(\s*`([a-zA-Z0-9_.]+)\.\$\{/g)) used.add(`${m[1]}.*`);
  for (const m of s.matchAll(/(?:labelKey|tk|k):\s*'([a-zA-Z0-9_.]+)'/g)) used.add(m[1]);
}
const dict = new Set();
for (const f of files.filter((x) => /dict/.test(x))) for (const m of readFileSync(f, 'utf8').matchAll(/'([a-zA-Z0-9_.]+)':\s*\[\s*'/g)) dict.add(m[1]);
let backend = new Set();
try { const r = await fetch(`${API}/v1/bootstrap?lang=en`); backend = new Set(Object.keys((await r.json()).strings)); } catch { console.warn('backend injoignable : seules les clés du dictionnaire local sont vérifiées'); }
const missing = [...used].filter((k) => !k.endsWith('.*') && !dict.has(k) && !backend.has(k)).sort();
console.log(`${used.size} clés utilisées · ${dict.size} dans le dictionnaire · ${backend.size} dans le backend`);
if (missing.length) { console.log('MANQUANTES :\n' + missing.join('\n')); process.exitCode = 1; } else console.log('Toutes les clés ont une traduction.');
