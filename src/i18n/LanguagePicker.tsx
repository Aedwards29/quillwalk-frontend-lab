import { useId, useState } from 'react';
import { LOCALES, isLocale, useLanguage, useT } from '.';

/**
 * Language choice. A native select, so it works with every keyboard, screen reader and phone picker.
 * Each language is listed in its own name and script; the English name is read out alongside, so
 * someone who has landed in a language they can't read can still find their way back.
 */
export function LanguagePicker({ className = '', compact = false }: { className?: string; compact?: boolean }) {
  const id = useId();
  const t = useT();
  const locale = useLanguage((s) => s.locale);
  const setLocale = useLanguage((s) => s.setLocale);
  const [busy, setBusy] = useState(false);
  return (
    <div className={`qw-lang ${compact ? 'qw-lang--compact' : ''} ${className}`}>
      <label htmlFor={id} className="qw-lang__label">
        <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6">
          <circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.6 2.6 2.6 15.4 0 18M12 3c-2.6 2.6-2.6 15.4 0 18" />
        </svg>
        <span className={compact ? 'sr-only' : ''}>{t('Language')}</span>
        {locale !== 'en' && <span className="sr-only"> (Language)</span>}
      </label>
      <select id={id} className="qw-lang__select" value={locale} aria-busy={busy} disabled={busy}
        onChange={(e) => {
          const v = e.target.value;
          if (!isLocale(v)) return;
          setBusy(true);
          void setLocale(v).finally(() => setBusy(false));
        }}>
        {LOCALES.map((l) => (
          <option key={l.code} value={l.code} lang={l.code} dir={l.dir}>
            {l.code === 'en' || l.name === l.english ? l.name : `${l.name} · ${l.english}`}
          </option>
        ))}
      </select>
    </div>
  );
}
