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
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { useNook } from '../../../state/nook';
import type { HotspotId } from '../rooms';
import { CAMERA, COMPARTMENTS, DEPTH, FIREBOX, PLATE, WINDOW } from './scene';
import { makeBooks, type BookSpec } from './books';
import { BookNooks } from './BookNooks';
import { layoutNooks } from './nooks';
import { SPINE_TITLE } from '../../book/series';
import { useNavigate } from 'react-router';
import { DeskObjects } from './DeskObjects';
import { RoomProps } from './RoomProps';
import { WindowScene } from './WindowScene';
import { FIRE_COLOURS, useEnvironment } from '../../../state/environment';
import { WALL, shelfFrustum, shelfRig, toWorld } from '../shelf/shelfRig';
import type { IntroPose } from '../../entrance/EntranceOverlay';
import { WALK_BACK } from '../../entrance/shots';
import { DESK_LABELS, placeAt, type Target } from './targets';
import { LowPowerFrames, isSoftwareRenderer } from './lowPower';
import { msg, translate } from '../../../i18n';

const { cx: CX, cy: CY, f: F } = CAMERA;
/** The book nooks between the books (nooks.ts); the books leave each its stretch of shelf. */
const NOOK_LAYOUT = layoutNooks();

/** Plate pixel → direction from the camera (z = -1). */
const dir = (u: number, v: number) => new THREE.Vector3((u - CX) / F, -(v - CY) / F, -1);
/** Where each place is on the plate: the view leans a little towards one while its button is hovered. */
const PLACE_CENTRES = {
  bookshelf: [450, 450], desk: [1285, 800], mantel: [2010, 700], window: [(WINDOW.x0 + WINDOW.x1) / 2, (WINDOW.y0 + WINDOW.y1) / 2], gramophone: [1240, 520],
} as const;

/** Where you're looking: -1..1 each way. A mouse leans a little; touch drags the view across the whole
 *  room (`touch`), which narrow portrait screens need to see it all. */
type Look = { x: number; y: number; zoom: number; touch?: boolean };
type Crop = { x0: number; y0: number; x1: number; y1: number };

/** Loads in flight (plates, models, textures), counted from the moment this module runs, so the entrance
 *  can wait for a fully loaded room instead of stalling part-way through its move. */
const loads = { pending: 0, started: 0, lastChange: performance.now() };
{
  const m = THREE.DefaultLoadingManager;
  const start = m.itemStart.bind(m), end = m.itemEnd.bind(m);
  m.itemStart = (url: string) => { loads.pending++; loads.started++; loads.lastChange = performance.now(); start(url); };
  m.itemEnd = (url: string) => { loads.pending = Math.max(0, loads.pending - 1); loads.lastChange = performance.now(); end(url); };
}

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
// Where real objects stand on painted surfaces (the desk top, the floor the ladder rolls on). The
// depth map is an estimate, and where it reads the surface a few centimetres high it hides the objects'
// feet. There the relief is set back a little along each ray from the camera: the picture is exactly
// the same, but the painted surface can no longer cover what stands on it. Plate pixels: u0, v0, u1, v1.
const vec4 SINK = vec4(560.0, 640.0, 1800.0, 1080.0);
void main() {
  vUv = uv;
  vec2 px = vec2(uv.x, 1.0 - uv.y) * uPlate;
  // Dilate the near depth by a few pixels: an edge in front (the desk's end, a door frame) then rides
  // on its own depth and the stretch between depths falls on what is behind it, so edges stay straight.
  float d = 0.0;
  for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) {
    vec3 dd = texture2D(uDepth, uv + vec2(float(i), float(j)) * 2.0 / uPlate).rgb;
    d = max(d, (dd.r * 65280.0 + dd.g * 255.0) / 65535.0);
  }
  float z = 1.0 / max(uAB.x * d + uAB.y, 0.05);
  float sink = smoothstep(SINK.x, SINK.x + 40.0, px.x) * smoothstep(SINK.z, SINK.z - 40.0, px.x) * smoothstep(SINK.y, SINK.y + 30.0, px.y);
  z *= 1.0 + 0.045 * sink;
  vec3 p = vec3((px.x - uCam.x) / uCam.z, -(px.y - uCam.y) / uCam.z, -1.0) * z;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const PLATE_FRAG = /* glsl */ `
uniform sampler2D uMap; uniform sampler2D uGlass; uniform vec4 uCut; uniform float uWall;
varying vec2 vUv;
void main() {
  // Facing the bookshelf the left wall is drawn square on by WallLeft instead (above its floor line).
  if (uWall > 0.5) { vec2 q = vec2(vUv.x, 1.0 - vUv.y) * vec2(2560.0, 1080.0); if (q.x < 880.0 && q.y < 482.0 + 0.62 * (1230.0 - q.x)) discard; }
  // The window is drawn by WindowFrame, from the full-resolution painting.
  if (all(greaterThan(vUv, uCut.xy)) && all(lessThan(vUv, uCut.zw))) discard;
  vec3 c = texture2D(uMap, vUv).rgb;
  float glass = texture2D(uGlass, vUv).b;
  gl_FragColor = vec4(c, 1.0 - smoothstep(0.35, 0.75, glass));
  #include <colorspace_fragment>
}`;

