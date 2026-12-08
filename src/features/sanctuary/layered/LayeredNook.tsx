/**
 * The layered room: painted plates at their true depths in one 3D scene, with real 3D objects
 * among them. Looking around moves a real camera, so near layers slide over far ones (parallax),
 * and books are actual meshes that slide out of their shelf, in front of the plate and behind the
 * ladder, by depth rather than by masks.
 *
 * Plates are placeholders cut from the photoreal master (scripts/make-room-layers.py) until the
 * generated empty-room plate and cut-outs arrive; see /mnt/project-files/room-rebuild/ASSET_SPEC.md.
 */
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { HotspotId } from '../rooms';
import { ART, HOTSPOT_RECTS, touchAt } from '../painted/regions';
import { BOOK_RUNS } from './shelves';
import { makeBooks, type BookSpec } from './books';

const PLATE_W = 16;
const PLATE_H = PLATE_W * (ART.h / ART.w);
const FOV = 32;
const DIST = (PLATE_H / 2) / Math.tan(THREE.MathUtils.degToRad(FOV / 2));

/** Art pixels to world units on the plate plane (z = 0). */
export const toWorld = (x: number, y: number) => new THREE.Vector2(x / ART.w * PLATE_W - PLATE_W / 2, PLATE_H / 2 - y / ART.h * PLATE_H);
const toArt = (p: THREE.Vector3): readonly [number, number] => [(p.x + PLATE_W / 2) / PLATE_W * ART.w, (PLATE_H / 2 - p.y) / PLATE_H * ART.h] as const;

function useTex(url: string) {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    let live = true;
    new THREE.TextureLoader().load(url, (t) => {
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true;
      if (live) setTex(t); else t.dispose();
    });
    return () => { live = false; };
  }, [url]);
  return tex;
}

/** A plate at depth z, scaled so that from the resting camera it lines up with the painting. */
function Plate({ url, z, transparent = false }: { url: string; z: number; transparent?: boolean }) {
  const tex = useTex(url);
  const k = (DIST - z) / DIST;
  if (!tex) return null;
  return (
    <mesh position={[0, 0, z]} scale={[PLATE_W * k, PLATE_H * k, 1]}>
      <planeGeometry />
      <meshBasicMaterial map={tex} transparent={transparent} alphaTest={transparent ? 0.02 : 0} toneMapped={false} depthWrite={!transparent} />
    </mesh>
  );
}

type Look = { x: number; y: number; zoom: number; toward: THREE.Vector2 | null; ndc: THREE.Vector2 | null; click: boolean };

const PLANE = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);

/** Pointer picking from window events, so UI layers over the canvas never swallow the room's hover. */
function Picker({ look, hover, onTouch, wrap }: { look: React.MutableRefObject<Look>; hover: React.MutableRefObject<THREE.Vector2 | null>; onTouch: (x: number, y: number) => void; wrap: React.RefObject<HTMLDivElement | null> }) {
  const { camera, raycaster } = useThree();
  const hit = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const L = look.current;
    if (!L.ndc) { hover.current = null; return; }
    raycaster.setFromCamera(L.ndc, camera);
    if (!raycaster.ray.intersectPlane(PLANE, hit)) return;
    const [x, y] = toArt(hit);
    hover.current = toWorld(x, y);
    if (wrap.current) wrap.current.style.cursor = touchAt(x, y) ? 'pointer' : 'default';
    if (L.click) { L.click = false; onTouch(x, y); }
  });
  return null;
}

/** The camera: believin-style drift towards the pointer and towards the place being hovered. */
function Rig({ look, reduced }: { look: React.MutableRefObject<Look>; reduced: boolean }) {
  const { camera, size } = useThree();
  const cur = useRef(new THREE.Vector3(0, 0, DIST));
  useFrame((_, dt) => {
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = size.width / size.height;
    // Cover the plate on any screen shape without stretching: fit the narrower dimension.
    const fitH = aspect >= ART.w / ART.h ? (PLATE_W / aspect) : PLATE_H;
    const d = (fitH / 2) / Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * 0.94;
    const L = look.current;
    const t = L.toward;
    const tx = (reduced ? 0 : L.x * 0.55) + (t ? t.x * 0.08 : 0);
    const ty = (reduced ? 0 : L.y * 0.32) + (t ? t.y * 0.06 : 0);
    const tz = d / L.zoom - (t ? 0.35 : 0);
    const k = 1 - Math.exp(-dt * (reduced ? 20 : 3.2));
    cur.current.x += (tx - cur.current.x) * k;
    cur.current.y += (ty - cur.current.y) * k;
    cur.current.z += (tz - cur.current.z) * k;
    cam.position.copy(cur.current);
    cam.lookAt(cur.current.x * 0.35 + (t ? t.x * 0.04 : 0), cur.current.y * 0.35, 0);
    cam.updateProjectionMatrix();
  });
  return null;
}

