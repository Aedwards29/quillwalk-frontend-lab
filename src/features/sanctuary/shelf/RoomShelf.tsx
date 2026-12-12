/**
 * The bookshelf, built into the room: the left wall's bookcase is this shelf, in the room's own
 * perspective, and the camera swings to face it when it is chosen. It is the owner's shelf illustration
 * mapped onto the bookcase opening, with its parts alive: open-book worlds that move and look into a
 * recess as you move your head, bronze figures that breathe, the dragon, the rope-ladder climbers and the
 * lamps; and real 3D books that can be pulled out. The Bookshelf menu stays on the right, and as you move
 * through it the matching book lights up and slides out a little. Every part has its HTML equivalent there.
 */
import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import * as THREE from 'three';
import { adapters } from '../../../adapters';
import { useShelf } from '../../../state/shelf';
import { useEnvironment } from '../../../state/environment';
import { SPINE_TITLE, GENRE_COLOUR } from '../../book/series';
import { FIGURES, LAMPS, SHELF, WORLDS, px, type Figure, type World } from './layout';
import { Book, RunBacks, glowTexture, layoutShelfBooks, type BookInput } from './ShelfBooks';
import { FIGURE_FRAG, PLANE_VERT, WORLD_FRAG } from './shaders';
import { WALL } from './view';

const PLATE_URL = '/art/shelf/shelf-plate.webp';
const PW = SHELF.w / 100, PH = SHELF.h / 100;
const KIND_INDEX: Record<string, number> = { galaxy: 0, falls: 1, sea: 2, snow: 3, moon: 4, garden: 5, door: 6 };
const uvRect = (r: readonly number[]) => new THREE.Vector4(r[0]! / SHELF.w, 1 - r[1]! / SHELF.h, r[2]! / SHELF.w, 1 - r[3]! / SHELF.h);

interface Hover { label: string }

