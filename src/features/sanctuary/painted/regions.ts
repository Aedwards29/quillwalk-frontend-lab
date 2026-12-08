import type { HotspotId } from '../rooms';
import SPINES from './spines.json';

/** Pixel size of the refined master painting that the illustrated nook is built on. */
export const ART = { w: 1672, h: 941 } as const;

export type Rect = readonly [x0: number, y0: number, x1: number, y1: number];

/** Where each place sits in the painting, in its pixels. The gramophone is the radio on the cabinet. */
export const HOTSPOT_RECTS: Record<Exclude<HotspotId, 'settings'>, Rect> = {
  journal: [930, 560, 1070, 660],
  bookshelf: [0, 0, 490, 650],
  desk: [500, 590, 1175, 875],
  mantel: [1280, 300, 1650, 820],
  window: [910, 110, 1210, 600],
  gramophone: [727, 400, 925, 600],
};

/** Smaller things that react to a click before the place they sit in. */
export const TOUCH = {
  deskLamp: [565, 465, 665, 625] as Rect,
  globe: [1030, 495, 1135, 640] as Rect,
  curtainLeft: [912, 110, 995, 600] as Rect,
  curtainRight: [1118, 110, 1205, 600] as Rect,
  hourglass: [930, 562, 965, 632] as Rect,
  quill: [668, 538, 716, 632] as Rect,
  journal: [965, 585, 1062, 648] as Rect,
  tea: [640, 618, 700, 655] as Rect,
};

/** Book spines found on the painted shelves by scripts/find-nook-spines.py. */
export const SPINE_RECTS: readonly Rect[] = SPINES as unknown as Rect[];
export function spineAt(x: number, y: number): Rect | null {
  return SPINE_RECTS.find((r) => x >= r[0] && x < r[2] && y >= r[1] && y <= r[3]) ?? null;
}

export type Touch = { kind: 'lamp' | 'globe' | 'curtain' | 'hourglass' | 'quill' | 'journal' | 'tea' } | { kind: 'place'; id: Exclude<HotspotId, 'settings' | 'journal'> } | null;

const inside = (r: Rect, x: number, y: number) => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3];

/** What a click at painting pixel (x, y) touches. */
export function touchAt(x: number, y: number): Touch {
  if (inside(TOUCH.deskLamp, x, y)) return { kind: 'lamp' };
  if (inside(TOUCH.hourglass, x, y)) return { kind: 'hourglass' };
  if (inside(TOUCH.quill, x, y)) return { kind: 'quill' };
  if (inside(TOUCH.journal, x, y)) return { kind: 'journal' };
  if (inside(TOUCH.tea, x, y)) return { kind: 'tea' };
  if (inside(TOUCH.globe, x, y)) return { kind: 'globe' };
  if (inside(TOUCH.curtainLeft, x, y) || inside(TOUCH.curtainRight, x, y)) return { kind: 'curtain' };
  for (const id of ['gramophone', 'window', 'mantel', 'desk', 'bookshelf'] as const) {
    if (inside(HOTSPOT_RECTS[id], x, y)) return { kind: 'place', id };
  }
  return null;
}

export interface View { cx: number; cy: number; w: number; h: number }

/**
 * The part of the painting on screen, in painting UV (0..1, y down). The painting covers the screen
 * with a little room to spare, look (-1..1) pans across that spare room, and a focused place is
 * zoomed towards, nudged left on wide screens so the side panel doesn't cover it.
 */
export function viewFor(aspect: number, look: { x: number; y: number }, zoom: number, focus: Rect | null, panelShift: number): View {
  const art = ART.w / ART.h;
  const over = 1.1;
  const w = Math.min(1, aspect / art) / (over * zoom);
  const h = Math.min(1, art / aspect) / (over * zoom);
  let cx = 0.5 + look.x * (1 - w) / 2;
  let cy = 0.5 + look.y * (1 - h) / 2;
  if (focus) {
    cx = (focus[0] + focus[2]) / 2 / ART.w + panelShift * w;
    cy = (focus[1] + focus[3]) / 2 / ART.h;
  }
  cx = Math.min(1 - w / 2, Math.max(w / 2, cx));
  cy = Math.min(1 - h / 2, Math.max(h / 2, cy));
  return { cx, cy, w, h };
}
