/**
 * Real 3D books for the bookcase. Each compartment (scene.ts) is filled along the wall with books of
 * varied thickness and height, spines facing the room (+X), using the generated leather spine
 * textures; the boards are the spine's leather, darker, and the tops are page-coloured.
 */
import * as THREE from 'three';

export interface BookSpec {
  /** Centre: x across the room (spine side +X), y up, z along the wall. */
  x: number; y: number; z: number;
  /** Thickness along the wall, height, depth into the shelf. */
  t: number; h: number; d: number;
  lean: number; shelf: number; materials: THREE.Material[];
}

const SPINES = Array.from({ length: 8 }, (_, i) => `/art/room/spines/spine-${String(i + 1).padStart(2, '0')}.webp`);
// Cover leather as it reads under lamplight (the end book of each run shows its whole cover to the room).
const BOARD = ['#7c3427', '#3b5e48', '#38466a', '#6e4c2c', '#8c3b2a', '#4e5e3c', '#62401f', '#8a6434'];

function rand(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

let palette: { spine: THREE.Material; board: THREE.Material }[] | null = null;
function materials() {
  if (palette) return palette;
  const loader = new THREE.TextureLoader();
  palette = SPINES.map((url, i) => {
    const map = loader.load(url);
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    return {
      spine: new THREE.MeshStandardMaterial({ map, roughness: 0.6, metalness: 0.05 }),
      board: new THREE.MeshStandardMaterial({ color: BOARD[i % BOARD.length], roughness: 0.62, emissive: BOARD[i % BOARD.length], emissiveIntensity: 0.12 }),
    };
  });
  return palette;
}

const tints = new Map<string, THREE.Material>();
/** A few shades of each spine, so a shelf of the same binding still reads as separate books. */
function tinted(base: THREE.MeshStandardMaterial, step: number) {
  const key = `${base.uuid}:${step}`;
  let m = tints.get(key);
  if (!m) { const c = base.clone(); c.color.setScalar([0.72, 0.82, 0.9, 1][step]!); m = c; tints.set(key, m); }
  return m;
}

export function makeBooks(compartments: readonly { z0: number; z1: number; y0: number; y1: number }[]): BookSpec[] {
  const r = rand(11);
  const pal = materials();
  const pages = new THREE.MeshStandardMaterial({ color: '#d8c59c', roughness: 0.9 });
  const out: BookSpec[] = [];
  compartments.forEach((c, shelf) => {
    const room = c.y1 - c.y0;
    const near = Math.max(c.z0, c.z1), far = Math.min(c.z0, c.z1);
    let z = near - 0.03;
    // Most shelves are full; a few end in a gap.
    const end = far + 0.02 + (r() < 0.3 ? 0.04 + r() * 0.08 : 0);
    while (z - 0.02 > end) {
      const t = Math.min(z - end, 0.022 + r() * 0.028);
      const h = room * (0.74 + r() * 0.23);
      const d = 0.15 + r() * 0.03;
      const m = pal[Math.floor(r() * pal.length)]!;
      const spine = tinted(m.spine as THREE.MeshStandardMaterial, Math.floor(r() * 4));
      // Box faces: +X (spine), -X, +Y (pages), -Y, +Z, -Z.
      out.push({ x: -1 - d / 2 + 0.006, y: c.y0 + h / 2, z: z - t / 2, t, h, d, lean: 0, shelf, materials: [spine, m.board, pages, pages, m.board, m.board] });
      z -= t + 0.0015;
    }
  });
  return out;
}
