/**
 * The bookshelf seen front-on. Choosing the bookshelf swings the view from the chair round to face the
 * shelves, the way you would step up to them. The shelf is the owner's illustration with its parts alive:
 * open-book worlds that move and look into a recess as you move your head, bronze figures that breathe, the
 * dragon, the rope ladder and the lamps, and real 3D books that can be pulled out. Point at a world or a
 * figure and it stirs; choose it and the view draws in to it. The Bookshelf menu stays where it is, on the
 * right, and as you move through it the matching book lights up and slides out a little on the shelf.
 * Every part has its HTML equivalent in that menu.
 */
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Link } from 'react-router';
import { adapters } from '../../../adapters';
import { useShelf } from '../../../state/shelf';
import { SPINE_TITLE, GENRE_COLOUR } from '../../book/series';
import { FIGURES, LAMPS, SHELF, UNIT, WORLDS, px, type Figure, type World } from './layout';
import { Book, RunBacks, glowTexture, layoutShelfBooks, type BookInput, type ShelfBook } from './ShelfBooks';
import { FIGURE_FRAG, PLANE_VERT, WORLD_FRAG } from './shaders';
import { RECESS as RELIEF_RECESS, SHELF_FOV, inRoomShelf, shelfFrustum, shelfRig } from './shelfRig';
import './shelf.css';
import { translate, useLocale, useT } from '../../../i18n';

const PLATE_URL = '/art/shelf/shelf-plate.webp';
/** Depth of the plate (scripts/make-shelf-depth.py, 8-bit, white = nearest) lifts it into a relief. The
 *  nearest parts (shelf fronts, the ladder) sit at z = 0, the back of each compartment RECESS behind. */
const DEPTH_URL = '/art/shelf/shelf-depth.png';
const RECESS = RELIEF_RECESS;
const RELIEF_VERT = /* glsl */ `
uniform sampler2D uDepth; uniform float uRecess; varying vec2 vUv;
void main() {
  vUv = uv;
  vec3 p = position; p.z = -(1.0 - texture2D(uDepth, uv).r) * uRecess;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const RELIEF_FRAG = /* glsl */ `
