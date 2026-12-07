// Fails if the initial JS or CSS (gzipped) exceeds the agreed Milestone 1 budget.
import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';

const BUDGET = { js: 180 * 1024, css: 30 * 1024 };
const dir = 'dist/assets';
const totals = { js: 0, css: 0 };
for (const f of readdirSync(dir)) {
  const ext = f.endsWith('.js') ? 'js' : f.endsWith('.css') ? 'css' : null;
  if (ext) totals[ext] += gzipSync(readFileSync(join(dir, f))).length;
}
let ok = true;
for (const k of Object.keys(BUDGET)) {
  const pass = totals[k] <= BUDGET[k];
  ok &&= pass;
  console.log(`${pass ? 'ok  ' : 'FAIL'} ${k}: ${(totals[k] / 1024).toFixed(1)} KB gzip (budget ${BUDGET[k] / 1024} KB)`);
}
process.exit(ok ? 0 : 1);
