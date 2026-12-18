import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { detectLocale, isLocale, localeInfo, SOURCE_LOCALE, type LocaleCode } from './locales';

export * from './locales';

/**
 * Interface translation. Source strings are the English text itself (gettext style), so code reads
 * naturally and a missing translation falls back to English rather than to a key.
 *
 *   t('Enter as a guest')
 *   t('Hello, {name}.', { name })
 *
 * Fixture text that is rendered later is marked with `msg()` so the catalogue check can find it,
 * then translated where it is shown with `t(value)`.
 */
export type Messages = Record<string, string>;
export type Vars = Record<string, string | number>;

const loaders = import.meta.glob<{ default: Messages }>('./locales/*.json');

interface LanguageState {
  locale: LocaleCode;
  /** Messages for the current locale. Empty for English. */
  messages: Messages;
  /** True once the chosen locale's messages are in memory. */
  ready: boolean;
  setLocale(code: LocaleCode): Promise<void>;
}

export const useLanguage = create<LanguageState>()(
  persist(
    (set) => ({
      locale: detectLocale(),
      messages: {},
      ready: false,
      async setLocale(code) {
        const messages = await loadMessages(code);
        set({ locale: code, messages, ready: true });
        applyDocumentLocale(code);
      },
    }),
    {
      name: 'qwlab.language', version: 1,
      partialize: ({ locale }) => ({ locale }),
      merge: (persisted, current) => {
        const locale = (persisted as { locale?: unknown } | undefined)?.locale;
        return { ...current, locale: isLocale(locale) ? locale : current.locale };
      },
    },
  ),
);

export async function loadMessages(code: LocaleCode): Promise<Messages> {
  if (code === SOURCE_LOCALE) return {};
  const load = loaders[`./locales/${code}.json`];
  return load ? (await load()).default : {};
}

/** Loads the stored (or detected) language before first paint. */
export function initLanguage(): Promise<void> {
  return useLanguage.getState().setLocale(useLanguage.getState().locale);
}

export function applyDocumentLocale(code: LocaleCode) {
  if (typeof document === 'undefined') return;
  const el = document.documentElement;
  el.lang = code;
  el.dir = localeInfo(code).dir;
}

export function format(text: string, vars?: Vars): string {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

/** Translate outside React (adapters, pagination). Components should prefer `useT()` so they re-render. */
export function translate(source: string, vars?: Vars): string {
  const { messages } = useLanguage.getState();
  return format(messages[source] || source, vars);
}

/** Marks fixture text for translation. Returns the source unchanged. */
export const msg = <T extends string>(source: T): T => source;

export type T = typeof translate;

/** Translation function for components; re-renders when the language changes. */
export function useT(): T {
  const messages = useLanguage((s) => s.messages);
  // A new function per language, so memo and effect dependencies notice the change.
  return useMemoT(messages);
}

const cache = new WeakMap<Messages, T>();
function useMemoT(messages: Messages): T {
  let fn = cache.get(messages);
  if (!fn) {
    fn = (source, vars) => format(messages[source] || source, vars);
    cache.set(messages, fn);
  }
  return fn;
}

export const useLocale = () => useLanguage((s) => s.locale);

/** Locale-aware lower case, for names of roles and places inside a sentence. Japanese, Urdu, Sinhala and Tamil have no case. */
export const lower = (text: string, locale: LocaleCode) => text.toLocaleLowerCase(locale);
