import { useEffect, useRef } from 'react';
import { useLocale, useT } from '../../i18n';

/**
 * The title appears letter by letter. Letters are whole graphemes, so Sinhala, Tamil and Vietnamese marks stay on
 * their letters; Urdu is joined script, where a letter on its own changes shape, so it appears word by word.
 */
function pieces(title: string, locale: string): string[] {
  const Seg = (Intl as unknown as { Segmenter?: typeof Intl.Segmenter }).Segmenter;
  if (locale === 'ur') return title.split(/(\s+)/).filter(Boolean).map((w) => (/^\s+$/.test(w) ? ' ' : w));
  return Seg ? [...new Seg(locale, { granularity: 'grapheme' }).segment(title)].map((x) => x.segment) : [...title];
}

/**
 * Chapter introduction (REA_CINEMATIC_STORYTELLING §2.5, §3): a title card and one line over the
 * blurred room, while the first page is written underneath. DOM only, so it stays readable:
 * the title is real text for assistive tech, and the per-letter animation spans are hidden from it.
 * Skippable at once (button, Esc or S); it ends by itself after a few seconds.
 */
export function ChapterIntro({ kicker, title, line, reduced, onDone }: { kicker: string; title: string; line: string; reduced: boolean; onDone(): void }) {
  const skip = useRef<HTMLButtonElement>(null);
  const t = useT();
  const locale = useLocale();
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    skip.current?.focus();
    const t = window.setTimeout(() => done.current(), reduced ? 4000 : 6500);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key.toLowerCase() === 's') { e.preventDefault(); e.stopImmediatePropagation(); done.current(); }
    };
    window.addEventListener('keydown', onKey, true);
    return () => { window.clearTimeout(t); window.removeEventListener('keydown', onKey, true); };
  }, [reduced]);
  return (
    <section role="region" aria-label={t('Chapter introduction')} className={`qw-intro${reduced ? ' qw-intro--still' : ''}`}>
      <div className="qw-intro__card">
        <p className="qw-intro__kicker">{kicker}</p>
        <h2 className="qw-intro__title">
          <span className="sr-only">{title}</span>
          <span aria-hidden="true">
            {pieces(title, locale).map((ch, i) => <span key={i} style={{ animationDelay: `${300 + i * 45}ms` }}>{ch === ' ' ? ' ' : ch}</span>)}
          </span>
        </h2>
        <p className="qw-intro__line">{line}</p>
        <button ref={skip} type="button" className="qw-btn qw-btn--brass qw-intro__skip" onClick={() => done.current()}>{t('Skip introduction')}</button>
      </div>
    </section>
  );
}