uniform sampler2D uMap; varying vec2 vUv;
void main() { gl_FragColor = texture2D(uMap, vUv); }`;

function ShelfRelief({ plate, onClick, still }: { plate: THREE.Texture; onClick: () => void; still: boolean }) {
  const depth = useTexture(DEPTH_URL);
  const mat = useMemo(() => {
    depth.colorSpace = THREE.NoColorSpace;
    return new THREE.ShaderMaterial({ vertexShader: RELIEF_VERT, fragmentShader: RELIEF_FRAG, toneMapped: false,
      uniforms: { uMap: { value: plate }, uDepth: { value: depth }, uRecess: { value: RECESS } } });
  }, [plate, depth]);
  const geo = useMemo(() => new THREE.PlaneGeometry(PW, PH, still ? 150 : 400, still ? 64 : 171), [still]);
  return <mesh geometry={geo} material={mat} position={[0, 0, -0.01]} onClick={onClick} />;
}
const PW = SHELF.w / UNIT, PH = SHELF.h / UNIT;
/** The plate's size in the 100 px per unit pixels the shaders' edge widths and drifts were written in. */
const PX_OLD = new THREE.Vector2(SHELF.w / (UNIT / 100), SHELF.h / (UNIT / 100));
const FOV = SHELF_FOV, TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
const KIND_INDEX: Record<string, number> = { galaxy: 0, falls: 1, sea: 2, snow: 3, moon: 4, garden: 5, door: 6 };
const uvRect = (r: readonly number[]) => new THREE.Vector4(r[0]! / SHELF.w, 1 - r[1]! / SHELF.h, r[2]! / SHELF.w, 1 - r[3]! / SHELF.h);

type Focus = { kind: 'world'; id: string } | { kind: 'figure'; id: string } | null;
interface Hover { label: string }

function WorldPiece({ w, hot, active, still, par, plate, onHover, onPick }: {
  w: World; hot: boolean; active: boolean; still: boolean; par: React.MutableRefObject<THREE.Vector2>; plate: THREE.Texture;
  onHover: (h: Hover | null) => void; onPick: () => void;
}) {
  const [x0, y0, x1, y1] = w.view;
  const [cx, cy] = px((x0 + x1) / 2, (y0 + y1) / 2);
  const mat = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(() => ({
    uMap: { value: plate }, uView: { value: uvRect(w.view) }, uT: { value: 0 }, uHot: { value: 0 }, uKind: { value: KIND_INDEX[w.kind]! },
    uPar: { value: new THREE.Vector2() }, uLight: { value: new THREE.Color(w.light) }, uArch: { value: w.arch },
    uPx: { value: PX_OLD.clone() }, uStill: { value: still ? 1 : 0 },
  }), [plate, w, still]);
  useFrame(({ clock }, dt) => {
    const u = mat.current?.uniforms; if (!u) return;
    u.uT!.value = still ? 0 : clock.elapsedTime + (KIND_INDEX[w.kind]! * 7.3);
    const target = active ? 0.9 : hot ? 0.6 : 0;
    u.uHot!.value += (target - u.uHot!.value) * (1 - Math.exp(-dt * 8));
    (u.uPar!.value as THREE.Vector2).lerp(par.current, 1 - Math.exp(-dt * 5));
  });
  return (
    <mesh position={[cx, cy, 0.02]} onPointerOver={(e) => { e.stopPropagation(); onHover({ label: translate(w.label) }); }} onPointerOut={() => onHover(null)}
      onClick={(e) => { e.stopPropagation(); onPick(); }}>
      <planeGeometry args={[(x1 - x0) / UNIT, (y1 - y0) / UNIT]} />
      <shaderMaterial ref={mat} uniforms={uniforms} vertexShader={PLANE_VERT} fragmentShader={WORLD_FRAG} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

function FigurePiece({ f, index, still, hot, flourish, plate, onHover, onPick }: {
  f: Figure; index: number; still: boolean; hot: boolean; flourish: number; plate: THREE.Texture;
  onHover: (h: Hover | null) => void; onPick: () => void;
}) {
  const [x0, y0, x1, y1] = f.rect;
  const [cx, cy] = px((x0 + x1) / 2, (y0 + y1) / 2);
  const mat = useRef<THREE.ShaderMaterial>(null);
  const amp = useRef(0);
  const uniforms = useMemo(() => ({
    uMap: { value: plate }, uRect: { value: uvRect(f.rect) }, uT: { value: 0 }, uAmp: { value: 0 }, uPhase: { value: index * 1.9 },
    uKind: { value: f.kind === 'person' ? 0 : f.kind === 'dragon' ? 1 : 2 }, uHot: { value: 0 }, uPx: { value: PX_OLD.clone() }, uStill: { value: still ? 1 : 0 },
  }), [plate, f, index, still]);
  useFrame(({ clock }, dt) => {
    const u = mat.current?.uniforms; if (!u) return;
    u.uT!.value = still ? 0 : clock.elapsedTime;
    amp.current += ((flourish > 0 ? 1 : 0) - amp.current) * (1 - Math.exp(-dt * 6));
    u.uAmp!.value = amp.current;
    u.uHot!.value += ((hot ? 0.5 : 0) - u.uHot!.value) * (1 - Math.exp(-dt * 8));
  });
  return (
    <mesh position={[cx, cy, 0.03]} onPointerOver={(e) => { e.stopPropagation(); onHover({ label: translate(f.label) }); }} onPointerOut={() => onHover(null)}
      onClick={(e) => { e.stopPropagation(); onPick(); }}>
      <planeGeometry args={[(x1 - x0) / UNIT, (y1 - y0) / UNIT]} />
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
      <planeGeometry args={[(r * 2) / UNIT * 1.6, (r * 2) / UNIT * 1.6]} />
      <meshBasicMaterial map={glowTexture()} color="#ffb347" transparent opacity={0.28} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </mesh>
  );
}

/** Where the view is, and where it is going: the whole shelf, a part of it, or the way round from the chair. */
function Rig({ focus, par, open, still, onAppear, onGone, group, inRoom, avail }: {
  focus: Focus; par: React.MutableRefObject<THREE.Vector2>; open: boolean; still: boolean;
  onAppear: (v: number) => void; onGone: () => void; group: React.RefObject<THREE.Group | null>;
  inRoom: boolean; avail: React.RefObject<HTMLDivElement | null>;
}) {
  const { camera, size } = useThree();
  const appear = useRef(0);
  const cur = useRef({ x: 0, y: 0, d: 0 });
  const done = useRef(false);
  useFrame((_, dt) => {
    const p0 = par.current;
    // In the room the canvas is the whole screen and the shelf stands in the part the menu leaves free.
    const ar = inRoom ? avail.current?.getBoundingClientRect() : undefined;
    const fullAspect = size.width / Math.max(1, size.height);
    const aspect = ar && ar.height > 0 ? ar.width / ar.height : fullAspect;
    const yMul = ar && ar.height > 0 ? size.height / ar.height : 1;
    const xMul = ar && ar.width > 0 ? size.width / ar.width : 1;
    const full = inRoom ? Math.max((PH * 1.04 * yMul) / (2 * TAN), (PW * 1.03 * xMul) / (2 * TAN * fullAspect))
      : Math.max((PH * 1.04) / (2 * TAN), (PW * 1.03) / (2 * TAN * aspect));
    // A narrow portrait screen would show the shelf a few pixels tall, so there it is drawn larger and the
    // head's drift slides across it (a finger drag on touch).
    const narrow = aspect < 1.1;
    const fit = narrow ? full * 0.5 : full;
    const panX = narrow ? p0.x * Math.max(0, PW / 2 - fit * TAN * aspect) : 0;
    let tx = narrow ? panX : 0, ty = 0, td = fit;
    const r = focus?.kind === 'world' ? WORLDS.find((w) => w.id === focus.id)?.rect : focus?.kind === 'figure' ? FIGURES.find((f) => f.id === focus.id)?.rect : undefined;
    if (r) {
      [tx, ty] = px((r[0] + r[2]) / 2, (r[1] + r[3]) / 2);
      const rw = (r[2] - r[0]) / UNIT, rh = (r[3] - r[1]) / UNIT;
      td = Math.min(fit, Math.max(fit * 0.3, Math.max(rh / 0.66, rw / (0.66 * aspect)) / (2 * TAN)));
    }
    const c = cur.current;
    if (c.d === 0) c.d = fit * 1.1;
    const k = 1 - Math.exp(-dt * (still ? 30 : 3.6));
    c.x += (tx - c.x) * k; c.y += (ty - c.y) * k; c.d += (td - c.d) * k;
    // The way round from the chair: the shelf comes square on, from an angle, over about a second.
    appear.current = Math.min(1, Math.max(0, appear.current + (open ? 1 : -1) * dt / (still ? 0.15 : 1.0)));
    onAppear(appear.current);
    if (!open && appear.current <= 0 && !done.current) { done.current = true; onGone(); }
    if (open) done.current = false;
    const a = appear.current, e = a * a * (3 - 2 * a);
    if (group.current && !inRoom) {
      group.current.rotation.y = still ? 0 : (1 - e) * 0.9;
      group.current.position.x = still ? 0 : -(1 - e) * 3.5;
      group.current.scale.setScalar(still ? 1 : 0.8 + 0.2 * e);
    }
    // Your head moves a little; what stands nearer the camera moves more than the painting behind.
    const p = par.current;
    const hx = c.x + (still || narrow ? 0 : p.x * 0.9), hy = c.y + (still ? 0 : p.y * 0.45);
    camera.position.set(hx, hy, c.d);
    camera.lookAt(c.x, c.y, 0);
    if (inRoom) {
      // Hand the pose to the room's camera, and draw this layer with the same frustum, shifted into the free space.
      const r = shelfRig;
      r.on = true; r.appear = appear.current; r.px = hx; r.py = hy; r.pz = c.d; r.tx = c.x; r.ty = c.y;
      r.sx = ar ? ((ar.left + ar.width / 2) - size.width / 2) / (size.width / 2) : 0;
      r.sy = ar ? -((ar.top + ar.height / 2) - size.height / 2) / (size.height / 2) : 0;
      const n = 0.1, f = shelfFrustum(fullAspect, n);
      const cam = camera as THREE.PerspectiveCamera;
      cam.projectionMatrix.makePerspective(f.l, f.r, f.t, f.b, n, 80);
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    }
  });
  return null;
}

function Scene({ books, pulled, highlight, focus, flourish, still, open, par, onAppear, onGone, onHover, onPickBook, onFocus, clear, inRoom, avail }: {
  inRoom: boolean; avail: React.RefObject<HTMLDivElement | null>;
  books: ShelfBook[]; pulled: string | null; highlight: string | null; focus: Focus; flourish: string | null; still: boolean; open: boolean;
  par: React.MutableRefObject<THREE.Vector2>; onAppear: (v: number) => void; onGone: () => void; onHover: (h: Hover | null) => void;
  onPickBook: (id: string) => void; onFocus: (f: Focus) => void; clear: () => void;
}) {
  const plate = useTexture(PLATE_URL);
  plate.colorSpace = THREE.SRGBColorSpace; plate.anisotropy = 8;
  const group = useRef<THREE.Group>(null);
  const dim = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    const m = dim.current?.material as THREE.MeshBasicMaterial | undefined; if (!m) return;
    m.opacity += ((pulled ? 0.66 : 0) - m.opacity) * (1 - Math.exp(-dt * 6));
    dim.current!.visible = m.opacity > 0.01;
  });
  return (
    <>
      <Rig focus={focus} par={par} open={open} still={still} onAppear={onAppear} onGone={onGone} group={group} inRoom={inRoom} avail={avail} />
      <group ref={group}>
        <ShelfRelief plate={plate} onClick={clear} still={still} />
        <RunBacks />
        {WORLDS.map((w) => (
          <WorldPiece key={w.id} w={w} plate={plate} par={par} still={still} hot={!!highlight && w.work === highlight}
            active={focus?.kind === 'world' && focus.id === w.id} onHover={onHover} onPick={() => onFocus({ kind: 'world', id: w.id })} />
        ))}
        {FIGURES.map((f, i) => (
          <FigurePiece key={f.id} f={f} index={i} plate={plate} still={still} hot={!!f.work && f.work === highlight}
            flourish={flourish === f.id ? 1 : 0} onHover={onHover} onPick={() => onFocus({ kind: 'figure', id: f.id })} />
        ))}
        {LAMPS.map(([x, y, r], i) => <Lamp key={i} x={x} y={y} r={r} i={i} still={still} />)}
        {books.map((b) => (
          <Book key={b.id} b={b} still={still} pulled={pulled === b.id} highlighted={highlight === b.id}
            onHover={(x) => onHover(x && x.kind !== 'filler' ? { label: x.title } : null)}
            onPick={(id) => { if (b.kind !== 'filler') onPickBook(id); }} />
        ))}
        {/* While a book is out, the shelf dims behind it; choosing the dimness puts it back. */}
        <mesh ref={dim} position={[0, 0, 3.4]} visible={false} onClick={clear}>
          <planeGeometry args={[PW * 3, PH * 3]} />
          <meshBasicMaterial color="#080503" transparent opacity={0} depthWrite={false} toneMapped={false} />
        </mesh>
      </group>
    </>
  );
}

export default function ShelfView({ open, reduced, onGone }: { open: boolean; reduced: boolean; onGone: () => void }) {
  const { uploads, highlight, pulled, pull } = useShelf();
  const [real, setReal] = useState<BookInput[]>([]);
  const [focus, setFocus] = useState<Focus>(null);
  const [flourish, setFlourish] = useState<string | null>(null);
  const [hover, setHover] = useState<Hover | null>(null);
  const [ready, setReady] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const par = useRef(new THREE.Vector2());
  const inRoom = useMemo(inRoomShelf, []);
  const locale = useLocale();
  const avail = useRef<HTMLDivElement>(null);
  useEffect(() => () => { shelfRig.on = false; shelfRig.appear = 0; }, []);

  useEffect(() => {
    void adapters.catalogue.works().then((ws) => setReal(ws.map((w) => ({
      id: w.id, title: SPINE_TITLE[w.id] ? translate(SPINE_TITLE[w.id]!) : w.title, author: w.author, cloth: w.cover.cloth || GENRE_COLOUR[w.genre], foil: w.cover.foil, kind: 'work' as const,
    }))));
  }, [locale]);
  const books = useMemo(() => layoutShelfBooks([
    ...uploads.map((u) => ({ id: u.id, title: u.title, author: u.author, cloth: u.cloth, foil: u.foil, kind: 'upload' as const })),
    ...real,
  ]), [real, uploads]);

  // Leaving the shelf lets go of anything held.
  useEffect(() => { if (!open) { setFocus(null); pull(null); } }, [open, pull]);
  // Escape lets go first (a book, then a closer look), and only then leaves the shelf.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (useShelf.getState().pulled) { e.stopImmediatePropagation(); pull(null); }
      else if (focus) { e.stopImmediatePropagation(); setFocus(null); }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [focus, pull]);

  const onPointerMove = (e: React.PointerEvent) => {
    const r = wrap.current?.getBoundingClientRect(); if (!r) return;
    par.current.set(((e.clientX - r.left) / r.width - 0.5) * 2, -((e.clientY - r.top) / r.height - 0.5) * 2);
    if (tip.current) tip.current.style.transform = `translate(${e.clientX - r.left + 16}px, ${e.clientY - r.top + 18}px)`;
  };
  const onAppear = (v: number) => { if (wrap.current) wrap.current.style.opacity = String(Math.min(1, v * 1.6)); };
  const pickBook = (id: string) => { setFocus(null); pull(pulled === id ? null : id); };
  const pickPlace = (f: Focus) => {
    pull(null); setFocus(f);
    if (f?.kind === 'figure') { setFlourish(f.id); window.setTimeout(() => setFlourish((c) => (c === f.id ? null : c)), 1400); }
  };

  const world = focus?.kind === 'world' ? WORLDS.find((w) => w.id === focus.id) : null;
  const figure = focus?.kind === 'figure' ? FIGURES.find((f) => f.id === focus.id) : null;
  const heldBook = pulled ? books.find((b) => b.id === pulled) : null;
  const work = world?.work ?? figure?.work ?? (heldBook?.kind === 'work' ? heldBook.id : null);
  const t = useT();
  const caption = world ? t(world.label) : figure ? t(figure.label) : heldBook ? t(heldBook.title) : '';

  return (
    <div ref={wrap} className={inRoom ? 'qw-shelfview qw-shelfview--room' : 'qw-shelfview'} data-shelf-view data-ready={ready ? 'true' : 'false'} data-pulled={pulled ?? undefined} data-focus={focus ? `${focus.kind}:${focus.id}` : undefined}
      style={{ opacity: 0 }} onPointerMove={onPointerMove} onPointerLeave={() => par.current.set(0, 0)}>
      {inRoom && <div ref={avail} className="qw-shelfview__stage" aria-hidden="true" style={{ pointerEvents: 'none' }} />}
      <div className={inRoom ? 'qw-shelfview__full' : 'qw-shelfview__stage'} style={{ cursor: hover ? 'pointer' : undefined }}>
        <Canvas flat dpr={[1, 2]} camera={{ fov: FOV, near: 0.1, far: 80, position: [0, 0, 24] }} gl={{ antialias: true, alpha: inRoom, powerPreference: 'high-performance' }}
          onCreated={() => setReady(true)} aria-hidden="true">
          <Suspense fallback={null}>
            <Scene books={books} pulled={pulled} highlight={highlight} focus={focus} flourish={flourish} still={reduced} open={open} par={par}
              onAppear={onAppear} onGone={onGone} onHover={setHover} onPickBook={pickBook} onFocus={pickPlace} inRoom={inRoom} avail={avail} clear={() => { setFocus(null); pull(null); }} />
          </Suspense>
        </Canvas>
        <div ref={tip} aria-hidden="true" className="qw-room-tip qw-shelfview__tip" style={{ opacity: hover ? 1 : 0 }}>{hover?.label}</div>
      </div>
      {(focus || heldBook) && (
        <div className="qw-shelfview__caption" role="status">
          <p className="qw-shelfview__label">{caption}</p>
          {heldBook?.kind === 'upload' && <p className="qw-shelfview__note">{t('Added by you. Reading your own books isn’t connected in this prototype.')}</p>}
          {figure && !figure.work && <p className="qw-shelfview__note">{t('A bronze keepsake of the shelf. It has no story of its own.')}</p>}
          <div className="qw-shelfview__actions">
            {work && <Link to={`/book/${work}`} className="qw-btn qw-btn--ember">{world || heldBook ? t('Open this book') : t('Open {title}', { title: SPINE_TITLE[work] ? t(SPINE_TITLE[work]) : t('the book') })}</Link>}
            <button type="button" className="qw-btn qw-btn--quiet" onClick={() => { setFocus(null); pull(null); }}>{heldBook ? t('Put it back') : t('Back to the shelf')}</button>
          </div>
        </div>
      )}
    </div>
  );
}
