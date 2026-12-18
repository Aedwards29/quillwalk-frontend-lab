// Free, local translation with one narrator per language (ADR 0004).
//
// Runs an open model on your own computer through Ollama (or any OpenAI-compatible local server such as
// LM Studio, llama.cpp or vLLM), so nothing is paid for and nothing leaves the machine. Each language has
// its own narrator brief (scripts/narrators.mjs) so jokes, idioms and metaphors are adapted, not
// translated word for word.
//
// Setup (once):  install Ollama from https://ollama.com, then  `ollama pull gemma3:27b`  (or gemma3:12b on
// a smaller GPU). Ollama must be running.
//
// Interface and fixture text (src/i18n/source.json -> src/i18n/locales/<code>.json):
//   npm run narrate                       fill in every string missing from every language
//   npm run narrate -- --lang fr,ja       only these languages
//   npm run narrate -- --lang fr --redo   re-translate everything for French (overwrites)
//
// A book or chapter (plain text or Markdown, paragraphs separated by blank lines):
//   npm run narrate -- --book chapters/dracula-1.md --lang fr,es
//   writes chapters/dracula-1.fr.md, chapters/dracula-1.es.md ... translating paragraph by paragraph with
//   the previous paragraphs as context, so voice and running jokes carry through the chapter.
//
// Options: --model gemma3:27b  --endpoint http://localhost:11434/v1  --batch 20
// Or set NARRATOR_MODEL and NARRATOR_ENDPOINT.

import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NARRATORS, SHARED_RULES } from './narrators.mjs';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : fallback; };
const flag = (name) => args.includes(`--${name}`);

const MODEL = opt('model', process.env.NARRATOR_MODEL ?? 'gemma3:27b');
const ENDPOINT = opt('endpoint', process.env.NARRATOR_ENDPOINT ?? 'http://localhost:11434/v1').replace(/\/$/, '');
const BATCH = Number(opt('batch', '20'));
const langs = (opt('lang', Object.keys(NARRATORS).join(','))).split(',').map((s) => s.trim()).filter(Boolean);
for (const l of langs) if (!NARRATORS[l]) { console.error(`No narrator for "${l}". Known: ${Object.keys(NARRATORS).join(', ')}`); process.exit(1); }

// Local servers only, unless someone deliberately points this elsewhere: this script must never run up a bill by accident.
if (!/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?\//.test(`${ENDPOINT}/`) && !flag('allow-remote')) {
  console.error(`Refusing to send text to ${ENDPOINT}: narrators run locally. Pass --allow-remote only for a server you run yourself.`);
  process.exit(1);
}

const placeholders = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');

async function chat(system, user, json) {
  let res;
  try {
    res = await fetch(`${ENDPOINT}/chat/completions`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        model: MODEL, temperature: 0.4, stream: false,
        ...(json ? { response_format: { type: 'json_object' } } : {}),
        messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
      }),
    });
  } catch (e) {
    throw new Error(`Could not reach ${ENDPOINT}. Is Ollama running? (${e.message})`);
  }
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  const data = await res.json();
  return data.choices?.[0]?.message?.content ?? '';
}

const systemFor = (code) => `${SHARED_RULES}\n\nTarget language: ${NARRATORS[code].language}.\n${NARRATORS[code].brief}`;

/* ---------------- interface strings ---------------- */

async function translateStrings(code) {
  const source = JSON.parse(readFileSync(join(root, 'src/i18n/source.json'), 'utf8'));
  const file = join(root, 'src/i18n/locales', `${code}.json`);
  const current = existsSync(file) && !flag('redo') ? JSON.parse(readFileSync(file, 'utf8')) : {};
  const todo = source.filter((s) => !current[s]);
  console.log(`${code}: ${todo.length} of ${source.length} strings to translate with ${MODEL}`);
  for (let i = 0; i < todo.length; i += BATCH) {
    const batch = todo.slice(i, i + BATCH);
    const input = Object.fromEntries(batch.map((s, k) => [String(k + 1), s]));
    let out = null;
    for (let attempt = 0; attempt < 3 && !out; attempt++) {
      const reply = await chat(systemFor(code),
        `Translate each value into ${NARRATORS[code].language}. These are strings from the Quillwalk website and its sample stories. Reply with a JSON object with the same keys and only the translations as values.\n\n${JSON.stringify(input, null, 1)}`, true);
      try {
        const parsed = JSON.parse(reply.slice(reply.indexOf('{'), reply.lastIndexOf('}') + 1));
        const bad = batch.filter((s, k) => typeof parsed[String(k + 1)] !== 'string' || placeholders(parsed[String(k + 1)]) !== placeholders(s));
        if (bad.length) throw new Error(`placeholders or entries wrong for: ${bad.slice(0, 3).join(' | ')}`);
        out = parsed;
      } catch (e) { console.warn(`  retry (${e.message})`); }
    }
    if (!out) { console.error(`  gave up on strings ${i + 1}-${i + batch.length}; run again to retry them`); continue; }
    batch.forEach((s, k) => { current[s] = out[String(k + 1)].trim(); });
    const ordered = Object.fromEntries(source.filter((s) => current[s]).map((s) => [s, current[s]]));
    writeFileSync(file, `${JSON.stringify(ordered, null, 2)}\n`);
    console.log(`  ${Math.min(i + BATCH, todo.length)}/${todo.length}`);
  }
}

/* ---------------- books ---------------- */

async function translateBook(path, code) {
  const text = readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
  const paragraphs = text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const out = [];
  console.log(`${code}: ${paragraphs.length} paragraphs from ${path}`);
  for (const [i, p] of paragraphs.entries()) {
    const before = paragraphs.slice(Math.max(0, i - 3), i).join('\n\n');
    const done = out.slice(-2).join('\n\n');
    const reply = await chat(systemFor(code),
      `You are narrating a classic novel in ${NARRATORS[code].language}. Keep the author's voice, the period feel, running jokes and character voices consistent with what you have already written.\n\n`
      + (before ? `Previous English paragraphs, for context only:\n"""\n${before}\n"""\n\nYour translation of the last of them, for continuity:\n"""\n${done}\n"""\n\n` : '')
      + `Translate this paragraph. Reply with the translation only.\n"""\n${p}\n"""`, false);
    out.push(reply.trim().replace(/^"""\s*|\s*"""$/g, ''));
    process.stdout.write(`\r  ${i + 1}/${paragraphs.length}`);
  }
  const target = path.slice(0, path.length - extname(path).length) + `.${code}${extname(path) || '.txt'}`;
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, `${out.join('\n\n')}\n`);
  console.log(`\n  wrote ${target}`);
}

const book = opt('book');
for (const code of langs) {
  if (book) await translateBook(book, code);
  else await translateStrings(code);
}
