/**
 * The reading languages Quillwalk offers. English is the source language; every other locale is a
 * culturally adapted translation of it (see docs/decisions/0004-languages-and-translation.md).
 */
export const LOCALES = [
  { code: 'en', name: 'English', english: 'English', dir: 'ltr' },
  { code: 'fr', name: 'Français', english: 'French', dir: 'ltr' },
  { code: 'es', name: 'Español', english: 'Spanish', dir: 'ltr' },
  { code: 'pt', name: 'Português (Brasil)', english: 'Portuguese', dir: 'ltr' },
  { code: 'it', name: 'Italiano', english: 'Italian', dir: 'ltr' },
  { code: 'ru', name: 'Русский', english: 'Russian', dir: 'ltr' },
  { code: 'uk', name: 'Українська', english: 'Ukrainian', dir: 'ltr' },
  { code: 'pl', name: 'Polski', english: 'Polish', dir: 'ltr' },
  { code: 'ja', name: '日本語', english: 'Japanese', dir: 'ltr' },
  { code: 'ur', name: 'اردو', english: 'Urdu', dir: 'rtl' },
  { code: 'si', name: 'සිංහල', english: 'Sinhala', dir: 'ltr' },
  { code: 'ta', name: 'தமிழ்', english: 'Tamil', dir: 'ltr' },
  { code: 'fil', name: 'Filipino', english: 'Filipino', dir: 'ltr' },
  { code: 'vi', name: 'Tiếng Việt', english: 'Vietnamese', dir: 'ltr' },
] as const;

export type LocaleCode = (typeof LOCALES)[number]['code'];
export const SOURCE_LOCALE: LocaleCode = 'en';
export const isLocale = (v: unknown): v is LocaleCode => LOCALES.some((l) => l.code === v);
export const localeInfo = (code: LocaleCode) => LOCALES.find((l) => l.code === code)!;

/** Picks the best offered language from the browser's list: exact tag first, then the base language. */
export function detectLocale(preferred: readonly string[] = typeof navigator !== 'undefined' ? navigator.languages ?? [navigator.language] : []): LocaleCode {
  for (const tag of preferred) {
    const lower = tag.toLowerCase();
    const base = lower.split('-')[0]!;
    // Tagalog is the basis of Filipino; browsers report either.
    const code = base === 'tl' ? 'fil' : base;
    if (isLocale(code)) return code;
  }
  return SOURCE_LOCALE;
}
