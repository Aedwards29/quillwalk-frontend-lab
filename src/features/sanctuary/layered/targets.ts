/**
 * What is under the pointer in the layered room, in the plate's own pixels (2560 × 1080), so the
 * clickable places line up with what you see. Small things (desk objects, the gramophone, books) are
 * picked in 3D; these are the large places around them.
 */
import { WINDOW } from './scene';
import { msg } from '../../../i18n';

export type Target =
  | { kind: 'place'; id: 'bookshelf' | 'desk' | 'mantel' | 'window' | 'gramophone'; label: string }
  | { kind: 'curtains'; label: string }
  | { kind: 'desk-object'; label: string }
  | { kind: 'book'; label: string }
  | { kind: 'nook'; work: string; label: string };

type Rect = [number, number, number, number];
const inRect = (r: Rect, x: number, y: number) => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3];

/** In plate pixels at the curtains' own depth (they hang in front of the window, so they move against the
 *  plate as you look around; the caller measures the pointer at that depth). Each curtain's outer edge is
 *  12 px outside the glass (RoomProps CURTAIN_MARGIN); open, each gathers to under a third of its half. */
const EDGE: [number, number] = [WINDOW.x0 - 12, WINDOW.x1 + 12];
export function curtainRects(closed: boolean): Rect[] {
  const top = WINDOW.y0 - 40, bottom = 735;
  if (closed) return [[EDGE[0] - 8, top, EDGE[1] + 8, bottom]];
  const g = ((EDGE[1] - EDGE[0]) / 2) * 0.32;
  return [[EDGE[0] - 10, top, EDGE[0] + g, bottom], [EDGE[1] - g, top, EDGE[1] + 10, bottom]];
}

const PLACES: { id: 'bookshelf' | 'desk' | 'mantel' | 'window'; label: string; rect: Rect }[] = [
  { id: 'window', label: msg('The window'), rect: [WINDOW.x0 - 10, WINDOW.y0 - 30, WINDOW.x1 + 10, WINDOW.y1 + 40] },
  { id: 'mantel', label: msg('The mantelpiece'), rect: [1785, 470, 2235, 960] },
  { id: 'desk', label: msg('Your desk'), rect: [880, 690, 1690, 1080] },
  { id: 'bookshelf', label: msg('The bookshelf'), rect: [0, 0, 880, 900] },
];

export function placeAt(x: number, y: number, curtainsClosed: boolean, atCurtains: { x: number; y: number } = { x, y }): Target | null {
  if (curtainRects(curtainsClosed).some((r) => inRect(r, atCurtains.x, atCurtains.y))) {
    return { kind: 'curtains', label: curtainsClosed ? msg('Open the curtains') : msg('Draw the curtains') };
  }
  for (const p of PLACES) if (inRect(p.rect, x, y)) return { kind: 'place', id: p.id, label: p.label };
  return null;
}

export const DESK_LABELS: Record<string, string> = {
  lamp: msg('Desk lamp: switch the lamps'), inkwell: msg('Inkwell'), teacup: msg('Teacup'), hourglass: msg('Hourglass: turn it over'),
  books: msg('Your journal'), armillary: msg('Armillary sphere: set it turning'),
};