/** The room itself: the plate lifted by its depth map into a relief. */
function Room({ coarse = false }: { coarse?: boolean }) {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: PLATE_VERT, fragmentShader: PLATE_FRAG, transparent: true,
    uniforms: {
      uMap: { value: loadTex('/art/room/room-shell-2560.webp') },
      uDepth: { value: loadTex('/art/room/scene-depth.png', false, true) },
      uGlass: { value: loadTex('/art/room/scene-depth.png', false) },
      uCam: { value: new THREE.Vector3(CX, CY, F) }, uPlate: { value: new THREE.Vector2(PLATE.w, PLATE.h) },
      uAB: { value: new THREE.Vector2(DEPTH.a, DEPTH.b) },
      uCut: { value: new THREE.Vector4(FRAME_UV.u0, FRAME_UV.v0, FRAME_UV.u1, FRAME_UV.v1) },
      uWall: { value: 0 },
    },
  }), []);
  useFrame(() => { mat.uniforms.uWall!.value = shelfRig.on && shelfRig.appear > 0.98 ? 1 : 0; });
  // Software rendering: a quarter of the relief's vertices each way (each runs 25 depth reads), which is
  // most of a frame's cost there. The window cut-out is in texture space, so it stays exact.
  const geo = useMemo(() => new THREE.PlaneGeometry(1, 1, coarse ? GRID.x / 4 : GRID.x, coarse ? GRID.y / 4 : GRID.y), [coarse]);
  return <mesh geometry={geo} material={mat} frustumCulled={false} renderOrder={1} />;
}

/** The left bookcase wall seen square on, faded in as the camera turns to the bookshelf. */
function WallLeft() {
  const map = useMemo(() => loadTex('/art/room/wall-left.webp'), []);
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(() => { const m = mat.current; if (!m) return; const a = shelfRig.on ? shelfRig.appear : 0; m.opacity = a * a * (3 - 2 * a); });
  const { z0, z1, y0, y1 } = WALL;
  return (
    <mesh position={[-1 + 0.004, (y0 + y1) / 2, (z0 + z1) / 2]} rotation={[0, Math.PI / 2, 0]} renderOrder={2} frustumCulled={false}>
      <planeGeometry args={[z1 - z0, y1 - y0]} />
      <meshBasicMaterial ref={mat} map={map} transparent opacity={0} toneMapped={false} depthWrite={false} />
    </mesh>
  );
}

/** The plate mesh's grid, and the window's rectangle on it in grid cells (each 2.5 plate px). The frame
 *  is cut from the full painting by scripts/make-window-frame.py (keep the rectangle in step). */
const GRID = { x: 1024, y: 432 } as const;
const FRAME_CELLS = { i0: 567, i1: 663, j0: 183, j1: 362 } as const;
const FRAME_UV = { u0: FRAME_CELLS.i0 / GRID.x, u1: FRAME_CELLS.i1 / GRID.x, v0: FRAME_CELLS.j0 / GRID.y, v1: FRAME_CELLS.j1 / GRID.y };
const FRAME_FRAG = /* glsl */ `
uniform sampler2D uMap; uniform vec4 uRect;
varying vec2 vUv;
void main() {
  gl_FragColor = texture2D(uMap, (vUv - uRect.xy) / (uRect.zw - uRect.xy));
  #include <colorspace_fragment>
}`;

