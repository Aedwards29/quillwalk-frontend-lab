import { useId } from 'react';
import { MARK, WORD } from './brand';

/** The quill colophon on its own: one colour (currentColor), any size. */
export function QuillMark({ className = '', title }: { className?: string; title?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 100 100" className={className} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true} focusable="false">
      <defs>
        <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
          <rect width="100" height="100" fill="#fff" />
          <g transform="rotate(32 50 50)">
            <path d={MARK.shaft} stroke="#000" strokeWidth={1.9} strokeLinecap="round" />
            {MARK.notches.map((d) => <path key={d} d={d} fill="#000" />)}
          </g>
        </mask>
      </defs>
      <g fill="currentColor" mask={`url(#${CSS.escape(id)})`}>
        <g transform="rotate(32 50 50)"><path d={MARK.vane} /><path d={MARK.barrel} /></g>
      </g>
      <path d={MARK.walk} fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
    </svg>
  );
}

/**
 * The Quillwalk lockup: quill colophon and the outlined Young Serif wordmark. `compact` drops the word
 * on very small spaces. Colour comes from the surrounding text colour.
 */
export function Wordmark({ compact = false, className = '' }: { compact?: boolean; className?: string }) {
  const id = useId();
  if (compact) return <QuillMark className={className} title="Quillwalk" />;
  return (
    <svg viewBox="-1320 -960 6340 1250" className={className} role="img" aria-label="Quillwalk" focusable="false">
      <defs>
        <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
          <rect width="100" height="100" fill="#fff" />
          <g transform="rotate(32 50 50)">
            <path d={MARK.shaft} stroke="#000" strokeWidth={1.9} strokeLinecap="round" />
            {MARK.notches.map((d) => <path key={d} d={d} fill="#000" />)}
          </g>
        </mask>
      </defs>
      <g transform="translate(-1300 -930) scale(12)">
        <g fill="currentColor" mask={`url(#${CSS.escape(id)})`}>
          <g transform="rotate(32 50 50)"><path d={MARK.vane} /><path d={MARK.barrel} /></g>
        </g>
        <path d={MARK.walk} fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
      </g>
      <path d={WORD} fill="currentColor" />
    </svg>
  );
}
