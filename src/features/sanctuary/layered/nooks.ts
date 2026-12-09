/**
 * Book nooks: small carved arched niches standing between the books, each a doorway into the world of
 * one volume (after the owner's illustration of the nook, which has them on the bookcase's shelves).
 * Where each stands, and the room it takes on its shelf, so the books (books.ts) leave it a gap.
 *
 * Art: public/art/room/nooks/ (scripts/make-book-nooks.py). FRAMES mirrors its nooks.json.
 */
import * as THREE from 'three';
import { COMPARTMENTS } from './scene';

export type FrameStyle = 'arch' | 'lattice';
/** Each frame's shape: width over height, and its arched opening as fractions of the frame (v from the
 *  top; `spring` is where the arch springs from its straight sides). */
export const FRAMES: Record<FrameStyle, { aspect: number; opening: { u0: number; u1: number; v0: number; v1: number; spring: number } }> = {
  arch: { aspect: 0.6029, opening: { u0: 0.1574, u1: 0.8426, v0: 0.125, v1: 1.0, spring: 0.2553 } },
  lattice: { aspect: 0.6023, opening: { u0: 0.1896, u1: 0.8093, v0: 0.1067, v1: 0.9646, spring: 0.2665 } },
};

/** What moves inside a world, in the picture's own fractions (y from the top). */
export interface WorldMotion {
  /** Falling water: x0, y0, x1, y1. */
  flow?: [number, number, number, number];
  /** Rippling water or wet stone catching the light. */
  ripple?: [number, number, number, number];
  /** Drifting mist. */
  mist?: [number, number, number, number];
  /** Lamps and lanterns that flicker: x, y, radius. */
  lamps?: [number, number, number][];
  /** Specks in the air: fireflies blink, dust drifts. */
  motes?: 'fireflies' | 'dust';
  /** The colour of the light the world gives off into the shelf. */
  light: string;
}

export interface NookSpec {
  world: string;
  work: string;
  frame: FrameStyle;
  /** Compartment index (scene.ts) and where along it the nook stands, 0 near the room .. 1 far. */
  shelf: number;
  along: number;
  motion: WorldMotion;
}

/** As in the illustration: three down the first bay, a pair side by side in the next, and two more in
 *  that bay by the ladder. Each stands towards the far end of its shelf, because from the chair the near
 *  ends of the bays are past the edge of the view. (The last bay, behind the ladder, is mostly hidden by
 *  the room plate's own shelf edges, so none stands there.) */
export const NOOKS: NookSpec[] = [
  { world: 'grotto', work: 'wonderland', frame: 'arch', shelf: 5, along: 0.8,
    motion: { flow: [0.6, 0.1, 0.76, 0.54], ripple: [0.1, 0.56, 1, 0.86], mist: [0.4, 0.4, 0.95, 0.62], lamps: [[0.2, 0.1, 0.12]], motes: 'dust', light: '#ffc070' } },
  { world: 'library', work: 'time-machine', frame: 'arch', shelf: 6, along: 0.5,
    motion: { ripple: [0.1, 0.62, 0.9, 1], lamps: [[0.18, 0.28, 0.09], [0.82, 0.28, 0.09], [0.5, 0.45, 0.08]], motes: 'dust', light: '#ffb45a' } },
  { world: 'falls', work: 'treasure-island', frame: 'lattice', shelf: 7, along: 0.72,
    motion: { flow: [0.5, 0.2, 0.68, 0.64], ripple: [0.25, 0.62, 0.85, 0.82], mist: [0.3, 0.45, 0.9, 0.7], motes: 'fireflies', light: '#9fe0d0' } },
  { world: 'alley', work: 'dracula', frame: 'arch', shelf: 10, along: 0.16,
    motion: { ripple: [0.1, 0.6, 0.9, 1], mist: [0.2, 0.3, 0.9, 0.6], lamps: [[0.18, 0.06, 0.1], [0.35, 0.25, 0.06], [0.52, 0.36, 0.05]], light: '#ffb060' } },
  { world: 'canal', work: 'sherlock', frame: 'arch', shelf: 10, along: 0.3,
    motion: { ripple: [0.45, 0.45, 1, 1], mist: [0.3, 0.2, 1, 0.45], lamps: [[0.68, 0.1, 0.07], [0.62, 0.3, 0.05], [0.88, 0.28, 0.05]], light: '#ffc27a' } },
  { world: 'garden', work: 'pride-prejudice', frame: 'arch', shelf: 11, along: 0.64,
    motion: { lamps: [[0.12, 0.33, 0.1], [0.62, 0.52, 0.07]], motes: 'fireflies', light: '#ffd08a' } },
  { world: 'cloister', work: 'frankenstein', frame: 'lattice', shelf: 12, along: 0.7,
    motion: { mist: [0, 0.72, 1, 1], lamps: [[0.68, 0.1, 0.1]], motes: 'dust', light: '#a8c4ff' } },
];

/** Turned a little to the room, as an ornament set on a shelf is, so its doorway can be seen. */
export const CANT = 0.52;
/** How deep the world stands behind the doorway, and how far past the frame it reaches (it is seen
 *  at a slant, so through the doorway the eye goes further than the frame is wide). */
export const DEPTH = 0.042;
export const REACH = 0.045;

export interface NookLayout extends NookSpec {
  /** Frame size. */
  w: number; h: number;
  /** Where the centre of its frame's face stands, and its turn about the vertical. */
  pos: THREE.Vector3; rotY: number;
  /** The span of shelf it takes, along the wall (z), for the books. */
  zNear: number; zFar: number;
}

export function layoutNooks(): NookLayout[] {
  return NOOKS.map((n) => {
    const c = COMPARTMENTS[n.shelf]!;
    const room = c.y1 - c.y0;
    const h = room * 0.94, w = h * FRAMES[n.frame].aspect;
    const rotY = Math.PI / 2 - CANT;
    const near = Math.max(c.z0, c.z1), far = Math.min(c.z0, c.z1);
    const zc = near - n.along * (near - far);
    // Stand it so its forward edge is just inside the line of the spines.
    const m = new THREE.Matrix4().makeRotationY(rotY);
    // The frame's face, and the world standing behind it (reaching past the frame's far side).
    const pts = [[-w / 2, 0.004], [w / 2, 0.004], [-w / 2, -DEPTH - 0.004], [w / 2 + REACH, -DEPTH - 0.004]]
      .map(([x, z]) => new THREE.Vector3(x, 0, z).applyMatrix4(m));
    const xs = pts.map((p) => p.x), zs = pts.map((p) => p.z);
    const pos = new THREE.Vector3(-0.999 - Math.max(...xs), c.y0 + h / 2, zc);
    return { ...n, w, h, pos, rotY, zNear: zc + Math.max(...zs) + 0.006, zFar: zc + Math.min(...zs) - 0.006 };
  });
}