/** The window frame at twice the plate's resolution, its glass cut clean (no rim of painted white
 *  where the bars meet the view). It rides the plate's own relief, on the same grid, so it meets the
 *  plate around it exactly. */
function WindowFrame({ coarse = false }: { coarse?: boolean }) {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: PLATE_VERT, fragmentShader: FRAME_FRAG, transparent: true,
    uniforms: {
      uMap: { value: loadTex('/art/room/window-frame.webp') },
      uDepth: { value: loadTex('/art/room/scene-depth.png', false, true) },
      uCam: { value: new THREE.Vector3(CX, CY, F) }, uPlate: { value: new THREE.Vector2(PLATE.w, PLATE.h) },
      uAB: { value: new THREE.Vector2(DEPTH.a, DEPTH.b) },
      uRect: { value: new THREE.Vector4(FRAME_UV.u0, FRAME_UV.v0, FRAME_UV.u1, FRAME_UV.v1) },
    },
  }), []);
  const geo = useMemo(() => {
    const q = coarse ? 4 : 1;
    const g = new THREE.PlaneGeometry(1, 1, Math.ceil((FRAME_CELLS.i1 - FRAME_CELLS.i0) / q), Math.ceil((FRAME_CELLS.j1 - FRAME_CELLS.j0) / q));
    const uv = g.getAttribute('uv') as THREE.BufferAttribute;
    for (let k = 0; k < uv.count; k++) {
      uv.setXY(k, FRAME_UV.u0 + uv.getX(k) * (FRAME_UV.u1 - FRAME_UV.u0), FRAME_UV.v0 + uv.getY(k) * (FRAME_UV.v1 - FRAME_UV.v0));
    }
    return g;
  }, [coarse]);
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

const FIRE_FRAG = /* glsl */ `
uniform sampler2D uMap; uniform float uTime; uniform float uHue; uniform float uOn;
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
  // A chosen colour takes the flames and, more gently, the warm light they throw on the back of the
  // firebox; the stone jambs at the sides keep their own colour.
  float inner = smoothstep(0.07, 0.15, vUv.x) * (1.0 - smoothstep(0.88, 0.95, vUv.x));
  float glow = smoothstep(0.12, 0.4, c.r - c.b) * 0.6;
  c.rgb = mix(c.rgb, max(hue(c.rgb, -uHue), 0.0), max(smoothstep(0.2, 0.6, flame), glow) * inner * step(0.001, abs(uHue)));
  // Put out: the flames go, the firebox falls dark, and the logs keep a slow glow of embers along the bottom.
  float out_ = 1.0 - uOn;
  float baseHot = smoothstep(0.3, 0.75, dot(base.rgb, vec3(0.5, 0.4, 0.1)));
  vec3 soot = base.rgb * vec3(0.16, 0.13, 0.12);
  float ember = baseHot * (1.0 - smoothstep(0.12, 0.42, vUv.y)) * (0.55 + 0.45 * n(vec2(vUv.x * 30.0, uTime * 0.7)));
  vec3 cold = soot + max(hue(vec3(0.9, 0.28, 0.05), -uHue), 0.0) * ember * 0.55;
  c.rgb = mix(c.rgb, cold, out_);
  gl_FragColor = c;
  #include <colorspace_fragment>
}`;

