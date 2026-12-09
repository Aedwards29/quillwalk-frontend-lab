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

/** A leather cover: grain, darker worn edges and a gilt rule inset from the edge (the end book of each
 *  run shows its cover to the room, so it must read as a book, not a coloured block). */
function coverTexture(color: string) {
  const W = 128, H = 192;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  g.fillStyle = color; g.fillRect(0, 0, W, H);
  const r = rand(color.length * 97 + color.charCodeAt(1));
  for (let i = 0; i < 2200; i++) {
    const a = r() * 0.10; g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,230,190,${a * 0.6})`;
    g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2);
  }
  const edge = g.createLinearGradient(0, 0, W, 0);
  edge.addColorStop(0, 'rgba(0,0,0,0.35)'); edge.addColorStop(0.12, 'rgba(0,0,0,0)'); edge.addColorStop(0.88, 'rgba(0,0,0,0)'); edge.addColorStop(1, 'rgba(0,0,0,0.35)');
  g.fillStyle = edge; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(214,170,90,0.85)'; g.lineWidth = 2; g.strokeRect(12, 12, W - 24, H - 24);
  g.strokeStyle = 'rgba(214,170,90,0.45)'; g.lineWidth = 1; g.strokeRect(17, 17, W - 34, H - 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

/** Page edges: fine lines of paper, a little uneven, darker towards the boards. */
function pagesTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#dccaa2'; g.fillRect(0, 0, 64, 256);
  const r = rand(5);
  for (let y = 0; y < 256; y += 2) { g.fillStyle = `rgba(120,90,50,${0.05 + r() * 0.12})`; g.fillRect(0, y, 64, 1); }
  const e = g.createLinearGradient(0, 0, 64, 0);
  e.addColorStop(0, 'rgba(60,40,20,0.5)'); e.addColorStop(0.15, 'rgba(0,0,0,0)'); e.addColorStop(0.85, 'rgba(0,0,0,0)'); e.addColorStop(1, 'rgba(60,40,20,0.5)');
  g.fillStyle = e; g.fillRect(0, 0, 64, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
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
      board: new THREE.MeshStandardMaterial({ map: coverTexture(BOARD[i % BOARD.length]!), roughness: 0.6, emissive: BOARD[i % BOARD.length], emissiveIntensity: 0.08 }),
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
  const pages = new THREE.MeshStandardMaterial({ map: pagesTexture(), roughness: 0.9 });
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
      // Real book depths (about 15–19 cm), not shelf-deep blocks.
      const d = 0.082 + r() * 0.02;
      const m = pal[Math.floor(r() * pal.length)]!;
      const spine = tinted(m.spine as THREE.MeshStandardMaterial, Math.floor(r() * 4));
      // Box faces: +X (spine), -X, +Y (pages), -Y, +Z, -Z.
      out.push({ x: -1 - d / 2 - 0.004, y: c.y0 + h / 2, z: z - t / 2, t, h, d, lean: 0, shelf, materials: [spine, pages, pages, pages, m.board, m.board] });
      z -= t + 0.0015;
    }
  });
  return out;
}