function WorldPiece({ w, hot, active, still, par, plate, front, onHover, onPick }: {
  w: World; front: boolean; hot: boolean; active: boolean; still: boolean; par: React.MutableRefObject<THREE.Vector2>; plate: THREE.Texture;
  onHover: (h: Hover | null) => void; onPick: () => void;
}) {
  const [x0, y0, x1, y1] = w.view;
  const [cx, cy] = px((x0 + x1) / 2, (y0 + y1) / 2);
  const mat = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(() => ({
    uMap: { value: plate }, uView: { value: uvRect(w.view) }, uT: { value: 0 }, uHot: { value: 0 }, uKind: { value: KIND_INDEX[w.kind]! },
    uPar: { value: new THREE.Vector2() }, uLight: { value: new THREE.Color(w.light) }, uArch: { value: w.arch },
    uPx: { value: new THREE.Vector2(SHELF.w, SHELF.h) }, uStill: { value: still ? 1 : 0 },
  }), [plate, w, still]);
  useFrame(({ clock }, dt) => {
    const u = mat.current?.uniforms; if (!u) return;
    u.uT!.value = still ? 0 : clock.elapsedTime + (KIND_INDEX[w.kind]! * 7.3);
    const target = active ? 0.9 : hot ? 0.6 : 0;
    u.uHot!.value += (target - u.uHot!.value) * (1 - Math.exp(-dt * 8));
    (u.uPar!.value as THREE.Vector2).lerp(par.current, 1 - Math.exp(-dt * 5));
  });
  return (
    <mesh position={[cx, cy, 0.02]} onPointerOver={front ? (e) => { e.stopPropagation(); onHover({ label: w.label }); } : undefined} onPointerOut={front ? () => onHover(null) : undefined}
      onClick={front ? (e) => { e.stopPropagation(); onPick(); } : undefined}>
      <planeGeometry args={[(x1 - x0) / 100, (y1 - y0) / 100]} />
      <shaderMaterial ref={mat} uniforms={uniforms} vertexShader={PLANE_VERT} fragmentShader={WORLD_FRAG} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

function FigurePiece({ f, index, still, hot, flourish, plate, front, onHover, onPick }: {
  f: Figure; front: boolean; index: number; still: boolean; hot: boolean; flourish: number; plate: THREE.Texture;
  onHover: (h: Hover | null) => void; onPick: () => void;
}) {
  const [x0, y0, x1, y1] = f.rect;
  const [cx, cy] = px((x0 + x1) / 2, (y0 + y1) / 2);
  const mat = useRef<THREE.ShaderMaterial>(null);
  const amp = useRef(0);
  const uniforms = useMemo(() => ({
    uMap: { value: plate }, uRect: { value: uvRect(f.rect) }, uT: { value: 0 }, uAmp: { value: 0 }, uPhase: { value: index * 1.9 },
    uKind: { value: f.kind === 'person' ? 0 : f.kind === 'dragon' ? 1 : 2 }, uHot: { value: 0 }, uPx: { value: new THREE.Vector2(SHELF.w, SHELF.h) }, uStill: { value: still ? 1 : 0 },
  }), [plate, f, index, still]);
  useFrame(({ clock }, dt) => {
    const u = mat.current?.uniforms; if (!u) return;
    u.uT!.value = still ? 0 : clock.elapsedTime;
    amp.current += ((flourish > 0 ? 1 : 0) - amp.current) * (1 - Math.exp(-dt * 6));
    u.uAmp!.value = amp.current;
    u.uHot!.value += ((hot ? 0.5 : 0) - u.uHot!.value) * (1 - Math.exp(-dt * 8));
  });
  return (
    <mesh position={[cx, cy, 0.03]} onPointerOver={front ? (e) => { e.stopPropagation(); onHover({ label: f.label }); } : undefined} onPointerOut={front ? () => onHover(null) : undefined}
      onClick={front ? (e) => { e.stopPropagation(); onPick(); } : undefined}>
      <planeGeometry args={[(x1 - x0) / 100, (y1 - y0) / 100]} />
      <shaderMaterial ref={mat} uniforms={uniforms} vertexShader={PLANE_VERT} fragmentShader={FIGURE_FRAG} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

function Lamp({ x, y, r, i, still }: { x: number; y: number; r: number; i: number; still: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  const [cx, cy] = px(x, y);
  useFrame(({ clock }) => {
    const m = ref.current?.material as THREE.MeshBasicMaterial | undefined; if (!m) return;
    const t = clock.elapsedTime;
    m.opacity = still ? 0.28 : 0.26 + 0.05 * Math.sin(t * 1.3 + i * 2) + 0.03 * Math.sin(t * 7.1 + i);
  });
  return (
    <mesh ref={ref} position={[cx, cy, 0.04]} renderOrder={4}>
      <planeGeometry args={[(r * 2) / 100 * 1.6, (r * 2) / 100 * 1.6]} />
      <meshBasicMaterial map={glowTexture()} color="#ffb347" transparent opacity={0.28} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </mesh>
  );
}


const SHADE = new THREE.Color('#1a0e06');

/** The shelf as a part of the room. `front` = the view is square on to it (the Bookshelf menu is open). */
export function RoomShelf({ front, reduced, look }: { front: boolean; reduced: boolean; look: React.MutableRefObject<{ x: number; y: number }> }) {
  const plate = useTexture(PLATE_URL);
  plate.colorSpace = THREE.SRGBColorSpace; plate.anisotropy = 8;
  const { uploads, highlight, pulled, focus, pull } = useShelf();
  const par = useRef(new THREE.Vector2());
  const dim = useRef<THREE.Mesh>(null);
  const shade = useRef<THREE.Mesh>(null);
  const flourish = useRef<string | null>(null);
  const [, force] = useReducer((n: number) => n + 1, 0);
  const [real, setReal] = useState<BookInput[]>([]);
  useEffect(() => {
    void adapters.catalogue.works().then((ws) => {
      setReal(ws.map((w) => ({ id: w.id, title: SPINE_TITLE[w.id] ?? w.title, author: w.author, cloth: w.cover.cloth || GENRE_COLOUR[w.genre], foil: w.cover.foil, kind: 'work' as const })));
    });
  }, []);
  const books = useMemo(() => layoutShelfBooks([
    ...uploads.map((u) => ({ id: u.id, title: u.title, author: u.author, cloth: u.cloth, foil: u.foil, kind: 'upload' as const })),
    ...real,
  ]), [uploads, real]);
  useEffect(() => { useShelf.setState({ books: books.map((b) => ({ id: b.id, title: b.title, kind: b.kind })) }); }, [books]);
  // Leaving the front-on view lets go of anything held.
  useEffect(() => { if (!front) { useShelf.setState({ focus: null, hover: null }); pull(null); } }, [front, pull]);
  // Escape lets go first (a book, then a closer look), and only then leaves the shelf.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const s = useShelf.getState();
      if (s.pulled) { e.stopImmediatePropagation(); pull(null); }
      else if (s.focus) { e.stopImmediatePropagation(); useShelf.setState({ focus: null }); }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [pull]);

  useFrame((_, dt) => {
    par.current.set(look.current.x, look.current.y);
    const lamps = useEnvironment.getState().lampLevel;
    // The shelf is lit as the room is (lamp level), a little brighter when it is looked at square on.
    if (shade.current) {
      const m = shade.current.material as THREE.MeshBasicMaterial;
      const s = 0.7 + 0.3 * lamps;
      m.opacity += (((1 - s) * (front ? 0.35 : 1)) - m.opacity) * (1 - Math.exp(-dt * 4));
    }
    const d = dim.current?.material as THREE.MeshBasicMaterial | undefined;
    if (d) { d.opacity += ((pulled ? 0.66 : 0) - d.opacity) * (1 - Math.exp(-dt * 6)); dim.current!.visible = d.opacity > 0.01; }
  });

  const onHover = (h: Hover | null) => useShelf.setState({ hover: h?.label ?? null });
  const setFocus = (f: { kind: 'world' | 'figure'; id: string }) => {
    pull(null); useShelf.setState({ focus: f });
    if (f.kind === 'figure') { flourish.current = f.id; force(); window.setTimeout(() => { if (flourish.current === f.id) { flourish.current = null; force(); } }, 1400); }
  };
  const clear = () => { useShelf.setState({ focus: null }); pull(null); };
  const hot = highlight ?? '';
  return (
    <group position={[WALL.x, WALL.yc, WALL.zc]} rotation={[0, Math.PI / 2, 0]} scale={[WALL.sx, WALL.sy, WALL.sx]}>
      <mesh onClick={front ? clear : undefined}>
        <planeGeometry args={[PW, PH]} />
        <meshBasicMaterial map={plate} toneMapped={false} />
      </mesh>
      {/* Square on, the room falls away and the shelf stands in a dark wall of its own. */}
      <mesh name="shelf-backdrop" visible={false} position={[0, 0, -0.1]}>
        <planeGeometry args={[PW * 2.2, PH * 2.6]} />
        <meshBasicMaterial color="#1a100a" toneMapped={false} />
      </mesh>
      <RunBacks />
      {WORLDS.map((w) => (
        <WorldPiece key={w.id} w={w} plate={plate} par={par} still={reduced} hot={!!hot && w.work === hot} active={focus?.kind === 'world' && focus.id === w.id}
          front={front} onHover={onHover} onPick={() => setFocus({ kind: 'world', id: w.id })} />
      ))}
      {FIGURES.map((f, i) => (
        <FigurePiece key={f.id} f={f} index={i} plate={plate} still={reduced} hot={!!f.work && f.work === hot}
          flourish={flourish.current === f.id ? 1 : 0} front={front} onHover={onHover} onPick={() => setFocus({ kind: 'figure', id: f.id })} />
      ))}
      {LAMPS.map(([x, y, r], i) => <Lamp key={i} x={x} y={y} r={r} i={i} still={reduced} />)}
      {books.map((b) => (
        <Book key={b.id} b={b} still={reduced} front={front} pulled={pulled === b.id} highlighted={highlight === b.id}
          onHover={(x) => onHover(x && x.kind !== 'filler' ? { label: x.title } : null)}
          onPick={(id) => { if (b.kind !== 'filler') { useShelf.setState({ focus: null }); pull(pulled === id ? null : id); } }} />
      ))}
      {/* The room's light on the shelf: lamps down, it dims with the room. Held books come out in front of it. */}
      <mesh ref={shade} position={[0, 0, 0.115]} renderOrder={6}>
        <planeGeometry args={[PW, PH]} />
        <meshBasicMaterial color={SHADE} transparent opacity={0.3} depthWrite={false} toneMapped={false} />
      </mesh>
      {/* While a book is out, the shelf dims behind it; choosing the dimness puts it back. */}
      <mesh ref={dim} position={[0, 0, 3.4]} visible={false} onClick={front ? clear : undefined}>
        <planeGeometry args={[PW * 3, PH * 3]} />
        <meshBasicMaterial color="#080503" transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}
