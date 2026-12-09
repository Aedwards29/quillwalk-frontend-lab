/**
 * Real 3D books for the bookcase. Each compartment (scene.ts) is filled along the wall with books of
 * varied thickness and height, spines facing the room (+X), using the generated leather spine
 * textures; the boards are the spine's leather, darker, and the tops are page-coloured.
 *
 * Shelves are set out as a library's are: runs of a set in one binding and one height, a volume
 * leaning into the gap at the end of a run, now and then a few laid flat in a pile. The spines are
 * shaded where the shelf above shadows them, and the page edges sit in the shelf's dusk rather than
 * showing as pale strips.
 */
import * as THREE from 'three';

export interface BookSpec {
  /** Centre: x across the room (spine side +X), y up, z along the wall. */
  x: number; y: number; z: number;
  /** Thickness along the wall, height, depth into the shelf. */
  t: number; h: number; d: number;
  lean: number; shelf: number; materials: THREE.Material[];
  /** Turn along the wall (about X): a book leaning on its neighbour, or one lying flat (±π/2). */
  tilt: number;
  /** Its extent along the wall and up, as it stands (for picking): a book lying flat swaps them. */
  span: number; rise: number;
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
/** A few shades of each spine, so a shelf of the same binding still reads as separate books. Each is
 *  shaded as it stands on a shelf: darker towards its head, in the shadow of the shelf above. */
function tinted(base: THREE.MeshStandardMaterial, step: number) {
  const key = `${base.uuid}:${step}`;
  let m = tints.get(key);
  if (!m) {
    const c = base.clone(); c.color.setScalar([0.72, 0.82, 0.9, 1][step]!);
    c.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        diffuseColor.rgb *= mix(1.0, 0.62, smoothstep(0.7, 1.0, vMapUv.y)) * mix(0.8, 1.0, smoothstep(0.0, 0.05, vMapUv.y));`);
    };
    m = c; tints.set(key, m);
  }
  return m;
}

/** A stretch of shelf the books leave free (a book nook stands there): z from zFar to zNear. */
export interface ShelfGap { shelf: number; zNear: number; zFar: number }

export function makeBooks(compartments: readonly { z0: number; z1: number; y0: number; y1: number }[], gaps: readonly ShelfGap[] = []): BookSpec[] {
  const r = rand(11);
  const pal = materials();
  // Page edges seen on a shelf are in shadow: the heads dim, the feet (barely seen) darker still.
  const heads = new THREE.MeshStandardMaterial({ map: pagesTexture(), roughness: 0.9, color: '#8a7a62' });
  const feet = new THREE.MeshStandardMaterial({ color: '#2a1d14', roughness: 0.9 });
  const out: BookSpec[] = [];
  compartments.forEach((c, shelf) => {
    const room = c.y1 - c.y0;
    const near = Math.max(c.z0, c.z1), far = Math.min(c.z0, c.z1);
    let z = near - 0.03;
    const end = far + 0.02;
    const mine = gaps.filter((g) => g.shelf === shelf);
    // The gap a book standing from z down to z - t would run into, if any.
    const into = (top: number, bottom: number) => mine.find((g) => bottom < g.zNear && top > g.zFar);
    while (z - 0.03 > end) {
      // At a nook: step past it.
      const at = into(z, z - 0.03);
      if (at) { z = at.zFar - 0.002; continue; }
      const m = pal[Math.floor(r() * pal.length)]!;
      const room0 = mine.filter((g) => g.zNear < z).reduce((a, g) => Math.max(a, g.zNear), end);
      const left = z - room0;
      // Now and then a few volumes lie flat in a pile.
      if (r() < 0.12 && left > 0.16) {
        const len = room * (0.62 + r() * 0.12), n = 2 + Math.floor(r() * 2);
        let y = c.y0;
        for (let k = 0; k < n; k++) {
          const mm = pal[Math.floor(r() * pal.length)]!;
          const th = 0.018 + r() * 0.012, d = 0.08 + r() * 0.015, L = len * (1 - k * 0.06);
          const spine = tinted(mm.spine as THREE.MeshStandardMaterial, Math.floor(r() * 4));
          out.push({ x: -1 - d / 2 - 0.004, y: y + th / 2, z: z - len / 2 - (len - L) * (r() - 0.5), t: th, h: L, d, lean: 0, tilt: Math.PI / 2, span: L, rise: th, shelf,
            materials: [spine, feet, heads, heads, mm.board, mm.board] });
          y += th;
        }
        z -= len + 0.01;
        continue;
      }
      // A run of one set: one binding, one height, thicknesses close to each other.
      const n = 3 + Math.floor(r() * 7);
      const h0 = room * (0.8 + r() * 0.12), t0 = 0.024 + r() * 0.018, d = 0.082 + r() * 0.016;
      let k = 0;
      for (; k < n && z - 0.02 > room0; k++) {
        const t = Math.min(z - room0, t0 * (0.9 + r() * 0.2));
        const h = Math.min(room * 0.95, h0 * (0.99 + r() * 0.02));
        const spine = tinted(m.spine as THREE.MeshStandardMaterial, Math.floor(r() * 4));
        out.push({ x: -1 - d / 2 - 0.004, y: c.y0 + h / 2, z: z - t / 2, t, h, d, lean: 0, tilt: 0, span: t, rise: h, shelf,
          materials: [spine, feet, heads, feet, m.board, m.board] });
        z -= t + 0.0012;
      }
      // Sometimes the run ends in a gap, and its last volume leans into it.
      if (r() < 0.22 && z - room0 > 0.07 && k > 0) {
        const b = out[out.length - 1]!;
        const a = 0.14 + r() * 0.1;
        b.tilt = -a;
        b.y = c.y0 + (b.h / 2) * Math.cos(a) + (b.t / 2) * Math.sin(a);
        b.z -= (b.h / 2) * Math.sin(a) - 0.002;
        z = Math.max(room0 + 0.002, z - (b.h * Math.sin(a) + 0.03 + r() * 0.04));
      } else {
        z -= 0.002;
      }
    }
  });
  return out;
}
