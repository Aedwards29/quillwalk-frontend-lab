/**
 * The front-on bookshelf, after the owner's shelf illustration (public/art/shelf/shelf-plate.webp).
 * Everything here is in the illustration's own pixels at 2000 × 857 (y from the top), so the clickable,
 * moving and glowing places line up with what is painted.
 *
 * The plate is the dressing: shelves, the lamps, the rolling ladder and the books nobody picks up. On it
 * stand the living parts: seven open-book worlds (each its own animation), the bronze figures, and the
 * runs of real books, which are 3D and can be pulled out.
 */
export const SHELF = { w: 2000, h: 857 } as const;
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
  { id: 'galaxy', kind: 'galaxy', work: 'time-machine', label: 'A galaxy opened in a book', rect: [238, 128, 463, 300], view: [271, 144, 430, 292], arch: 0, light: '#9db4ff' },
  { id: 'falls', kind: 'falls', work: 'oz', label: 'A castle and its waterfall', rect: [470, 336, 660, 548], view: [489, 354, 645, 536], arch: 0, light: '#ffd9a0' },
  { id: 'door', kind: 'door', work: 'wonderland', label: 'A little door into a library', rect: [925, 340, 1077, 548], view: [963, 369, 1040, 542], arch: 0.3, light: '#ffb45a' },
  { id: 'sea', kind: 'sea', work: 'treasure-island', label: 'A sea beneath the waves', rect: [1458, 360, 1670, 548], view: [1472, 372, 1656, 539], arch: 0, light: '#5fd6ff' },
  { id: 'snow', kind: 'snow', work: 'frankenstein', label: 'A winter forest under stars', rect: [178, 583, 446, 792], view: [203, 590, 413, 782], arch: 0, light: '#b7c8ff' },
  { id: 'moon', kind: 'moon', work: 'dracula', label: 'A castle under the moon', rect: [1345, 586, 1566, 792], view: [1373, 598, 1549, 777], arch: 0, light: '#bcd0ff' },
  { id: 'garden', kind: 'garden', work: 'pride-prejudice', label: 'A garden through an arch', rect: [1715, 598, 1870, 782], view: [1743, 617, 1833, 743], arch: 0.4, light: '#ffd08a' },
];

export interface Figure {
  id: string; label: string; rect: Rect;
  /** 'dragon' also breathes embers; 'ladder' sways like a rope ladder. */
  kind: 'person' | 'dragon' | 'ladder';
  /** The book a figure leads to, if any. */
  work?: string;
}

export const FIGURES: readonly Figure[] = [
  { id: 'lady', label: 'A bronze lady reading on her balcony', rect: [1028, 158, 1138, 302], kind: 'person' },
  { id: 'hiker', label: 'A bronze traveller reading on a stack of books', rect: [1462, 170, 1590, 302], kind: 'person' },
  { id: 'hooded', label: 'A hooded reader with an open book', rect: [198, 392, 300, 502], kind: 'person' },
  { id: 'detective', label: 'A bronze detective with a magnifying glass', rect: [358, 368, 424, 546], kind: 'person', work: 'sherlock' },
  { id: 'boy', label: 'A boy sitting on the shelf edge, reading', rect: [1192, 438, 1266, 610], kind: 'person' },
  { id: 'dragon', label: 'A dragon asleep on a book', rect: [1058, 628, 1280, 750], kind: 'dragon' },
  { id: 'climbers', label: 'Tiny climbers on a rope ladder', rect: [772, 378, 834, 548], kind: 'ladder' },
  { id: 'walker', label: 'A tiny traveller walking the shelf', rect: [922, 712, 974, 802], kind: 'person' },
];

/** The wall lamps, whose light breathes: x, y, radius. */
export const LAMPS: readonly [number, number, number][] = [[18, 190, 70], [672, 190, 70], [1328, 190, 70], [1982, 190, 70]];

/**
 * Runs of shelf the real books fill, in the order they are filled (the newest addition stands first, far
 * left of the top shelf). Each run is a stretch the plate paints entirely with books, so covering it
 * whole leaves nothing painted showing around a book that is pulled out.
 */
export const RUNS: readonly Rect[] = [
  [96, 126, 236, 301], [708, 128, 1018, 301], [1132, 126, 1292, 301], [1345, 134, 1452, 301], [90, 600, 178, 790], [505, 605, 660, 790],
];

export const px = (x: number, y: number): [number, number] => [(x - SHELF.w / 2) / 100, (SHELF.h / 2 - y) / 100];
