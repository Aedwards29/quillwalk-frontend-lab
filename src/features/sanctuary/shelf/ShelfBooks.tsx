/**
 * The real books on the front-on shelf: 3D volumes standing in the runs the plate leaves clear (layout RUNS).
 * Each library book (and each book the reader adds) can be pulled out: it slides off the shelf, then
 * comes forward and turns to show its cover. The rest are the same bindings in the same hands, so a run
 * reads as a shelf of books, not a row of labels.
 */
import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { RUNS, px, type Rect } from './layout';
import { WALL, shelfView } from './view';

export interface ShelfBook {
  id: string; title: string; author: string; cloth: string; foil: string;
  /** A library work or an addition by the reader; otherwise a bound volume that only stands there. */
  kind: 'work' | 'upload' | 'filler';
  /** Centre x and bottom y on the plate (px), width and height (px). */
  x: number; yb: number; w: number; h: number; spine: number;
}
export interface BookInput { id: string; title: string; author: string; cloth: string; foil: string; kind: 'work' | 'upload' }

function rand(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

/** Set out the runs: real books first (the newest addition at the far left), each followed by a few
 *  bound volumes, then bound volumes to the end of every run, stretched to fill it exactly. */
export function layoutShelfBooks(real: BookInput[]): ShelfBook[] {
  const r = rand(23);
  const out: ShelfBook[] = [];
  const queue = [...real];
  let fillerN = 0;
  for (const run of RUNS) {
    const [x0, y0, x1, y1] = run as Rect;
    const row: ShelfBook[] = [];
    let x = x0, sinceReal = 0;
    const gapAfterReal = 2 + Math.floor(r() * 2);
    for (;;) {
      const useReal = queue.length > 0 && (sinceReal >= gapAfterReal || row.length === 0);
      const w = useReal ? 24 + r() * 7 : 17 + r() * 12;
      if (x + w > x1 - 8) break;
      const height = (y1 - y0) - (useReal ? 4 + r() * 6 : 6 + r() * 24);
      if (useReal) {
        const b = queue.shift()!;
        row.push({ ...b, x: x + w / 2, yb: y1, w, h: height, spine: row.length % 8 });
        sinceReal = 0;
      } else {
        row.push({ id: `filler-${fillerN++}`, title: '', author: '', cloth: '', foil: '', kind: 'filler', x: x + w / 2, yb: y1, w, h: height, spine: Math.floor(r() * 8) });
        sinceReal++;
      }
      x += w;
    }
    // Stretch to fill the run exactly.
    const used = x - x0, k = (x1 - x0) / used;
    let cx = x0;
    for (const b of row) { b.w *= k; b.x = cx + b.w / 2; cx += b.w; }
    out.push(...row);
  }
  return out;
}

/* ---------- textures ---------- */
const loader = new THREE.TextureLoader();
const spineTex: THREE.Texture[] = [];
function spineMap(i: number) {
  let t = spineTex[i];
  if (!t) { t = loader.load(`/art/room/spines/spine-${String(i + 1).padStart(2, '0')}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; spineTex[i] = t; }
  return t;
}

function wrap(g: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(' '); const lines: string[] = []; let line = '';
  for (const w of words) { const t = line ? `${line} ${w}` : w; if (g.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
  if (line) lines.push(line);
  return lines;
}

function spineTexture(b: ShelfBook) {
  const c = document.createElement('canvas'); c.width = 96; c.height = 640;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 96, 0);
  grad.addColorStop(0, '#0d0806'); grad.addColorStop(0.2, b.cloth); grad.addColorStop(0.8, b.cloth); grad.addColorStop(1, '#0d0806');
  g.fillStyle = grad; g.fillRect(0, 0, 96, 640);
  g.fillStyle = b.foil;
  for (const y of [28, 40, 586, 598]) g.fillRect(10, y, 76, 4);
  g.save(); g.translate(48, 320); g.rotate(Math.PI / 2);
  g.fillStyle = b.foil; g.textAlign = 'center'; g.textBaseline = 'middle';
  let size = 46; g.font = `700 ${size}px Georgia, serif`;
  while (g.measureText(b.title).width > 470 && size > 22) { size -= 2; g.font = `700 ${size}px Georgia, serif`; }
  g.fillText(b.title, 0, 0); g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

function coverTexture(b: ShelfBook) {
  const c = document.createElement('canvas'); c.width = 320; c.height = 480;
  const g = c.getContext('2d')!;
  g.fillStyle = b.cloth; g.fillRect(0, 0, 320, 480);
  for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.08})`; g.fillRect(Math.random() * 320, Math.random() * 480, 2, 2); }
  g.strokeStyle = b.foil; g.lineWidth = 3; g.strokeRect(18, 18, 284, 444);
  g.lineWidth = 1; g.strokeRect(26, 26, 268, 428);
  g.fillStyle = b.foil; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '700 38px Georgia, serif';
  const lines = wrap(g, b.title, 230).slice(0, 4);
  lines.forEach((l, i) => g.fillText(l, 160, 190 + (i - (lines.length - 1) / 2) * 46));
  g.font = 'italic 22px Georgia, serif'; g.fillText(b.author, 160, 395);
  g.fillRect(120, 318, 80, 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

let pageTex: THREE.Texture | null = null;
function pages() {
  if (pageTex) return pageTex;
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const g = c.getContext('2d')!; g.fillStyle = '#cdb98f'; g.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 64; y += 2) { g.fillStyle = `rgba(110,80,40,${0.08 + Math.random() * 0.1})`; g.fillRect(0, y, 64, 1); }
  pageTex = new THREE.CanvasTexture(c); pageTex.colorSpace = THREE.SRGBColorSpace;
  return pageTex;
}

let glowTex: THREE.Texture | null = null;
export function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const g = c.getContext('2d')!; const gr = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  glowTex = new THREE.CanvasTexture(c);
  return glowTex;
}

/** The dark back of a run, seen where a book is pulled out. */
function backTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#1d120b'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '90,55,28'},${0.05 + Math.random() * 0.1})`; g.lineWidth = 1 + Math.random() * 2; const x = Math.random() * 256; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (Math.random() - 0.5) * 12, 256); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function RunBacks() {
  const map = useMemo(backTexture, []);
  return (
    <>
      {RUNS.map((r, i) => {
        const [x0, y0, x1, y1] = r; const [cx, cy] = px((x0 + x1) / 2, (y0 + y1) / 2);
        return (
          <mesh key={i} position={[cx, cy, 0.012]}>
            <planeGeometry args={[(x1 - x0) / 100 + 0.04, (y1 - y0) / 100 + 0.04]} />
            <meshBasicMaterial map={map} color="#b09070" />
          </mesh>
        );
      })}
    </>
  );
}

const DEPTH = 1.0, FRONT = 0.1;
const tmp = new THREE.Vector3();
const ease = (x: number) => x * x * (3 - 2 * x);

export function Book({ b, pulled, highlighted, still, front, onPick, onHover }: {
  b: ShelfBook; front: boolean; pulled: boolean; highlighted: boolean; still: boolean;
  onPick: (id: string) => void; onHover: (b: ShelfBook | null) => void;
}) {
  const group = useRef<THREE.Group>(null);
  const glow = useRef<THREE.Mesh>(null);
  const k = useRef(0), nudge = useRef(0);
  const { camera } = useThree();
  const w = b.w / 100, h = b.h / 100;
  const [hx, hy] = px(b.x, b.yb);
  const home = useMemo(() => new THREE.Vector3(hx, hy + h / 2, FRONT - DEPTH / 2), [hx, hy, h]);
  const mats = useMemo(() => {
    const dark = new THREE.MeshBasicMaterial({ color: '#2a1a10' });
    if (b.kind === 'filler') {
      const spine = new THREE.MeshBasicMaterial({ map: spineMap(b.spine), color: '#b8a089' });
      const side = new THREE.MeshBasicMaterial({ color: '#4a2f1d' });
      return [side, side, new THREE.MeshBasicMaterial({ map: pages(), color: '#8a7a62' }), dark, spine, dark];
    }
    const spine = new THREE.MeshBasicMaterial({ map: spineTexture(b), toneMapped: false });
    const cover = new THREE.MeshBasicMaterial({ map: coverTexture(b), toneMapped: false });
    const board = new THREE.MeshBasicMaterial({ color: new THREE.Color(b.cloth).multiplyScalar(0.8) });
    return [cover, board, new THREE.MeshBasicMaterial({ map: pages(), color: '#bba98a' }), dark, spine, dark];
  }, [b]);

  useFrame(({ clock }, dt) => {
    const g = group.current; if (!g) return;
    const target = pulled ? 1 : 0;
    k.current += (target - k.current) * (1 - Math.exp(-dt * (still ? 30 : 4.2)));
    if (Math.abs(target - k.current) < 0.001) k.current = target;
    const tn = highlighted && !pulled ? 1 : 0;
    nudge.current += (tn - nudge.current) * (1 - Math.exp(-dt * 6));
    const t = clock.elapsedTime;
    const p1 = ease(Math.min(k.current / 0.4, 1)), p2 = ease(Math.max(0, (k.current - 0.4) / 0.6));
    const slide = p1 * DEPTH * 0.85 + nudge.current * DEPTH * (0.28 + (still ? 0 : 0.04 * Math.sin(t * 3)));
    // Held up to look at: in the room, a little in front of the camera, whatever the shelf's turn and scale.
    const dI = shelfView.dist;
    const world = tmp.set(camera.position.x - dI, camera.position.y, camera.position.z);
    const into = g.parent ? g.parent.worldToLocal(world) : world;
    const s = Math.min((0.62 * dI * shelfView.stageTanH) / (h * WALL.sy), 6);
    g.position.set(home.x + (into.x - home.x) * p2, home.y + (into.y - home.y) * p2, home.z + slide + (into.z - (home.z + slide)) * p2);
    g.rotation.set(0.08 * p2, -Math.PI / 2 * p2 + (still ? 0 : Math.sin(t * 0.8) * 0.07 * p2), 0);
    g.scale.setScalar(1 + (s - 1) * p2);
    if (glow.current) {
      const m = glow.current.material as THREE.MeshBasicMaterial;
      m.opacity = nudge.current * (0.55 + (still ? 0 : 0.2 * Math.sin(t * 3)));
      glow.current.visible = m.opacity > 0.01;
    }
  });

  return (
    <group ref={group} position={home.toArray()}>
      <mesh material={mats}
        onPointerOver={front ? (e) => { e.stopPropagation(); onHover(b); } : undefined} onPointerOut={front ? () => onHover(null) : undefined}
        onClick={front ? (e) => { e.stopPropagation(); onPick(b.id); } : undefined}>
        <boxGeometry args={[w, h, DEPTH]} />
      </mesh>
      {b.kind !== 'filler' && (
        <mesh ref={glow} position={[0, 0, DEPTH / 2 + 0.02]} visible={false} renderOrder={5}>
          <planeGeometry args={[w + 0.5, h + 0.4]} />
          <meshBasicMaterial map={glowTexture()} color="#ffc060" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </mesh>
      )}
    </group>
  );
}