function Books({ hoverX, reduced }: { hoverX: React.MutableRefObject<THREE.Vector2 | null>; reduced: boolean }) {
  const books = useMemo<BookSpec[]>(() => makeBooks(BOOK_RUNS, toWorld), []);
  const group = useRef<THREE.Group>(null);
  const pull = useRef(new Float32Array(books.length));
  useFrame((_, dt) => {
    const g = group.current; if (!g) return;
    const h = hoverX.current;
    books.forEach((b, i) => {
      // A finger running along the shelf: the book under it comes out most, its neighbours a little.
      let want = 0;
      if (h && Math.abs(h.y - b.y) < b.h / 2 && Math.abs(h.x - b.x) < b.w * 3) {
        const dx = Math.abs(h.x - b.x) / b.w;
        want = dx < 0.5 ? 1 : Math.max(0, 0.35 - (dx - 0.5) * 0.18);
      }
      const prev = pull.current[i] ?? 0;
      const k = 1 - Math.exp(-dt * (reduced ? 30 : want > prev ? 9 : 5));
      const a = prev + (want - prev) * k;
      pull.current[i] = a;
      const m = g.children[i];
      if (!m) return;
      m.position.set(b.x, b.y + a * b.h * 0.05, b.z + a * b.d * 0.95);
      m.rotation.set(-a * 0.06, a * 0.22 * b.tilt, b.lean);
      m.scale.setScalar(1 + a * 0.04);
    });
  });
  return (
    <group ref={group}>
      {books.map((b, i) => (
        <mesh key={i} castShadow receiveShadow material={b.materials}>
          <boxGeometry args={[b.w, b.h, b.d]} />
        </mesh>
      ))}
    </group>
  );
}

export default function LayeredNook({ reduced, onOpen, onJournal }: { reduced: boolean; onOpen: (id: Exclude<HotspotId, 'settings' | 'journal'>) => void; onJournal: () => void; onGiveUp?: () => void }) {
  const look = useRef<Look>({ x: 0, y: 0, zoom: 1, toward: null, ndc: null, click: false });
  const hover = useRef<THREE.Vector2 | null>(null);
  const [ready, setReady] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      look.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
      look.current.y = -(e.clientY / window.innerHeight - 0.5) * 2;
      look.current.ndc = new THREE.Vector2(look.current.x, look.current.y);
    };
    const onLeave = () => { look.current.ndc = null; };
    const onClick = (e: MouseEvent) => {
      // Only clicks that land on the room itself, not on panels or buttons over it.
      if ((e.target as Element | null)?.closest('button, a, input, [role="dialog"], [role="region"]')) return;
      onMove(e as PointerEvent); look.current.click = true;
    };
    document.addEventListener('pointerleave', onLeave);
    window.addEventListener('click', onClick);
    const onWheel = (e: WheelEvent) => { look.current.zoom = Math.min(1.35, Math.max(1, look.current.zoom - e.deltaY * 0.0008)); };
    const onPlace = (e: Event) => {
      const id = (e as CustomEvent<string | null>).detail as keyof typeof HOTSPOT_RECTS | null;
      const r = id ? HOTSPOT_RECTS[id] : null;
      look.current.toward = r ? toWorld((r[0] + r[2]) / 2, (r[1] + r[3]) / 2) : null;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('qw:hover-place', onPlace);
    return () => { document.removeEventListener('pointerleave', onLeave); window.removeEventListener('click', onClick); window.removeEventListener('pointermove', onMove); window.removeEventListener('wheel', onWheel); window.removeEventListener('qw:hover-place', onPlace); };
  }, []);

  const onTouch = (x: number, y: number) => {
    const t = touchAt(x, y);
    if (!t) return;
    if (t.kind === 'place') onOpen(t.id);
    else if (t.kind === 'journal') onJournal();
  };

  return (
    <div ref={wrap} className="qw-layered" data-layered-nook data-ready={ready ? 'true' : 'false'} style={{ position: 'fixed', inset: 0, zIndex: 0 }}
     >
      <Canvas dpr={[1, 2]} shadows camera={{ fov: FOV, position: [0, 0, DIST], near: 0.1, far: 100 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }} onCreated={() => setReady(true)}
        aria-hidden="true">
        <color attach="background" args={['#120a06']} />
        <ambientLight intensity={1.2} color="#ffd9b0" />
        <pointLight position={toWorld(613, 500).toArray().concat(3) as [number, number, number]} intensity={18} distance={22} color="#ffc070" castShadow />
        <pointLight position={[-9, 4, 6]} intensity={10} distance={24} color="#ffb060" />
        <Plate url="/art/room/shell.webp" z={0} />
        <Books hoverX={hover} reduced={reduced} />
        <Plate url="/art/room/ladder.webp" z={0.55} transparent />
        <Plate url="/art/room/front.webp" z={2.2} transparent />
        <Rig look={look} reduced={reduced} />
        <Picker look={look} hover={hover} onTouch={onTouch} wrap={wrap} />
      </Canvas>
    </div>
  );
}
