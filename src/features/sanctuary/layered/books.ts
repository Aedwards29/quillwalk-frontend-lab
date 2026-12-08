/**
 * Real 3D books for the shelf runs: leather boxes with painted spines (raised bands, gilt rules,
 * a title label), page-coloured tops and darker boards. Spines are drawn on canvases until the
 * generated spine textures arrive.
 */
import * as THREE from 'three';
import { ART } from '../painted/regions';
import type { Run } from './shelves';

export interface BookSpec { x: number; y: number; z: number; w: number; h: number; d: number; lean: number; tilt: number; materials: THREE.Material[] }

const LEATHER = ['#5a1a14', '#6b2318', '#2a3a26', '#1f3328', '#1d2638', '#3b2a1a', '#4a2f1c', '#24150f', '#5c4024', '#702a1c'];

function rand(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function spineTexture(colour: string, r: () => number) {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 256;
  const g = c.getContext('2d')!;
  // Leather with a soft rounded-spine shade.
  const grad = g.createLinearGradient(0, 0, 64, 0);
  const base = new THREE.Color(colour);
  const dark = base.clone().multiplyScalar(0.55).getStyle();
  const light = base.clone().lerp(new THREE.Color('#ffd7a0'), 0.18).getStyle();
  grad.addColorStop(0, dark); grad.addColorStop(0.35, light); grad.addColorStop(0.65, base.getStyle()); grad.addColorStop(1, dark);
  g.fillStyle = grad; g.fillRect(0, 0, 64, 256);
  // Grain.
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.08})`; g.fillRect(r() * 64, r() * 256, 1, 1 + r() * 2); }
  // Raised bands and gilt rules.
  const gold = '#c9a24a';
  const bands = 3 + Math.floor(r() * 3);
  for (let i = 0; i < bands; i++) {
    const y = 26 + i * (200 / bands) + r() * 4;
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, y + 3, 64, 3);
    g.fillStyle = 'rgba(255,220,160,0.25)'; g.fillRect(0, y, 64, 3);
    g.fillStyle = gold; g.fillRect(4, y - 3, 56, 1); g.fillRect(4, y + 7, 56, 1);
  }
  // Title label.
  if (r() > 0.35) {
    const y = 50 + r() * 30;
    g.fillStyle = r() > 0.5 ? '#1a0f0a' : '#3d1410'; g.fillRect(8, y, 48, 30);
    g.strokeStyle = gold; g.lineWidth = 1; g.strokeRect(10, y + 2, 44, 26);
    g.fillStyle = gold; for (let k = 0; k < 3; k++) g.fillRect(16, y + 8 + k * 6, 20 + r() * 12, 2);
  }
  // A small gilt ornament low on the spine.
  g.fillStyle = gold; g.beginPath(); g.arc(32, 214, 4 + r() * 2, 0, Math.PI * 2); g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export function makeBooks(runs: readonly Run[], toWorld: (x: number, y: number) => THREE.Vector2): BookSpec[] {
  const r = rand(7);
  const palette = LEATHER.map((c) => {
    const spine = new THREE.MeshStandardMaterial({ map: spineTexture(c, r), roughness: 0.55, metalness: 0.05 });
    const board = new THREE.MeshStandardMaterial({ color: new THREE.Color(c).multiplyScalar(0.7), roughness: 0.7 });
    return { spine, board };
  });
  const pages = new THREE.MeshStandardMaterial({ color: '#d9c7a0', roughness: 0.9 });
  const px = 16 / ART.w; // world units per art pixel
  const out: BookSpec[] = [];
  for (const [x0, y0, x1, y1] of runs) {
    let x = x0 + 0.5;
    while (x < x1 - 3) {
      const w = Math.min(x1 - x, 6 + r() * 9);
      const hpx = (y1 - y0) * (0.8 + r() * 0.2);
      const c = toWorld(x + w / 2, y1 - hpx / 2);
      const m = palette[Math.floor(r() * palette.length)]!;
      const d = 0.2 + r() * 0.06;
      // Box faces: +x, -x, +y (top: pages), -y, +z (spine), -z.
      out.push({
        x: c.x, y: c.y, z: -d / 2 + 0.012, w: w * px * 0.96, h: hpx * px, d,
        lean: 0, tilt: r() > 0.5 ? 1 : -1, materials: [m.board, m.board, pages, pages, m.spine, m.board],
      });
      x += w;
    }
  }
  return out;
}
