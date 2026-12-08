/**
 * The layered room: the generated empty-room plate as a real-depth mesh, with real 3D objects in it.
 *
 * The plate is treated as a photograph from a camera at the origin (intrinsics and depth calibration
 * in scene.ts, made by scripts/make-room-scene.py). Its depth map lifts it into a relief, so moving
 * the camera gives true parallax, and the 3D books stand on the bookcase's real shelves (the
 * bookcase front is the plane X = -1). The window view sits far behind the glass, and the fire is
 * its own layer inside the firebox. Nothing moves by warping pixels.
 */
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useNook } from '../../../state/nook';
import type { HotspotId } from '../rooms';
import { HOTSPOT_RECTS, touchAt } from '../painted/regions';
import { CAMERA, COMPARTMENTS, DEPTH, FIREBOX, PLATE, WINDOW } from './scene';
import { makeBooks, type BookSpec } from './books';
import { DeskObjects } from './DeskObjects';
import { RoomProps } from './RoomProps';
import { useEnvironment } from '../../../state/environment';
import { FIRE_HUE } from '../painted/media';
import type { IntroPose } from '../../entrance/EntranceOverlay';
import { WALK_BACK } from '../../entrance/shots';

const { cx: CX, cy: CY, f: F } = CAMERA;

/** Plate pixel → direction from the camera (z = -1). */
const dir = (u: number, v: number) => new THREE.Vector3((u - CX) / F, -(v - CY) / F, -1);
/** Master (1672 × 941 regions) ↔ plate (2560 × 1080) pixels. */
const K = 3840 / 1672;
const masterToPlate = (x: number, y: number) => [(1.015873 * x * K + 609.5) / 2, (y * K) / 2] as const;
const plateToMaster = (u: number, v: number) => [((u * 2 - 609.5) / 1.015873) / K, (v * 2) / K] as const;

type Look = { x: number; y: number; zoom: number };
type Crop = { x0: number; y0: number; x1: number; y1: number };

function loadTex(url: string, srgb = true, nearest = false) {
  const t = new THREE.TextureLoader().load(url);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (nearest) { t.minFilter = THREE.NearestFilter; t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; }
  else t.anisotropy = 8;
  return t;
}

const PLATE_VERT = /* glsl */ `
uniform sampler2D uDepth; uniform vec3 uCam; uniform vec2 uPlate; uniform vec2 uAB;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec2 px = vec2(uv.x, 1.0 - uv.y) * uPlate;
  vec3 dd = texture2D(uDepth, uv).rgb;
  float d = (dd.r * 65280.0 + dd.g * 255.0) / 65535.0;
  float z = 1.0 / max(uAB.x * d + uAB.y, 0.05);
  vec3 p = vec3((px.x - uCam.x) / uCam.z, -(px.y - uCam.y) / uCam.z, -1.0) * z;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const PLATE_FRAG = /* glsl */ `
