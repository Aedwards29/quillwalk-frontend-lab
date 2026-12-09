/**
 * What is under the pointer in the layered room, in the plate's own pixels (2560 × 1080), so the
 * clickable places line up with what you see. Small things (desk objects, the gramophone, books) are
 * picked in 3D; these are the large places around them.
 */
import { WINDOW } from './scene';

export type Target =
  | { kind: 'place'; id: 'bookshelf' | 'desk' | 'mantel' | 'window' | 'gramophone'; label: string }
  | { kind: 'curtains'; label: string }
  | { kind: 'desk-object'; label: string }
  | { kind: 'book'; label: string };

type Rect = [number, number, number, number];
const inRect = (r: Rect, x: number, y: number) => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3];

/** In plate pixels at the curtains' own depth (they hang in front of the window, so they move against the
 *  plate as you look around; the caller measures the pointer at that depth). The rod runs 90 px past the
 *  window each side; open, each curtain gathers to about two fifths of its half. */
const ROD: [number, number] = [WINDOW.x0 - 90, WINDOW.x1 + 90];
export function curtainRects(closed: boolean): Rect[] {
  const top = WINDOW.y0 - 40, bottom = 735;
  if (closed) return [[ROD[0] - 10, top, ROD[1] + 10, bottom]];
  const g = ((ROD[1] - ROD[0]) / 2) * 0.42;
  return [[ROD[0] - 20, top, ROD[0] + g, bottom], [ROD[1] - g, top, ROD[1] + 20, bottom]];
}

const PLACES: { id: 'bookshelf' | 'desk' | 'mantel' | 'window'; label: string; rect: Rect }[] = [
  { id: 'window', label: 'The window', rect: [WINDOW.x0 - 10, WINDOW.y0 - 30, WINDOW.x1 + 10, WINDOW.y1 + 40] },
  { id: 'mantel', label: 'The mantelpiece', rect: [1785, 470, 2235, 960] },
  { id: 'desk', label: 'Your desk', rect: [880, 690, 1690, 1080] },
  { id: 'bookshelf', label: 'The bookshelf', rect: [0, 0, 880, 900] },
];

export function placeAt(x: number, y: number, curtainsClosed: boolean, atCurtains: { x: number; y: number } = { x, y }): Target | null {
  if (curtainRects(curtainsClosed).some((r) => inRect(r, atCurtains.x, atCurtains.y))) {
    return { kind: 'curtains', label: curtainsClosed ? 'Open the curtains' : 'Draw the curtains' };
  }
  for (const p of PLACES) if (inRect(p.rect, x, y)) return { kind: 'place', id: p.id, label: p.label };
  return null;
}

export const DESK_LABELS: Record<string, string> = {
  lamp: 'Desk lamp: switch the lamps', inkwell: 'Inkwell', teacup: 'Teacup', hourglass: 'Hourglass: turn it over',
  books: 'Your journal', armillary: 'Armillary sphere: set it turning',
};
