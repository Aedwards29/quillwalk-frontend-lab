/**
 * The bookshelf seen in the room. The room canvas and the shelf canvas (a transparent layer over it) are one
 * camera: ShelfView works out where the view should be, in the shelf's own units (100 px of the plate = 1),
 * and writes it here; the room's rig reads it and moves its camera to the same pose across the room to the
 * left bookcase, so the shelf lands exactly in the opening. The mapping is a plain translation and a
 * quarter turn, never a stretch: the plate's width is the opening's 3.0 m, so one unit is SCALE metres.
 *
 * Measured from the room plate (scene.ts camera): the bookcase wall is x = -1, its shelved part runs from
 * z = -1.31 to -4.31 and from y = -0.34 up to 0.87 (centre 0.265, z centre -2.81). The relief's deepest point
 * (RECESS units) must stay in front of the wall, so the shelf's front stands RECESS * SCALE + 0.01 m clear of it.
 */
export const SCALE = 3.0 / (6048 / (2400 / 8.57)); // 3.0 m opening over the plate's 21.6 units
export const RECESS = 1.5;
export const ORIGIN = { x: -1 + RECESS * SCALE + 0.01, y: 0.265, z: -2.81 } as const;

/** Shelf-local (lx right, ly up, lz towards the viewer) to room scene coordinates. */
export const toWorld = (lx: number, ly: number, lz: number): [number, number, number] =>
  [ORIGIN.x + lz * SCALE, ORIGIN.y + ly * SCALE, ORIGIN.z - lx * SCALE];

export const SHELF_FOV = 55;
export const TAN = Math.tan((SHELF_FOV / 2) * Math.PI / 180);

export const shelfRig = {
  /** The shelf layer is up (mounted and not yet gone): the room ignores the pointer. */
  on: false,
  /** 0 = in the chair, 1 = facing the shelf. */
  appear: 0,
  /** Camera and what it looks at, shelf-local. */
  px: 0, py: 0, pz: 24, tx: 0, ty: 0,
  /** Content shift in NDC so the shelf stands in the space the menu leaves. */
  sx: 0, sy: 0,
};

/** Symmetric frustum at distance n for a screen of aspect A, with the content shifted by (sx, sy) in NDC. */
export function shelfFrustum(A: number, n: number) {
  const ht = TAN * n, hw = ht * A;
  const { sx, sy } = shelfRig;
  return { l: -hw - sx * hw, r: hw - sx * hw, t: ht - sy * ht, b: -ht - sy * ht };
}

/** The old full-screen layer (the shelf over a dark ground) stays behind ?shelf=flat. */
export const inRoomShelf = () => typeof location === 'undefined' || !/[?&]shelf=flat/.test(location.search);

/** The left wall unwrapped square on by scripts/make-wall-left.py (keep its extent in step): the plane x = -1. */
export const WALL = { z0: -4.4, z1: -0.6, y0: -0.62, y1: 1.6 } as const;
