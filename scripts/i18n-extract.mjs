// Collects every interface and fixture string marked for translation (t, tr, translate, msg) into
// src/i18n/source.json: the English source for the interface translations in src/i18n/locales.
//   node scripts/i18n-extract.mjs          write source.json
//   node scripts/i18n-extract.mjs --check  fail if source.json is out of date
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

// fileURLToPath on the string, not a URL object: test environments such as jsdom replace the global URL class.
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(root, 'src');
const OUT = join(SRC, 'i18n', 'source.json');
const CALL = /\b(?:t|tr|translate|msg)\(\s*(['"])((?:\\.|(?!\1).)*)\1/g;

function* files(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) { if (name !== 'locales') yield* files(p); }
    else if (/\.(ts|tsx)$/.test(name) && !/\.d\.ts$/.test(name)) yield p;
  }
}

const unescape = (s) => s.replace(/\\(.)/g, (_, c) => ({ n: '\n', t: '\t' }[c] ?? c));

export function extract() {
  const found = new Map();
  for (const f of files(SRC)) {
    // Comments are documentation, not interface text.
    const text = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    for (const m of text.matchAll(CALL)) {
      const s = unescape(m[2]);
      if (!s.trim() || !/\p{L}/u.test(s)) continue;
      if (!found.has(s)) found.set(s, relative(root, f).replaceAll('\\', '/'));
    }
  }
  return [...found.keys()].sort((a, b) => a.localeCompare(b, 'en'));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const strings = extract();
  const json = `${JSON.stringify(strings, null, 2)}\n`;
  if (process.argv.includes('--check')) {
    const current = (() => { try { return readFileSync(OUT, 'utf8'); } catch { return ''; } })();
    if (current !== json) { console.error('src/i18n/source.json is out of date: run npm run i18n:extract'); process.exit(1); }
    console.log(`ok   ${strings.length} source strings`);
  } else {
    writeFileSync(OUT, json);
    console.log(`wrote ${strings.length} source strings to src/i18n/source.json`);
  }
}
