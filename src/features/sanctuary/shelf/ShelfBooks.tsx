import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { WorkSummary } from '../../../adapters/contracts';
import { adapters } from '../../../adapters';
import { useShelf } from '../../../state/shelf';
import type { CameraPose } from '../rooms';
import { BOOK, ease, inspectTransform, projectBox, slotPosition } from './layout';

const PARCHMENT = '#efe4cf';
const EXTRACT_S = 1.1;
const COVER_S = 0.7;
const SLIDE = 0.24;
const IDENTITY = new THREE.Quaternion();
// The front cover is local −z; turning half a turn about y puts it towards the camera with the spine on the left.
const FLIP = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);

/** The genre books on the eye-level shelf. Every one can be pulled out, inspected and opened. */
export function ShelfBooks({ pose, reduced }: { pose: CameraPose; reduced: boolean }) {
  const works = useShelf((s) => s.works);
  useEffect(() => {
    const shelf = useShelf.getState();
    shelf.setLive(true);
    if (!shelf.works.length) void adapters.catalogue.works().then((w) => useShelf.getState().setWorks(w.slice(0, 8)));
    return () => { useShelf.getState().setLive(false); useShelf.getState().reset(); };
  }, []);
  return <>{works.map((w, i) => <GenreBook key={w.id} work={w} slot={i} pose={pose} reduced={reduced} />)}</>;
}

function paint(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  if (g) draw(g);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

function wrap(g: CanvasRenderingContext2D, text: string, max: number): string[] {
  const out: string[] = []; let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (g.measureText(next).width > max && line) { out.push(line); line = word; } else line = next;
  }
  if (line) out.push(line);
  return out;
}

/** Cover and spine painted from the work's cloth and foil, titles as text. No external art. */
function useBookTextures(work: WorkSummary) {
  const tex = useMemo(() => {
    const { cloth, foil, ink } = work.cover;
    const cover = paint(320, 480, (g) => {
      g.fillStyle = cloth; g.fillRect(0, 0, 320, 480);
      g.strokeStyle = foil; g.lineWidth = 6; g.strokeRect(18, 18, 284, 444);
      g.lineWidth = 2; g.strokeRect(30, 30, 260, 420);
      g.fillStyle = foil; g.textAlign = 'center';
      g.font = '600 34px Georgia, "Times New Roman", serif';
      const lines = wrap(g, work.title, 230);
      lines.forEach((l, i) => g.fillText(l, 160, 170 + i * 42 - (lines.length - 1) * 21));
      g.fillRect(120, 250 + lines.length * 8, 80, 2);
      g.fillStyle = ink; g.globalAlpha = 0.85; g.font = 'italic 22px Georgia, serif';
      g.fillText(work.author, 160, 300 + lines.length * 8);
    });
    const spine = paint(96, 480, (g) => {
      g.fillStyle = cloth; g.fillRect(0, 0, 96, 480);
      g.fillStyle = foil; [28, 40, 440, 452].forEach((y) => g.fillRect(8, y, 80, 4));
      g.save(); g.translate(48, 240); g.rotate(Math.PI / 2);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 26px Georgia, serif';
      const t = work.title.length > 26 ? `${work.title.slice(0, 25)}…` : work.title;
      g.fillText(t, 0, 0); g.restore();
    });
    return { cover, spine };
  }, [work]);
  useEffect(() => () => { tex.cover.dispose(); tex.spine.dispose(); }, [tex]);
  return tex;
}

