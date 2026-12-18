import { msg } from '../../../i18n';
/**
 * The front-on bookshelf, after the owner's shelf illustration (public/art/shelf/shelf-plate.webp, N-SHF-30
 * v01: the same picture on the bookcase opening's own 2.52:1 shape). Everything here is in the plate's own
 * pixels at 6048 × 2400 (y from the top; the numbers are the asset's layout.json), so the clickable, moving
 * and glowing places line up with what is painted. One unit of the 3D scene is UNIT plate pixels: the old
 * 2000 × 857 plate was 100 px per unit, and this one is the same picture scaled 2.8 times, so units and the
 * sizes of everything built in them are unchanged.
 *
 * The plate is the dressing: shelves, the lamps, the rolling ladder and the books nobody picks up. On it
 * stand the living parts: seven open-book worlds (each its own animation), the bronze figures, and the
 * runs of real books, which are 3D and can be pulled out.
 */
export const SHELF = { w: 6048, h: 2400 } as const;
export const UNIT = 2400 / 8.57;
export type Rect = readonly [x0: number, y0: number, x1: number, y1: number];

export type WorldKind = 'galaxy' | 'falls' | 'sea' | 'snow' | 'moon' | 'garden' | 'door';
export interface World {
  id: string; kind: WorldKind;
  /** The book this world is the doorway to. */
  work: string;
  label: string;
  /** The whole piece (frame and all), and the picture inside it that comes alive. */
  rect: Rect; view: Rect;
  /** An arched opening: the share of the view's height the round top takes. 0 = square. */
  arch: number;
  /** The colour of the light it gives off. */
  light: string;
}

export const WORLDS: readonly World[] = [
  { id: 'galaxy', kind: 'galaxy', work: 'time-machine', label: msg('A galaxy opened in a book'), rect: [889, 358, 1519, 840], view: [981, 403, 1427, 818], arch: 0, light: '#9db4ff' },
  { id: 'falls', kind: 'falls', work: 'oz', label: msg('A castle and its waterfall'), rect: [1539, 941, 2071, 1535], view: [1592, 991, 2029, 1501], arch: 0, light: '#ffd9a0' },
  { id: 'door', kind: 'door', work: 'wonderland', label: msg('A little door into a library'), rect: [2813, 952, 3239, 1535], view: [2920, 1033, 3136, 1518], arch: 0.3, light: '#ffb45a' },
  { id: 'sea', kind: 'sea', work: 'treasure-island', label: msg('A sea beneath the waves'), rect: [4307, 1008, 4901, 1535], view: [4346, 1042, 4861, 1509], arch: 0, light: '#5fd6ff' },
  { id: 'snow', kind: 'snow', work: 'frankenstein', label: msg('A winter forest under stars'), rect: [721, 1633, 1471, 2218], view: [791, 1652, 1379, 2190], arch: 0, light: '#b7c8ff' },
  { id: 'moon', kind: 'moon', work: 'dracula', label: msg('A castle under the moon'), rect: [3990, 1641, 4609, 2218], view: [4068, 1675, 4562, 2176], arch: 0, light: '#bcd0ff' },
  { id: 'garden', kind: 'garden', work: 'pride-prejudice', label: msg('A garden through an arch'), rect: [5027, 1675, 5461, 2190], view: [5105, 1728, 5357, 2081], arch: 0.4, light: '#ffd08a' },
];

export interface Figure {
  id: string; label: string; rect: Rect;
  /** 'dragon' also breathes embers; 'ladder' sways like a rope ladder. */
  kind: 'person' | 'dragon' | 'ladder';
  /** The book a figure leads to, if any. */
  work?: string;
}

export const FIGURES: readonly Figure[] = [
  { id: 'lady', label: msg('A bronze lady reading on her balcony'), rect: [3102, 442, 3410, 846], kind: 'person' },
  { id: 'hiker', label: msg('A bronze traveller reading on a stack of books'), rect: [4318, 476, 4676, 846], kind: 'person' },
  { id: 'hooded', label: msg('A hooded reader with an open book'), rect: [777, 1098, 1062, 1406], kind: 'person' },
  { id: 'detective', label: msg('A bronze detective with a magnifying glass'), rect: [1225, 1031, 1410, 1529], kind: 'person', work: 'sherlock' },
  { id: 'boy', label: msg('A boy sitting on the shelf edge, reading'), rect: [3561, 1227, 3769, 1708], kind: 'person' },
  { id: 'dragon', label: msg('A dragon asleep on a book'), rect: [3186, 1759, 3808, 2100], kind: 'dragon' },
  { id: 'climbers', label: msg('Tiny climbers on a rope ladder'), rect: [2385, 1059, 2558, 1535], kind: 'ladder' },
  { id: 'walker', label: msg('A tiny traveller walking the shelf'), rect: [2805, 1994, 2951, 2246], kind: 'person' },
];

/** The wall lamps, whose light breathes: x, y, radius. */
export const LAMPS: readonly [number, number, number][] = [[272, 532, 196], [2105, 532, 196], [3942, 532, 196], [5775, 532, 196]];

/**
 * Runs of shelf the real books fill, in the order they are filled (the newest addition stands first, far
 * left of the top shelf). Each run is a stretch the plate paints entirely with books, so covering it
 * whole leaves nothing painted showing around a book that is pulled out.
 */
export const RUNS: readonly Rect[] = [
  [491, 353, 883, 843], [2205, 358, 3074, 843], [3393, 353, 3842, 843], [3990, 375, 4290, 843], [474, 1680, 721, 2212], [1637, 1694, 2071, 2212],
];

export const px = (x: number, y: number): [number, number] => [(x - SHELF.w / 2) / UNIT, (SHELF.h / 2 - y) / UNIT];