uniform sampler2D uMap; uniform sampler2D uGlass;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(uMap, vUv).rgb;
  float glass = texture2D(uGlass, vUv).b;
  gl_FragColor = vec4(c, 1.0 - smoothstep(0.35, 0.75, glass));
  #include <colorspace_fragment>
}`;

/** The room itself: the plate lifted by its depth map into a relief. */
function Room() {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: PLATE_VERT, fragmentShader: PLATE_FRAG, transparent: true,
    uniforms: {
      uMap: { value: loadTex('/art/room/room-shell-2560.webp') },
      uDepth: { value: loadTex('/art/room/scene-depth.png', false, true) },
      uGlass: { value: loadTex('/art/room/scene-depth.png', false) },
      uCam: { value: new THREE.Vector3(CX, CY, F) }, uPlate: { value: new THREE.Vector2(PLATE.w, PLATE.h) },
      uAB: { value: new THREE.Vector2(DEPTH.a, DEPTH.b) },
    },
  }), []);
  const geo = useMemo(() => new THREE.PlaneGeometry(1, 1, 512, 216), []);
  return <mesh geometry={geo} material={mat} frustumCulled={false} renderOrder={1} />;
}

/** A quad through four plate-pixel corners at a given distance. */
function quadAt(x0: number, y0: number, x1: number, y1: number, z: number) {
  const g = new THREE.BufferGeometry();
  const c = [dir(x0, y1), dir(x1, y1), dir(x1, y0), dir(x0, y0)].map((d) => d.multiplyScalar(z));
  g.setAttribute('position', new THREE.Float32BufferAttribute(c.flatMap((v) => [v.x, v.y, v.z]), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
}

/** The view through the window, far behind the glass so it slides against the frame as you look. */
function WindowView() {
  const geo = useMemo(() => {
    const [px, py] = WINDOW.pad;
    return quadAt(WINDOW.x0 - px, WINDOW.y0 - py, WINDOW.x1 + px, WINDOW.y1 + py, 14);
  }, []);
  const map = useMemo(() => loadTex('/art/room/window-view.webp'), []);
  return (
    <mesh geometry={geo} renderOrder={0}>
      <meshBasicMaterial map={map} toneMapped={false} />
    </mesh>
  );
}

const FIRE_FRAG = /* glsl */ `
uniform sampler2D uMap; uniform float uTime; uniform float uHue;
varying vec2 vUv;
// Hue rotation in YIQ, for the fire colour choice (only the flames change, the logs and stone don't).
vec3 hue(vec3 c, float a) {
  mat3 toY = mat3(0.299, 0.596, 0.211, 0.587, -0.274, -0.523, 0.114, -0.322, 0.312);
  mat3 toR = mat3(1.0, 1.0, 1.0, 0.956, -0.272, -1.106, 0.621, -0.647, 1.703);
  vec3 y = toY * c; float ca = cos(a), sa = sin(a);
  y.yz = vec2(y.y * ca - y.z * sa, y.y * sa + y.z * ca);
  return toR * y;
}
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main() {
  vec4 base = texture2D(uMap, vUv);
  // Flames rise and lick: only the bright, hot pixels move, more towards the tips.
  float hot = smoothstep(0.55, 0.85, dot(base.rgb, vec3(0.5, 0.4, 0.1)));
  float rise = smoothstep(0.15, 0.9, vUv.y);
  vec2 w = vec2(n(vec2(vUv.x * 9.0, vUv.y * 6.0 - uTime * 2.4)) - 0.5, n(vec2(vUv.x * 7.0 + 3.0, vUv.y * 5.0 - uTime * 3.1)) - 0.5);
  vec4 c = texture2D(uMap, vUv + w * vec2(0.035, 0.05) * hot * rise);
  float flick = 0.9 + 0.18 * n(vec2(uTime * 4.0, 1.7)) + 0.06 * n(vec2(uTime * 13.0, 5.1));
  float flame = smoothstep(0.35, 0.8, dot(c.rgb, vec3(0.5, 0.4, 0.1)));
  c.rgb *= mix(1.0, flick, flame);
  c.rgb = mix(c.rgb, max(hue(c.rgb, -uHue), 0.0), smoothstep(0.2, 0.6, flame) * step(0.001, abs(uHue)));
  gl_FragColor = c;
  #include <colorspace_fragment>
}`;

/** The fire: its own layer inside the firebox, flames moving on their own pixels only. */
function Fire({ light }: { light: React.RefObject<THREE.PointLight | null> }) {
  const geo = useMemo(() => quadAt(FIREBOX.x0, FIREBOX.y0, FIREBOX.x1, FIREBOX.y1, FIREBOX.z - 0.12), []);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: FIRE_FRAG, transparent: true, depthWrite: false,
    uniforms: { uMap: { value: loadTex('/art/room/fire.webp') }, uTime: { value: 0 }, uHue: { value: 0 } },
  }), []);
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    mat.uniforms.uTime!.value = t;
    const want = FIRE_HUE[useEnvironment.getState().fireColour];
    mat.uniforms.uHue!.value += (want - (mat.uniforms.uHue!.value as number)) * 0.08;
    if (light.current) light.current.intensity = 2.2 + 0.6 * Math.sin(t * 7.3) * Math.sin(t * 3.1);
  });
  return <mesh geometry={geo} material={mat} renderOrder={2} />;
}

/** Real books on the real shelves. The one under the pointer slides out towards the room. */
function Books({ hover }: { hover: React.MutableRefObject<THREE.Vector2 | null> }) {
  const books = useMemo<BookSpec[]>(() => makeBooks(COMPARTMENTS), []);
  const group = useRef<THREE.Group>(null);
  const pull = useRef(new Float32Array(books.length));
  // Each book's spine on the plate, for picking from the pointer.
  const rects = useMemo(() => books.map((b) => {
    const proj = (z: number, y: number) => [CX - F / -z, CY - (F * y) / -z] as const;
    const a = proj(b.z + b.t / 2, b.y - b.h / 2), c = proj(b.z - b.t / 2, b.y + b.h / 2);
    return { u0: Math.min(a[0], c[0]), u1: Math.max(a[0], c[0]), v0: Math.min(a[1], c[1]), v1: Math.max(a[1], c[1]) };
  }), [books]);
  useFrame((_, dt) => {
    const g = group.current; if (!g) return;
    const h = hover.current;
    const under = h ? rects.findIndex((r) => h.x >= r.u0 && h.x <= r.u1 && h.y >= r.v0 && h.y <= r.v1) : -1;
    books.forEach((b, i) => {
      let want = 0;
      if (under >= 0 && books[under]!.shelf === b.shelf) {
        const d = Math.abs(i - under);
        want = d === 0 ? 1 : d === 1 ? 0.15 : 0;
      }
      const prev = pull.current[i] ?? 0;
      const a = prev + (want - prev) * (1 - Math.exp(-dt * (want > prev ? 10 : 6)));
      pull.current[i] = a;
      const m = g.children[i]; if (!m) return;
      // Out towards the room (+X), tipped a touch at the top as a finger hooks it.
      m.position.set(b.x + a * b.d * 0.6, b.y + a * 0.004, b.z);
      m.rotation.set(0, 0, b.lean - a * 0.06);
    });
    document.body.style.cursor = under >= 0 || document.body.dataset.deskHover ? 'pointer' : '';
  });
  return (
    <group ref={group}>
      {books.map((b, i) => (
        <mesh key={i} material={b.materials} renderOrder={3}>
          <boxGeometry args={[b.d, b.h, b.t]} />
        </mesh>
      ))}
    </group>
  );
}

/** Off-axis camera: the view is a window (crop) onto the plate, panned by looking around, with a
 *  small real head movement on top for parallax. Never stretched: the crop keeps the screen's shape. */
function Rig({ look, crop, reduced, intro }: { look: React.MutableRefObject<Look>; crop: React.MutableRefObject<Crop>; reduced: boolean; intro?: React.MutableRefObject<IntroPose> }) {
  const { camera, size } = useThree();
  const cur = useRef({ px: 0, py: 0, hx: 0, hy: 0, zoom: 1 });
  useFrame((_, dt) => {
    const L = look.current, c = cur.current;
    const hovered = useNook.getState().hovered;
    const r = hovered && hovered !== 'settings' ? HOTSPOT_RECTS[hovered] : null;
    const toward = r ? masterToPlate((r[0] + r[2]) / 2, (r[1] + r[3]) / 2) : null;
    const k = reduced ? 1 : 1 - Math.exp(-dt * 2.6);
    const tpx = (reduced ? 0 : L.x * 110) + (toward ? (toward[0] - PLATE.w / 2) * 0.22 : 0);
    const tpy = (reduced ? 0 : -L.y * 50) + (toward ? (toward[1] - PLATE.h / 2) * 0.18 : 0);
    c.px += (tpx - c.px) * k; c.py += (tpy - c.py) * k;
    c.zoom += (L.zoom * (toward ? 1.08 : 1) - c.zoom) * k;
    c.hx += ((reduced ? 0 : L.x * 0.06) - c.hx) * k; c.hy += ((reduced ? 0 : L.y * 0.03) - c.hy) * k;

    // The entrance walk: standing further back and higher, then sitting. Walking back would show past
    // the plate's edges, so the view narrows in step (a dolly with a matching zoom), which keeps the
    // near walls in frame while the far wall still grows as you approach: real parallax.
    const I = intro?.current.active ? intro.current : null;
    const walk = I ? I.walk : 0, stand = I ? I.stand : 0;
    // While the room is still framed by the doorway its edges can't be seen, so the view starts wider
    // (more of the room through the door) and tightens as the doorway passes the screen's edges.
    const edge = Math.min(1, 0.4 + Math.max(0, WALK_BACK - walk) * 2.4);
    const zoom = c.zoom * (1 + (walk * 1.05 + stand * 2.5) * edge);
    const A = size.width / Math.max(1, size.height);
    let ch = PLATE.h / zoom, cw = ch * A;
    if (A > PLATE.w / PLATE.h) { cw = PLATE.w / zoom; ch = cw / A; }
    const ccx = Math.min(PLATE.w - cw / 2, Math.max(cw / 2, PLATE.w / 2 + c.px));
    const ccy = Math.min(PLATE.h - ch / 2, Math.max(ch / 2, PLATE.h / 2 + c.py));
    const cr = { x0: ccx - cw / 2, y0: ccy - ch / 2, x1: ccx + cw / 2, y1: ccy + ch / 2 };
    crop.current = cr;
    const n = 0.05;
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.set(c.hx, c.hy + stand, walk);
    cam.rotation.set(0, 0, 0);
    cam.updateMatrixWorld();
    cam.projectionMatrix.makePerspective(((cr.x0 - CX) / F) * n, ((cr.x1 - CX) / F) * n, ((CY - cr.y0) / F) * n, ((CY - cr.y1) / F) * n, n, 60);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  });
  return null;
}

export default function LayeredNook({ reduced, onOpen, onJournal, intro }: { reduced: boolean; intro?: React.MutableRefObject<IntroPose>; onOpen: (id: Exclude<HotspotId, 'settings' | 'journal'>) => void; onJournal: () => void; onGiveUp?: () => void }) {
  const look = useRef<Look>({ x: 0, y: 0, zoom: 1 });
  const crop = useRef<Crop>({ x0: 0, y0: 0, x1: PLATE.w, y1: PLATE.h });
  const hover = useRef<THREE.Vector2 | null>(null);
  const fireLight = useRef<THREE.PointLight>(null);
  const [ready, setReady] = useState(false);
  const chairs = useRef<HTMLDivElement>(null);
  const ndc = useRef<THREE.Vector2 | null>(null);
  const clicked = useRef(false);
  const gramHover = useRef(false);

  // The armchairs belong to the seated view: they rise into the corners as you sit at the end of the entrance.
  useEffect(() => {
    if (!intro) return;
    let raf = 0;
    const loop = () => {
      const I = intro.current;
      const k = I.active ? Math.max(0, Math.min(1, 1 - I.walk / 0.12)) : 1;
      if (chairs.current) { chairs.current.style.opacity = String(k); chairs.current.style.translate = `0 ${(1 - k) * 12}vh`; }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [intro]);

  useEffect(() => {
    const toPlate = (e: { clientX: number; clientY: number }) => {
      const c = crop.current;
      return new THREE.Vector2(c.x0 + (e.clientX / window.innerWidth) * (c.x1 - c.x0), c.y0 + (e.clientY / window.innerHeight) * (c.y1 - c.y0));
    };
    const onMove = (e: PointerEvent) => {
      look.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
      look.current.y = -(e.clientY / window.innerHeight - 0.5) * 2;
      hover.current = toPlate(e);
      ndc.current = new THREE.Vector2((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
      if (chairs.current && !reduced) chairs.current.style.transform = `translate3d(${-look.current.x * 22}px, ${look.current.y * 8}px, 0)`;
    };
    const onLeave = () => { hover.current = null; ndc.current = null; };
    const onWheel = (e: WheelEvent) => { look.current.zoom = Math.min(1.35, Math.max(1, look.current.zoom - e.deltaY * 0.0008)); };
    const onClick = (e: MouseEvent) => {
      if ((e.target as Element | null)?.closest('button, a, input, [role="dialog"], section, nav')) return;
      if (document.body.dataset.deskHover) { clicked.current = true; return; }
      if (gramHover.current) { onOpen('gramophone'); return; }
      const p = toPlate(e);
      if (p.x < 870 && p.y > 120 && p.y < 760) { onOpen('bookshelf'); return; }
      const t = touchAt(...plateToMaster(p.x, p.y));
      if (!t) return;
      if (t.kind === 'place') onOpen(t.id);
      else if (t.kind === 'journal') onJournal();
    };
    window.addEventListener('pointermove', onMove);
    document.addEventListener('pointerleave', onLeave);
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('click', onClick);
    return () => {
      window.removeEventListener('pointermove', onMove); document.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('wheel', onWheel); window.removeEventListener('click', onClick);
      document.body.style.cursor = '';
    };
  }, [onOpen, onJournal, reduced]);

  return (
    <div className="qw-layered" data-layered-nook data-ready={ready ? 'true' : 'false'} style={{ position: 'fixed', inset: 0, zIndex: 0, background: '#120a06' }}>
      <Canvas flat dpr={[1, 2]} resize={{ offsetSize: true }} camera={{ position: [0, 0, 0], near: 0.05, far: 60 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }} onCreated={() => setReady(true)} aria-hidden="true">
        <ambientLight intensity={0.75} color="#ffd2a6" />
        <directionalLight position={[2.5, 2.2, 0.5]} intensity={1.15} color="#ffc58a" />
        <pointLight ref={fireLight} position={dir(1980, 760).multiplyScalar(FIREBOX.z - 0.3).toArray()} intensity={2.5} distance={4} color="#ff9040" />
        <Rig look={look} crop={crop} reduced={reduced} intro={intro} />
        <WindowView />
        <Room />
        <Fire light={fireLight} />
        <Books hover={hover} />
        <Suspense fallback={null}><DeskObjects ndc={ndc} click={clicked} /></Suspense>
        <Suspense fallback={null}><RoomProps hover={hover} ndc={ndc} onGramophoneHover={gramHover} reduced={reduced} /></Suspense>
      </Canvas>
      {/* The armchairs belong to the viewer, not the room: they stay at the screen's lower corners
          on any screen shape and drift a little more than the room (the nearest layer). */}
      <div ref={chairs} aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', transition: 'transform 0.4s ease-out' }}>
        <img src="/art/room/armchair-left.webp" alt="" style={{ position: 'absolute', left: '-1vw', bottom: '-1vh', height: '17vh', width: 'auto' }} />
        <img src="/art/room/armchair-right.webp" alt="" style={{ position: 'absolute', right: '-1vw', bottom: '-1vh', height: '13.5vh', width: 'auto' }} />
      </div>
    </div>
  );
}