function GenreBook({ work, slot, pose, reduced }: { work: WorkSummary; slot: number; pose: CameraPose; reduced: boolean }) {
  const group = useRef<THREE.Group>(null);
  const hinge = useRef<THREE.Group>(null);
  const tl = useRef({ u: 0, c: 0 });
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);
  const mine = useShelf((s) => s.pulled?.kind === 'work' && s.pulled.work.id === work.id);
  const phase = useShelf((s) => s.phase);
  const { cover, spine } = useBookTextures(work);
  const rest = useMemo(() => slotPosition(slot), [slot]);
  const end = useMemo(() => inspectTransform(pose, size.width / size.height), [pose, size.width, size.height]);
  const mats = useMemo(() => {
    const clothMat = new THREE.MeshStandardMaterial({ color: work.cover.cloth, roughness: 0.75 });
    return {
      cloth: clothMat,
      paper: new THREE.MeshStandardMaterial({ color: PARCHMENT, roughness: 0.9 }),
      cover: new THREE.MeshStandardMaterial({ map: cover, roughness: 0.6, metalness: 0.08 }),
      spine: new THREE.MeshStandardMaterial({ map: spine, roughness: 0.65, metalness: 0.08 }),
    };
  }, [work, cover, spine]);
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);

  // Kick the render loop when this book's phase changes (the canvas renders on demand).
  useEffect(() => { invalidate(); }, [mine, phase, invalidate]);

  const tmp = useMemo(() => ({ p1: new THREE.Vector3(), ctrl: new THREE.Vector3(), q: new THREE.Quaternion(), endQ: new THREE.Quaternion(), box: new THREE.Box3() }), []);

  useFrame((_, dt) => {
    const g = group.current; const h = hinge.current; if (!g || !h) return;
    const t = tl.current;
    const wantU = mine && phase !== 'in' ? 1 : 0;
    const wantC = mine && (phase === 'open' || phase === 'morph') ? 1 : 0;
    const pending = mine && ((phase === 'out' && t.u === 1) || (phase === 'in' && t.u === 0) || (phase === 'open' && t.c === 1));
    if (t.u === wantU && t.c === wantC && !pending) return;

    const step = (v: number, goal: number, secs: number) => (reduced ? goal : goal > v ? Math.min(goal, v + dt / secs) : Math.max(goal, v - dt / secs));
    t.u = step(t.u, wantU, EXTRACT_S);
    t.c = step(t.c, wantC, COVER_S);

    // One timeline: slide straight out of the slot, then arc to the inspection pose, ending exactly there.
    tmp.endQ.copy(end.quaternion).multiply(FLIP);
    tmp.p1.copy(rest).add(new THREE.Vector3(SLIDE, 0, 0));
    if (t.u <= 0.3) {
      g.position.lerpVectors(rest, tmp.p1, ease(t.u / 0.3));
      g.quaternion.copy(IDENTITY);
    } else {
      const s = ease((t.u - 0.3) / 0.7);
      tmp.ctrl.copy(tmp.p1).lerp(end.position, 0.5).add(new THREE.Vector3(0.05, 0.12, 0));
      const a = 1 - s;
      g.position.set(
        a * a * tmp.p1.x + 2 * a * s * tmp.ctrl.x + s * s * end.position.x,
        a * a * tmp.p1.y + 2 * a * s * tmp.ctrl.y + s * s * end.position.y,
        a * a * tmp.p1.z + 2 * a * s * tmp.ctrl.z + s * s * end.position.z,
      );
      g.quaternion.slerpQuaternions(IDENTITY, tmp.endQ, s);
    }
    if (t.u === 1) { g.position.copy(end.position); g.quaternion.copy(tmp.endQ); }
    if (t.u === 0) { g.position.copy(rest); g.quaternion.copy(IDENTITY); }
    h.rotation.y = -ease(t.c) * 2.25;

    const shelf = useShelf.getState();
    if (mine && shelf.phase === 'out' && t.u === 1) shelf.settle('inspect');
    else if (mine && shelf.phase === 'in' && t.u === 0) shelf.settle('idle');
    else if (mine && shelf.phase === 'open' && t.c === 1) {
      g.updateMatrixWorld(true);
      shelf.morph(projectBox(tmp.box.setFromObject(g), camera, size));
    }
    invalidate();
  });

  const click = (e: ThreeEvent<MouseEvent>) => {
    const s = useShelf.getState();
    if (s.phase === 'idle') s.pull({ kind: 'work', work, slot });
    else if (mine && s.phase === 'inspect') { e.stopPropagation(); s.open(); }
  };

  const { depth: d, height: hgt, thick: th } = BOOK;
  const board = 0.004;
  return (
    <group ref={group} position={rest} onClick={click} name={`book-${work.id}`}>
      {/* text block */}
      <mesh material={mats.paper}><boxGeometry args={[d - 0.006, hgt - 0.01, th - board * 2]} /></mesh>
      {/* spine (+x) and back board (+z) */}
      <mesh position={[d / 2 - board / 2, 0, 0]} material={[mats.spine, mats.cloth, mats.cloth, mats.cloth, mats.cloth, mats.cloth]}>
        <boxGeometry args={[board, hgt, th]} />
      </mesh>
      <mesh position={[0, 0, th / 2 - board / 2]} material={mats.cloth}><boxGeometry args={[d, hgt, board]} /></mesh>
      {/* front board (−z) on a hinge along the spine edge */}
      <group ref={hinge} position={[d / 2, 0, -th / 2 + board / 2]}>
        <mesh position={[-d / 2, 0, 0]} material={[mats.cloth, mats.cloth, mats.cloth, mats.cloth, mats.paper, mats.cover]}>
          <boxGeometry args={[d, hgt, board]} />
        </mesh>
      </group>
    </group>
  );
}
