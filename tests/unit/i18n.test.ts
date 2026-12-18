import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { extract } from '../../scripts/i18n-extract.mjs';
import { LOCALES, detectLocale, format } from '../../src/i18n';
import { splitWords } from '../../src/features/reader/paginate';

const dir = join(__dirname, '../../src/i18n');
const source: string[] = JSON.parse(readFileSync(join(dir, 'source.json'), 'utf8'));
const holes = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe('languages', () => {
  it('source.json lists every marked string in the code', () => {
    expect(source).toEqual(extract());
  });

  it('offers every language with a translation file, and nothing else', () => {
    const files = readdirSync(join(dir, 'locales')).map((f) => f.replace(/\.json$/, '')).sort();
    expect(files).toEqual(LOCALES.map((l) => l.code).filter((c) => c !== 'en').sort());
  });

  for (const { code } of LOCALES.filter((l) => l.code !== 'en')) {
    it(`${code}: translates every string and keeps its placeholders`, () => {
      const messages: Record<string, string> = JSON.parse(readFileSync(join(dir, 'locales', `${code}.json`), 'utf8'));
      const missing = source.filter((s) => !messages[s]?.trim());
      expect(missing, `${missing.length} missing`).toEqual([]);
      const wrong = source.filter((s) => holes(s).join() !== holes(messages[s]!).join());
      expect(wrong).toEqual([]);
      const stale = Object.keys(messages).filter((k) => !source.includes(k));
      expect(stale).toEqual([]);
    });
  }

  it('picks the browser language, and Filipino for Tagalog', () => {
    expect(detectLocale(['pt-BR', 'en'])).toBe('pt');
    expect(detectLocale(['tl-PH'])).toBe('fil');
    expect(detectLocale(['de-DE', 'si-LK'])).toBe('si');
    expect(detectLocale(['de-DE'])).toBe('en');
  });

  it('fills placeholders', () => {
    expect(format('Page {n} of {total}', { n: 2, total: 9 })).toBe('Page 2 of 9');
  });

  it('breaks Japanese text where it can end a page, without losing any of it', () => {
    const text = '手紙は火曜日に届いた。それがまず、おかしなことだった。';
    const parts = splitWords(text, 'ja');
    expect(parts.length).toBeGreaterThan(4);
    expect(parts.join('')).toBe(text);
  });
});
