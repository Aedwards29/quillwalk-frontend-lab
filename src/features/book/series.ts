import type { GenreId } from '../../adapters/contracts';
import { msg } from '../../i18n';

/**
 * The Quillwalk Library series: each work is a numbered volume, and each kind of story has its colour.
 * Presentation only (numbers follow the catalogue's order); the catalogue itself stays in the adapters.
 */
export const SERIES_ORDER = ['dracula', 'frankenstein', 'time-machine', 'wonderland', 'oz', 'sherlock', 'pride-prejudice', 'treasure-island'] as const;

export function seriesNumber(workId: string): string {
  const i = SERIES_ORDER.indexOf(workId as (typeof SERIES_ORDER)[number]);
  return String(i < 0 ? SERIES_ORDER.length + 1 : i + 1).padStart(2, '0');
}

/** Band colour per kind of story (Dark Academia theme); parchment type sits on every one at 4.5:1 or better. */
export const GENRE_COLOUR: Record<GenreId, string> = {
  gothic: '#6E1A2B',
  'science-fiction': '#1F3A52',
  fantasy: '#1F4A2E',
  mystery: '#46284A',
  romance: '#8E1B3A',
  adventure: '#94401A',
};

export const GENRE_SHORT: Record<GenreId, string> = {
  gothic: msg('Gothic'), 'science-fiction': msg('Science fiction'), fantasy: msg('Fantasy'), mystery: msg('Mystery'), romance: msg('Romance'), adventure: msg('Adventure'),
};

/** Short titles for spines, where the full title would not stand. */
export const SPINE_TITLE: Record<string, string> = {
  dracula: msg('Dracula'), frankenstein: msg('Frankenstein'), 'time-machine': msg('The Time Machine'), wonderland: msg('Alice in Wonderland'),
  oz: msg('The Wizard of Oz'), sherlock: msg('Sherlock Holmes'), 'pride-prejudice': msg('Pride and Prejudice'), 'treasure-island': msg('Treasure Island'),
};

/**
 * One printed device per volume, on a 24-unit grid, filled flat (even-odd for the cut-outs), each taken from
 * its own book: the bat, the galvanic spark, the time traveller's clock, the little door's keyhole, the
 * Kansas twister, the detective's glass, the letter that changes everything, and X marks the spot.
 */
export const EMBLEM: Record<string, string> = {
  dracula: 'M12 8.6c-.5-.9-1-1.5-1.5-1.8l.2 1.7C9.5 7.6 7.1 6.7 2.4 7.4c2 1.1 2.7 2.7 2.1 4.5 1.9-.8 3.7-.3 4.6 1.7.6-1.3 1.6-1.9 2.9-1.9s2.3.6 2.9 1.9c.9-2 2.7-2.5 4.6-1.7-.6-1.8.1-3.4 2.1-4.5-4.7-.7-7.1.2-8.3 1.1l.2-1.7c-.5.3-1 .9-1.5 1.8z',
  frankenstein: 'M13.6 2 5 13.4h6.1L9.4 22l9.6-12.6h-6.2z',
  'time-machine': 'M12 2.6a9.4 9.4 0 1 0 0 18.8 9.4 9.4 0 0 0 0-18.8zM11 6.2h2v5.3l3.6 2.2-1 1.7L11 12.6z',
  wonderland: 'M12 2.8a4.3 4.3 0 0 0-2.1 8.1L8.3 21.2h7.4l-1.6-10.3A4.3 4.3 0 0 0 12 2.8z',
  oz: 'M2.5 3.5h19v2.6h-19zM4.8 8h15.4v2.4H4.8zM7.4 12.3h11.2v2.2H7.4zM9.8 16.4h6.8v2H9.8zM12.2 20.2h3.4V22h-3.4z',
  sherlock: 'M9.6 2.4a7.2 7.2 0 1 0 0 14.4 7.2 7.2 0 0 0 0-14.4zm0 2.5a4.7 4.7 0 1 1 0 9.4 4.7 4.7 0 0 1 0-9.4zM14.3 16.2l1.9-1.9 5.6 5.6-1.9 1.9z',
  'pride-prejudice': 'M2.2 5.2h19.6v13.6H2.2zM3.9 6.9v.4l8.1 6.1 8.1-6.1v-.4L12 12.8zM12 13.9a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.6z',
  'treasure-island': 'M14.6 3.4l1.6-1.6 2.6 2.6 2.6-2.6 1.6 1.6-2.6 2.6 2.6 2.6-1.6 1.6-2.6-2.6-2.6 2.6-1.6-1.6 2.6-2.6zM12.2 11h2.2v2.2h-2.2zM9 14.4h2.2v2.2H9zM5.6 16.8h2.2V19H5.6zM2 18.6h2.2v2.2H2z',
};
