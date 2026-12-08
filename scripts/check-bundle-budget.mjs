// Budgets (gzip): initial JS/CSS loaded by index.html, and each lazy chunk (e.g. the 3D scene).
import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';

const BUDGET = { initialJs: 180, initialCss: 30, lazyChunk: 350 }; // KB
const html = readFileSync('dist/index.html', 'utf8');
const initial = new Set([...html.matchAll(/(?:src|href)="\/assets\/([^"]+)"/g)].map((m) => m[1]));
const gz = (f) => gzipSync(readFileSync(join('dist/assets', f))).length / 1024;

let initialJs = 0, initialCss = 0, ok = true;
const lazy = [];
for (const f of readdirSync('dist/assets')) {
  if (f.endsWith('.js')) initial.has(f) ? (initialJs += gz(f)) : lazy.push([f, gz(f)]);
  else if (f.endsWith('.css') && initial.has(f)) initialCss += gz(f);
}
const check = (label, kb, max) => { const pass = kb <= max; ok &&= pass; console.log(`${pass ? 'ok  ' : 'FAIL'} ${label}: ${kb.toFixed(1)} KB gzip (budget ${max} KB)`); };
check('initial JS', initialJs, BUDGET.initialJs);
check('initial CSS', initialCss, BUDGET.initialCss);
for (const [f, kb] of lazy) check(`lazy ${f}`, kb, BUDGET.lazyChunk);
process.exit(ok ? 0 : 1);