/** The fire: its own layer inside the firebox, flames moving on their own pixels only. */
function Fire({ light }: { light: React.RefObject<THREE.PointLight | null> }) {
  const geo = useMemo(() => quadAt(FIREBOX.x0, FIREBOX.y0, FIREBOX.x1, FIREBOX.y1, FIREBOX.z - 0.12), []);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: FIRE_FRAG, transparent: true, depthWrite: false, depthTest: false,
    uniforms: { uMap: { value: loadTex('/art/room/fire.webp') }, uTime: { value: 0 }, uHue: { value: 0 }, uOn: { value: 1 } },
  }), []);
  const tint = useMemo(() => new THREE.Color(), []);
  useFrame((s, dt) => {
    const t = s.clock.elapsedTime;
    const env = useEnvironment.getState();
    mat.uniforms.uTime!.value = t;
    const fc = FIRE_COLOURS[env.fireColour] ?? FIRE_COLOURS.natural;
    // Turn the colour wheel the short way round, at the same pace whatever the frame rate.
    const cur = mat.uniforms.uHue!.value as number;
    const d = ((((fc.hue - cur) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
    const next = cur + d * (1 - Math.exp(-dt * 3));
    mat.uniforms.uHue!.value = Math.abs(fc.hue) < 1e-6 && Math.abs(d) < 1e-3 ? 0 : ((((next + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
    // Lighting takes a moment to catch; putting it out dies down a little slower.
    const on = mat.uniforms.uOn!.value as number;
    const k = 1 - Math.exp(-dt * (env.fireOn ? 1.6 : 0.9));
    mat.uniforms.uOn!.value = on + ((env.fireOn ? 1 : 0) - on) * k;
    if (light.current) {
      light.current.intensity = (mat.uniforms.uOn!.value as number) * (2.2 + 0.6 * Math.sin(t * 7.3) * Math.sin(t * 3.1));
      light.current.color.lerp(tint.set(fc.light), 0.08);
    }
  });
  return <mesh geometry={geo} material={mat} renderOrder={2} />;
}

/** Real books on the real shelves. The one under the pointer slides out towards the room. */
function Books({ hover, underRef }: { hover: React.MutableRefObject<THREE.Vector2 | null>; underRef: React.MutableRefObject<number> }) {
  const books = useMemo<BookSpec[]>(() => makeBooks(COMPARTMENTS, NOOK_LAYOUT), []);
  const group = useRef<THREE.Group>(null);
  const pull = useRef(new Float32Array(books.length));
  // Each book's spine on the plate, for picking from the pointer.
  const rects = useMemo(() => books.map((b) => {
    const proj = (z: number, y: number) => [CX - F / -z, CY - (F * y) / -z] as const;
    const a = proj(b.z + b.span / 2, b.y - b.rise / 2), c = proj(b.z - b.span / 2, b.y + b.rise / 2);
    return { u0: Math.min(a[0], c[0]), u1: Math.max(a[0], c[0]), v0: Math.min(a[1], c[1]), v1: Math.max(a[1], c[1]) };
  }), [books]);
  useFrame((_, dt) => {
    const g = group.current; if (!g) return;
    const h = hover.current;
    const under = h ? rects.findIndex((r) => h.x >= r.u0 && h.x <= r.u1 && h.y >= r.v0 && h.y <= r.v1) : -1;
    underRef.current = under;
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
      m.rotation.set(b.tilt, 0, b.lean - a * 0.06);
    });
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

/** Works out what is under the pointer each frame (the room moves as you look, so this can't be done
 *  only on pointer moves), and shows it: the pointing cursor and a small label by the pointer. */
function PointerTarget({ hover, bookUnder, nookUnder, gramHover, curtainPoint, label, target }: {
  hover: React.MutableRefObject<THREE.Vector2 | null>; bookUnder: React.MutableRefObject<number>; nookUnder: React.MutableRefObject<number>;
  gramHover: React.MutableRefObject<boolean>; curtainPoint: React.MutableRefObject<THREE.Vector2 | null>; label: React.RefObject<HTMLDivElement | null>; target: React.MutableRefObject<Target | null>;
}) {
  useFrame(() => {
    const h = hover.current;
    const desk = document.body.dataset.deskHover;
    let t: Target | null = null;
    if (h) {
      if (desk) t = { kind: 'desk-object', label: translate(DESK_LABELS[desk] ?? msg('On the desk')) };
      else if (gramHover.current) t = { kind: 'place', id: 'gramophone', label: translate('The gramophone') };
      else if (nookUnder.current >= 0) { const n = NOOK_LAYOUT[nookUnder.current]!; t = { kind: 'nook', work: n.work, label: translate('Step into {title}', { title: SPINE_TITLE[n.work] ? translate(SPINE_TITLE[n.work]!) : translate('the story') }) }; }
      else if (bookUnder.current >= 0) t = { kind: 'book', label: translate('The bookshelf') };
      else { t = placeAt(h.x, h.y, useEnvironment.getState().curtains === 'closed', curtainPoint.current ?? h); if (t) t = { ...t, label: translate(t.label) }; }
    }
    target.current = t;
    document.body.style.cursor = t ? 'pointer' : '';
    const el = label.current;
    if (el) {
      if (t && el.textContent !== t.label) el.textContent = t.label;
      el.style.opacity = t ? '1' : '0';
    }
  });
  return null;
}

/** Off-axis camera: the view is a window (crop) onto the plate, panned by looking around, with a
 *  small real head movement on top for parallax. Never stretched: the crop keeps the screen's shape. */
/** Soft reflections for brass, glass and porcelain: a neutral studio room, dimmed and warmed by the
 *  lights, so metals read as metal instead of mirror-black with hot streaks. */
function Env({ cheap = false }: { cheap?: boolean }) {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    // Cheap (software rendering): the unblurred capture, which costs a fraction of the blur passes.
    const env = pm.fromScene(new RoomEnvironment(), cheap ? 0 : 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.32;
    return () => { scene.environment = null; env.dispose(); pm.dispose(); };
  }, [gl, scene, cheap]);
  return null;
}

function Rig({ look, crop, reduced, intro }: { look: React.MutableRefObject<Look>; crop: React.MutableRefObject<Crop>; reduced: boolean; intro?: React.MutableRefObject<IntroPose> }) {
  const { camera, size } = useThree();
  const cur = useRef({ px: 0, py: 0, hx: 0, hy: 0, zoom: 1 });
  useFrame((_, dt) => {
    const L = look.current, c = cur.current;
    const hovered = useNook.getState().hovered;
    const toward = hovered && hovered in PLACE_CENTRES ? PLACE_CENTRES[hovered as keyof typeof PLACE_CENTRES] : null;
    const k = 1 - Math.exp(-dt * (L.touch ? 9 : 2.6));
    const A = size.width / Math.max(1, size.height);
    // Touch: the full width of the room is in reach (a drag is the reader's own move, so it isn't
    // reduced motion's "movement on its own"). Mouse: a gentle lean.
    let bh = PLATE.h / L.zoom, bw = bh * A;
    if (A > PLATE.w / PLATE.h) { bw = PLATE.w / L.zoom; bh = bw / A; }
    const rx = L.touch ? Math.max(110, (PLATE.w - bw) / 2) : reduced ? 0 : 110;
    // A screen wider than the painting (an ultrawide, or a short window) sees only a band of the room's
    // height, so the lean alone can't reach the ceiling or the floor. There the pointer's height steers
    // the view over the whole height (pointer at the top edge: the cornice), with reduced motion too,
    // since it moves only as the reader moves the pointer.
    const slackY = (PLATE.h - bh) / 2;
    const ry = L.touch ? Math.max(50, slackY) : slackY > 50 ? slackY : reduced ? 0 : 50;
    const tpx = L.x * rx + (toward && !L.touch ? (toward[0] - PLATE.w / 2) * 0.22 : 0);
    const tpy = -L.y * ry + (toward && !L.touch ? (toward[1] - PLATE.h / 2) * 0.18 : 0);
    c.px += (tpx - c.px) * k; c.py += (tpy - c.py) * k;
    c.zoom += (L.zoom * (toward ? 1.08 : 1) - c.zoom) * k;
    c.hx += ((reduced ? 0 : L.x * 0.06) - c.hx) * k; c.hy += ((reduced ? 0 : L.y * 0.03) - c.hy) * k;

    // The entrance walk: standing further back and higher, then sitting. Walking back would show past
    // the plate's edges, so the view narrows in step (a dolly with a matching zoom), which keeps the
    // near walls in frame while the far wall still grows as you approach: real parallax.
    const I = intro?.current.active ? intro.current : null;
    // On a portrait phone the room is seen through a narrow slice, so the same walk would magnify the
    // painting's nearest parts (the lamp, the ceiling) until they tear: walk a shorter way there.
    const pf = A < 1 ? 0.4 : 1;
    const walk = I ? I.walk * pf : 0, stand = I ? I.stand * pf : 0;
    // While the room is still framed by the doorway its edges can't be seen, so the view starts wider
    // (more of the room through the door) and tightens as the doorway passes the screen's edges.
    const edge = Math.min(1, 0.4 + Math.max(0, WALK_BACK * pf - walk) * 2.4 / pf);
    const zoom = c.zoom * (1 + (walk * 1.05 + stand * 2.5) * edge);
    let ch = PLATE.h / zoom, cw = ch * A;
    if (A > PLATE.w / PLATE.h) { cw = PLATE.w / zoom; ch = cw / A; }
    const ccx = Math.min(PLATE.w - cw / 2, Math.max(cw / 2, PLATE.w / 2 + c.px));
    // Keep a little of the painting in reserve above and below when there is height to spare: the head's
    // small lift (hy) and the relief would otherwise show past the plate's top and bottom edges.
    const my = Math.min(30, Math.max(0, (PLATE.h - ch) / 2));
    const ccy = Math.min(PLATE.h - ch / 2 - my, Math.max(ch / 2 + my, PLATE.h / 2 + c.py));
    const cr = { x0: ccx - cw / 2, y0: ccy - ch / 2, x1: ccx + cw / 2, y1: ccy + ch / 2 };
    crop.current = cr;
    const n = 0.05;
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.set(c.hx, c.hy + stand, walk);
    cam.rotation.set(0, 0, 0);
    let fl = ((cr.x0 - CX) / F) * n, fr = ((cr.x1 - CX) / F) * n, ft = ((CY - cr.y0) / F) * n, fb = ((CY - cr.y1) / F) * n;
    // Facing the bookshelf: walk across the room and turn to the left wall, easing the frustum to the
    // shelf layer's own (the two canvases are one camera). Nothing stretches: it is a translation and a turn.
    const S = shelfRig;
    if (S.on && S.appear > 0) {
      const e = S.appear * S.appear * (3 - 2 * S.appear);
      const P = new THREE.Vector3(...toWorld(S.px, S.py, S.pz)), T = new THREE.Vector3(...toWorld(S.tx, S.ty, 0));
      const look = new THREE.Matrix4().lookAt(P, T, new THREE.Vector3(0, 1, 0));
      const q = new THREE.Quaternion().setFromRotationMatrix(look);
      cam.position.lerp(P, e);
      cam.quaternion.slerp(q, e);
      const f = shelfFrustum(size.width / Math.max(1, size.height), n);
      fl += (f.l - fl) * e; fr += (f.r - fr) * e; ft += (f.t - ft) * e; fb += (f.b - fb) * e;
    }
    cam.updateMatrixWorld();
    cam.projectionMatrix.makePerspective(fl, fr, ft, fb, n, 60);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  });
  return null;
}

export default function LayeredNook({ reduced, paused, onOpen, onJournal, intro, onLoaded }: { reduced: boolean; /** Not drawn while the front-on shelf is up. */ paused?: boolean; intro?: React.MutableRefObject<IntroPose>; onLoaded?: (progress: number, done: boolean) => void; onOpen: (id: Exclude<HotspotId, 'settings' | 'journal'>) => void; onJournal: () => void; onGiveUp?: () => void }) {
  const look = useRef<Look>({ x: 0, y: 0, zoom: 1 });
  const crop = useRef<Crop>({ x0: 0, y0: 0, x1: PLATE.w, y1: PLATE.h });
  const hover = useRef<THREE.Vector2 | null>(null);
  const fireLight = useRef<THREE.PointLight>(null);
  const [ready, setReady] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const onLoadedRef = useRef(onLoaded);
  onLoadedRef.current = onLoaded;
  // Fully loaded: the canvas is up, nothing has been loading for a moment, and a few frames have been
  // drawn (so shaders are compiled and textures are on the GPU before anything moves).
  useEffect(() => {
    if (!ready) return;
    const t0 = performance.now();
    let raf = 0; let frames = -1;
    const loop = () => {
      const now = performance.now();
      const settled = loads.pending === 0 && now - loads.lastChange > 350 && (loads.started > 0 || now - t0 > 1200);
      if (settled && frames < 0) frames = 0;
      if (frames >= 0) frames++;
      const p = loads.started ? (loads.started - loads.pending) / loads.started : 0;
      if (frames >= 4) { setLoaded(true); onLoadedRef.current?.(1, true); return; }
      onLoadedRef.current?.(Math.min(0.97, p), false);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [ready]);
  const lowPower = useMemo(isSoftwareRenderer, []);
  const chairs = useRef<HTMLDivElement>(null);
  const ndc = useRef<THREE.Vector2 | null>(null);
  const clicked = useRef(false);
  const gramHover = useRef(false);
  const curtainPoint = useRef<THREE.Vector2 | null>(null);
  const bookUnder = useRef(-1);
  const nookUnder = useRef(-1);
  const navigate = useNavigate();
  const tip = useRef<HTMLDivElement>(null);
  const target = useRef<Target | null>(null);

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
    // Touch: drag the room under your finger. A drag is not a tap, so it doesn't open anything.
    let drag: { x: number; y: number; lx: number; ly: number; moved: boolean } | null = null;
    let suppressClick = false;
    const overUiEl = (e: Event) => !!(e.target as Element | null)?.closest?.('button, a, input, [role="dialog"], section, nav, header');
    const onDown = (e: PointerEvent) => {
      if (shelfRig.on) return;
      if (e.pointerType === 'mouse' || overUiEl(e)) return;
      if (!look.current.touch) { look.current.touch = true; look.current.x = 0; look.current.y = 0; }
      drag = { x: e.clientX, y: e.clientY, lx: look.current.x, ly: look.current.y, moved: false };
      suppressClick = false;
    };
    const onUp = () => { if (drag?.moved) suppressClick = true; drag = null; };
    const onMove = (e: PointerEvent) => {
      if (shelfRig.on) { hover.current = null; ndc.current = null; return; }
      if (e.pointerType !== 'mouse') {
        if (!drag) return;
        const c = crop.current, cw = c.x1 - c.x0, ch = c.y1 - c.y0;
        const A = window.innerWidth / Math.max(1, window.innerHeight);
        let bh = PLATE.h / look.current.zoom, bw = bh * A;
        if (A > PLATE.w / PLATE.h) { bw = PLATE.w / look.current.zoom; bh = bw / A; }
        const rx = Math.max(110, (PLATE.w - bw) / 2), ry = Math.max(50, (PLATE.h - bh) / 2);
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (Math.hypot(dx, dy) > 8) drag.moved = true;
        look.current.x = Math.max(-1, Math.min(1, drag.lx - (dx * cw) / window.innerWidth / rx));
        look.current.y = Math.max(-1, Math.min(1, drag.ly - (dy * ch) / window.innerHeight / ry));
        return;
      }
      look.current.touch = false;
      look.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
      look.current.y = -(e.clientY / window.innerHeight - 0.5) * 2;
      const overUi = !!(e.target as Element | null)?.closest?.('button, a, input, [role="dialog"], section, nav, header');
      hover.current = overUi ? null : toPlate(e);
      if (tip.current) tip.current.style.transform = `translate(${e.clientX + 16}px, ${e.clientY + 18}px)`;
      ndc.current = new THREE.Vector2((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
      if (chairs.current && !reduced) chairs.current.style.transform = `translate3d(${-look.current.x * 22}px, ${look.current.y * 8}px, 0)`;
    };
    const onLeave = () => { hover.current = null; ndc.current = null; };
    const onWheel = (e: WheelEvent) => { if (shelfRig.on) return; look.current.zoom = Math.min(1.35, Math.max(1, look.current.zoom - e.deltaY * 0.0008)); };
    const onClick = (e: MouseEvent) => {
      if (shelfRig.on) return;
      if ((e.target as Element | null)?.closest('button, a, input, [role="dialog"], section, nav')) return;
      if (suppressClick) { suppressClick = false; return; }
      // Act on exactly what the label shows: what you see is what you click. A tap (or a click before the
      // next frame) has not been looked at yet, so point there first and act once the frame has caught up.
      hover.current = toPlate(e);
      ndc.current = new THREE.Vector2((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
      requestAnimationFrame(() => requestAnimationFrame(() => act()));
    };
    const act = () => {
      const t = target.current;
      if (!t) return;
      if (t.kind === 'desk-object') { if (document.body.dataset.deskHover === 'books') onJournal(); else clicked.current = true; return; }
      if (t.kind === 'curtains') { const env = useEnvironment.getState(); env.setCurtains(env.curtains === 'closed' ? 'open' : 'closed'); return; }
      if (t.kind === 'book') { onOpen('bookshelf'); return; }
      if (t.kind === 'nook') { navigate(`/book/${t.work}`); return; }
      onOpen(t.id);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    document.addEventListener('pointerleave', onLeave);
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('click', onClick);
    return () => {
      window.removeEventListener('pointermove', onMove); document.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('pointerdown', onDown); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('wheel', onWheel); window.removeEventListener('click', onClick);
      document.body.style.cursor = '';
    };
  }, [onOpen, onJournal, reduced, navigate]);

  return (
    <div className="qw-layered" data-layered-nook data-ready={ready ? 'true' : 'false'} data-loaded={loaded ? 'true' : 'false'} data-low-power={lowPower ? 'true' : undefined} style={{ position: 'fixed', inset: 0, zIndex: 0, background: '#120a06', touchAction: 'pinch-zoom' }}>
      <Canvas flat dpr={lowPower ? 0.5 : [1, 2]} frameloop={paused ? 'never' : lowPower ? 'demand' : 'always'} resize={{ offsetSize: true }} camera={{ position: [0, 0, 0], near: 0.05, far: 60 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }} onCreated={() => setReady(true)} aria-hidden="true">
        <ambientLight intensity={0.75} color="#ffd2a6" />
        <directionalLight position={[2.5, 2.2, 0.5]} intensity={1.15} color="#ffc58a" />
        <pointLight ref={fireLight} position={dir(1980, 760).multiplyScalar(FIREBOX.z - 0.3).toArray()} intensity={2.5} distance={4} color="#ff9040" />
        {lowPower && <LowPowerFrames intro={intro} />}
        <Env cheap={lowPower} />
        <Rig look={look} crop={crop} reduced={reduced} intro={intro} />
        <WindowScene still={reduced} />
        <Room coarse={lowPower} />
        <WallLeft />
        <WindowFrame coarse={lowPower} />
        <Fire light={fireLight} />
        <Books hover={hover} underRef={bookUnder} />
        <BookNooks nooks={NOOK_LAYOUT} hover={hover} underRef={nookUnder} still={reduced} />
        <PointerTarget hover={hover} bookUnder={bookUnder} nookUnder={nookUnder} gramHover={gramHover} curtainPoint={curtainPoint} label={tip} target={target} />
        <Suspense fallback={null}><DeskObjects ndc={ndc} click={clicked} /></Suspense>
        <Suspense fallback={null}><RoomProps hover={hover} ndc={ndc} onGramophoneHover={gramHover} curtainPoint={curtainPoint} reduced={reduced} /></Suspense>
      </Canvas>
      {/* The armchairs belong to the viewer, not the room: they stay at the screen's lower corners
          on any screen shape and drift a little more than the room (the nearest layer). */}
      <div ref={tip} aria-hidden="true" className="qw-room-tip" style={{ position: 'fixed', left: 0, top: 0, zIndex: 30, pointerEvents: 'none', opacity: 0, transition: 'opacity 0.15s',
        padding: '0.3rem 0.7rem', borderRadius: 999, background: 'rgb(15 10 20 / 0.82)', border: '1px solid rgb(212 168 75 / 0.6)', color: '#f4e8d0',
        fontFamily: 'var(--font-display)', fontSize: '0.95rem', whiteSpace: 'nowrap', boxShadow: '0 4px 14px rgb(0 0 0 / 0.5)' }} />
      <div ref={chairs} aria-hidden="true" className="qw-armchairs" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', transition: 'transform 0.4s ease-out' }}>
        {/* Trimmed to the arm itself (scripts/clean-armchairs.py), so each sits whole in its corner. The
            bottom edge is where the painting ends: it stays below the screen's edge as the arms drift. On a very
            short, wide window they keep a size that still reads as an armchair, up to about a quarter of the height. */}
        <img src="/art/room/armchair-left.webp" alt="" style={{ position: 'absolute', left: 22, bottom: -10, height: 'max(13.3vh, min(28vh, 4vw))', width: 'auto' }} />
        <img src="/art/room/armchair-right.webp" alt="" style={{ position: 'absolute', right: 22, bottom: -10, height: 'max(9.8vh, min(21vh, 3vw))', width: 'auto' }} />
      </div>
    </div>
  );
}
