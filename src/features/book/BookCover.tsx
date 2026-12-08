import type { CSSProperties } from 'react';
import type { WorkSummary } from '../../adapters/contracts';

/**
 * Cloth-bound cover painted from tokens: titles are live text, never baked into art.
 * `size` scales the whole cover through a CSS variable.
 */
export function BookCover({ work, size = 'md', className = '' }: { work: WorkSummary; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const style = {
    '--cloth': work.cover.cloth,
    '--foil': work.cover.foil,
    '--ink': work.cover.ink,
  } as CSSProperties;
  return (
    <div className={`qw-cover qw-cover--${size} qw-cover--${work.cover.pattern} ${className}`} style={style} aria-hidden="true">
      <div className="qw-cover__frame">
        <span className="qw-cover__ornament" />
        <span className="qw-cover__title">{work.title}</span>
        <span className="qw-cover__rule" />
        <span className="qw-cover__author">{work.author}</span>
      </div>
    </div>
  );
}
