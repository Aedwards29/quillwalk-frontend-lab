import type { CSSProperties } from 'react';
import type { WorkSummary } from '../../adapters/contracts';
import { QuillMark } from '../../design-system/Wordmark';
import { translate } from '../../i18n';
import { EMBLEM, GENRE_COLOUR, GENRE_SHORT, seriesNumber } from './series';

/**
 * A volume of the Quillwalk Library: a flat, three-band paperback jacket. Genre colour, a white title band,
 * genre colour again, with the volume's number and its own drawn emblem. Titles are live text, never baked in.
 * `size` scales the whole jacket through a CSS variable.
 */
export function BookCover({ work, size = 'md', className = '' }: { work: WorkSummary; size?: 'xs' | 'sm' | 'md' | 'lg'; className?: string }) {
  const style = { '--band': GENRE_COLOUR[work.genre] } as CSSProperties;
  const emblem = EMBLEM[work.id];
  return (
    <div className={`qw-cover qw-cover--${size}${work.title.length > 24 ? ' qw-cover--long' : ''} ${className}`} style={style} aria-hidden="true" data-genre={work.genre}>
      <div className="qw-cover__top">
        <span className="qw-cover__no">{translate('No. {n}', { n: seriesNumber(work.id) })}</span>
        <QuillMark className="qw-cover__colophon" />
        <span className="qw-cover__genre">{translate(GENRE_SHORT[work.genre])}</span>
      </div>
      <div className="qw-cover__band">
        <span className="qw-cover__title">{work.title}</span>
        <span className="qw-cover__author">{work.author}</span>
      </div>
      <div className="qw-cover__foot">
        {emblem && (
          <svg viewBox="0 0 24 24" className="qw-cover__emblem" fill="currentColor">
            <path d={emblem} fillRule="evenodd" />
          </svg>
        )}
        <span className="qw-cover__imprint">Quillwalk</span>
      </div>
    </div>
  );
}
