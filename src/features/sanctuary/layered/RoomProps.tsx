/**
 * The room's larger things as real 3D models and cloth (Meshy, see ASSET_PROVENANCE.md):
 * - the rolling library ladder rides its brass rail along the bookcase, following the shelf section
 *   under the pointer (it never moves with the books);
 * - a walnut sideboard stands against the back wall between the door and the window (cut from the
 *   painted master the room was made from, so it carries the room's own light), with its mantel clock;
 * - the mantel shelf carries a compass clock, a brass globe and a framed map, cut from the same master;
 * - the gramophone stands on the sideboard; touching it opens the gramophone menu, and its horn turns
 *   a little while sound is on;
 * - the cast-iron grate and logs sit in the firebox with their own ember glow;
 * - velvet curtains hang either side of the window as cloth: folds, a slow sway, and they gather
 *   or draw across when the window menu's Curtains choice changes.
 */
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { FIRE_COLOURS, useEnvironment } from '../../../state/environment';
import { usePreferences } from '../../../state/preferences';
import { ContactShadow, useStanding } from './DeskObjects';
import { CAMERA, FIREBOX, WINDOW } from './scene';

const { cx: CX, cy: CY, f: F } = CAMERA;
const FLOOR = -0.61;
const dir = (u: number, v: number) => new THREE.Vector3((u - CX) / F, -(v - CY) / F, -1);
const ease = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));

// ── Ladder ───────────────────────────────────────────────────────────────────────────────────────
// A rolling library ladder: its wheels run on the floor in front of the lower cupboards and its hooks
// ride a brass rail along the bookcase face, as in the painting. The plate's floor is not quite level
// (it reads about 6 cm higher at the back than at the front), so the wheels follow the floor the plate
// shows, and the lean is worked out at every position so the hooks always sit on the rail.
const LADDER = {
  len: 1.17,        // wheels to the top of the hooks
  // The hook's slot, measured on the model: its centre sits at 97.4% of the height and 1.23% of the
  // height in front of the stiles' centreline, on the side the hooks curl toward.
  slotUp: 0.974, slotOut: 0.0123,
  // The bookcase meets the back wall at about 4.0 deep, so the ladder rolls no further than that.
  zNear: 2.35, zFar: 3.72,
  rail: { x: -0.968, y: 0.505, r: 0.0062, z0: -1.9, z1: -3.98 },
};
/** The floor's height under the ladder's wheels at distance z, read from the plate's depth. */
const floorAt = (z: number) => -0.627 + 0.0267 * (z - 2.35) + 0.002;
/** Lean the ladder from its wheels until the rail sits in its hooks' slots. */
function ladderPose(z: number) {
  const a = LADDER.slotUp * LADDER.len, b = LADDER.slotOut * LADDER.len;
  const R = Math.hypot(a, b), d = Math.atan2(b, a);
  const rise = LADDER.rail.y - floorAt(z);
  const lean = Math.acos(Math.min(1, rise / R)) - d;
  return { lean, footX: LADDER.rail.x + a * Math.sin(lean) + b * Math.cos(lean), footY: floorAt(z) };
}

function Ladder({ hover, reduced }: { hover: React.MutableRefObject<THREE.Vector2 | null>; reduced: boolean }) {
  const obj = useStanding('/models/room/rolling-ladder.glb', LADDER.len);
  const ref = useRef<THREE.Group>(null);
  const tilt = useRef<THREE.Group>(null);
  const z = useRef(3.1);
  const [fw, fd] = (obj.userData.footprint as [number, number] | undefined) ?? [0.26, 0.13];
  useFrame((_, dt) => {
    const g = ref.current; if (!g || !tilt.current) return;
    const p = hover.current;
    // The bookcase front is X = -1, so a plate column u on it lies at depth F / (CX - u).
    if (p && p.x < 870 && p.x > 40) {
      const want = Math.min(LADDER.zFar, Math.max(LADDER.zNear, F / (CX - p.x)));
      z.current = reduced ? want : ease(z.current, want, 1.6, dt);
    }
    const pose = ladderPose(z.current);
    g.position.set(pose.footX, pose.footY, -z.current);
    tilt.current.rotation.x = pose.lean;
  });
  return (
    <group ref={ref} position={[-0.72, floorAt(3.1), -3.1]}>
      {/* Turned so its hooks face the shelves, then leaned in from its wheels to the rail. */}
      <group rotation={[0, -Math.PI / 2, 0]}>
        <ContactShadow w={fw * 0.9} d={fd * 0.7} opacity={0.55} />
        <group ref={tilt}><primitive object={obj} /></group>
      </group>
    </group>
  );
}

/** The brass rail the ladder hangs from, along the bookcase face, held off it on three brackets. */
function LadderRail() {
  const { rail } = LADDER;
  const geo = useMemo(() => {
    const path = new THREE.LineCurve3(new THREE.Vector3(rail.x, rail.y, rail.z0), new THREE.Vector3(rail.x, rail.y, rail.z1));
    return new THREE.TubeGeometry(path, 1, rail.r, 12, false);
  }, [rail]);
  const brass = <meshStandardMaterial color="#b98a3e" metalness={0.85} roughness={0.35} />;
  const reach = 0.075; // from the rail back to the bookcase face
  return (
    <group>
      <mesh geometry={geo}>{brass}</mesh>
      {[rail.z0 + 0.12, (rail.z0 + rail.z1) / 2, rail.z1 + 0.04].map((z) => (
        <group key={z} position={[rail.x - reach / 2, rail.y, z]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.0042, 0.0042, reach, 8]} />{brass}
          </mesh>
          <mesh position={[-reach / 2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.012, 0.012, 0.006, 14]} />{brass}
          </mesh>
        </group>
      ))}
      {[rail.z0, rail.z1].map((z) => (
        <mesh key={z} position={[rail.x, rail.y, z]}><sphereGeometry args={[rail.r * 1.5, 12, 8]} />{brass}</mesh>
      ))}
    </group>
  );
}

// ── Sideboard ────────────────────────────────────────────────────────────────────────────────────
// Plate pixels of the cut-out (public/art/room/sideboard.webp, 498×470), standing a little proud of the
// back wall (the plate's wall there reads about 4.1 deep). Its top board's front edge is at plate v 544; the gramophone stands on that board.
export const SIDEBOARD = { x0: 1137.8, y0: 465, x1: 1386.7, y1: 700, z: 3.82, topV: 544 } as const;
const TOP_Y = -((SIDEBOARD.topV - CY) * SIDEBOARD.z) / F;

function Sideboard() {
  const map = useMemo(() => {
    const t = new THREE.TextureLoader().load('/art/room/sideboard.webp');
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  }, []);
  const geo = useMemo(() => {
    const { x0, y0, x1, y1, z } = SIDEBOARD;
    const c = [dir(x0, y1), dir(x1, y1), dir(x1, y0), dir(x0, y0)].map((d) => d.multiplyScalar(z));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(c.flatMap((v) => [v.x, v.y, v.z]), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    return g;
  }, []);
  return (
    <mesh geometry={geo} renderOrder={2}>
      <meshBasicMaterial map={map} transparent alphaTest={0.02} toneMapped={false} />
    </mesh>
  );
}

// ── Mantel things ────────────────────────────────────────────────────────────────────────────────
// Cut from the master's mantel (public/art/room/mantel-things.webp, master crop x 2900–3840, y 740–1010).
// The mantel runs along the receding right wall, so each thing stands at its own depth, just in front
// of the wall behind it (read from the plate's depth), and keeps its place as the view moves.
const MANTEL_CROP = { x: 2900, y: 740, w: 940, h: 270, drop: 8 } as const;
const MANTEL_THINGS: readonly { x0: number; y0: number; x1: number; y1: number; z: number }[] = [
  { x0: 106, y0: 134, x1: 212, y1: 224, z: 2.9 }, // compass clock
  { x0: 450, y0: 110, x1: 540, y1: 230, z: 2.28 },  // brass globe
  { x0: 655, y0: 32, x1: 880, y1: 241, z: 1.95 },  // framed map, leaning on the wall
];
const master = (cx: number, cy: number) => [(1.015873 * (MANTEL_CROP.x + cx) + 609.5) / 2, (MANTEL_CROP.y + cy + MANTEL_CROP.drop) / 2] as const;

function MantelThings() {
  const map = useMemo(() => {
    const t = new THREE.TextureLoader().load('/art/room/mantel-things.webp');
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  }, []);
  const geos = useMemo(() => MANTEL_THINGS.map(({ x0, y0, x1, y1, z }) => {
    const [u0, v0] = master(x0, y0), [u1, v1] = master(x1, y1);
    const c = [dir(u0, v1), dir(u1, v1), dir(u1, v0), dir(u0, v0)].map((d) => d.multiplyScalar(z));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(c.flatMap((v) => [v.x, v.y, v.z]), 3));
    const W = MANTEL_CROP.w, H = MANTEL_CROP.h;
    g.setAttribute('uv', new THREE.Float32BufferAttribute([x0 / W, 1 - y1 / H, x1 / W, 1 - y1 / H, x1 / W, 1 - y0 / H, x0 / W, 1 - y0 / H], 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    return g;
  }), []);
  return (
    <>
      {geos.map((g, i) => (
        <mesh key={i} geometry={g} renderOrder={2}>
          <meshBasicMaterial map={map} transparent alphaTest={0.02} toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}

// ── Gramophone ───────────────────────────────────────────────────────────────────────────────────
// On the sideboard's top, at its left end where the painting had a wireless set, set back from the edge.
export const GRAMOPHONE = { x: -0.06, z: -(SIDEBOARD.z + 0.08), h: 0.3, floor: TOP_Y, turn: 0.12 };

function Gramophone() {
  const obj = useStanding('/models/room/gramophone.glb', GRAMOPHONE.h);
  const ref = useRef<THREE.Group>(null);
  useFrame((s) => {
    const g = ref.current; if (!g) return;
    const on = usePreferences.getState().soundEnabled;
    g.rotation.y = GRAMOPHONE.turn + (on ? Math.sin(s.clock.elapsedTime * 0.6) * 0.015 : 0);
  });
  const [fw, fd] = (obj.userData.footprint as [number, number] | undefined) ?? [0.3, 0.25];
  // Brass that reads as brass: the generated horn is a near-mirror, which under point lights gives
  // black patches and hot streaks; a little roughness spreads the room's reflections over it.
  useMemo(() => obj.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    if (m && 'roughness' in m && !m.userData.tuned) {
      m.metalness = Math.min(m.metalness, 0.75); m.color.multiplyScalar(0.88); m.userData.tuned = true;
      // The texture's own roughness is near zero on the cabinet's varnish, which mirrors the window as
      // white streaks: hold every surface to at least a satin finish.
      m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = max(roughnessFactor, 0.42);`); };
    }
  }), [obj]);
  return (
    <group position={[GRAMOPHONE.x, GRAMOPHONE.floor, GRAMOPHONE.z]}>
      <group rotation={[0, GRAMOPHONE.turn, 0]}><ContactShadow w={fw} d={fd} opacity={0.7} /></group>
      <group ref={ref} userData={{ place: 'gramophone' }}><primitive object={obj} /></group>
    </group>
  );
}

// ── Grate ────────────────────────────────────────────────────────────────────────────────────────
function Grate() {
  const raw = useStanding('/models/room/fire-grate.glb', 0.1);
  // Cast iron, not brass: the generated texture reads gold under the fire's orange light.
  const obj = useMemo(() => {
    raw.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (m && 'color' in m && !m.userData.dimmed) { m.color.multiplyScalar(0.4); m.metalness = Math.min(m.metalness, 0.4); m.roughness = Math.max(m.roughness, 0.7); m.userData.dimmed = true; }
    });
    return raw;
  }, [raw]);
  const glow = useRef<THREE.PointLight>(null);
  const lit = useRef(1);
  const tint = useMemo(() => new THREE.Color(), []);
  const at = dir((FIREBOX.x0 + FIREBOX.x1) / 2 + 6, FIREBOX.y1 - 10).multiplyScalar(FIREBOX.z + 0.04);
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    const env = useEnvironment.getState();
    lit.current += ((env.fireOn ? 1 : 0.18) - lit.current) * 0.03;
    if (glow.current) {
      glow.current.intensity = lit.current * (0.9 + 0.35 * Math.sin(t * 5.1) * Math.sin(t * 2.3 + 1));
      glow.current.color.lerp(tint.set((FIRE_COLOURS[env.fireColour] ?? FIRE_COLOURS.natural).light), 0.08);
    }
  });
  return (
    <group position={[at.x, at.y, at.z]} rotation={[0, -0.25, 0]}>
      <primitive object={obj} />
      <pointLight ref={glow} position={[0, 0.06, 0.05]} intensity={1} distance={0.6} color="#ff6a20" />
    </group>
  );
}

// ── Curtains ─────────────────────────────────────────────────────────────────────────────────────
const CLOTH_VERT = /* glsl */ `
uniform float uTime, uGather, uSide, uSway;
varying vec2 vUv; varying float vShade;
void main() {
  vUv = uv;
  // u runs from the outer edge (0) to the leading edge (1). Gathering squeezes the cloth towards
  // the outer edge and deepens the folds; the hem swings a little more than the head.
  float u = uv.x, down = 1.0 - uv.y;
  float tie = exp(-pow((down - 0.6) / 0.14, 2.0));
  float span = mix(1.0, 0.3, uGather) * mix(1.0, 0.78, uGather * tie);
  vec3 p = position;
  p.x = uSide * (u * span) * ${'${W}'};
  float folds = sin(u * 6.2831 * 4.5 + down * 0.8);
  float depth = mix(0.018, 0.05, uGather);
  p.z = folds * depth + down * down * uSway * 0.03 * sin(uTime * 0.7 + u * 2.0);
  p.x += uSide * down * down * uSway * 0.01 * sin(uTime * 0.5);
  vShade = 0.62 + 0.38 * smoothstep(-1.0, 1.0, cos(u * 6.2831 * 4.5 + down * 0.8)) * (1.0 - 0.3 * uGather * (1.0 - tie));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const CLOTH_FRAG = /* glsl */ `
uniform sampler2D uMap; uniform float uLight;
varying vec2 vUv; varying float vShade;
void main() {
  vec3 c = texture2D(uMap, vUv * vec2(1.0, 2.0)).rgb;
  float hem = smoothstep(0.0, 0.015, vUv.y);
  c *= vShade * uLight * mix(0.6, 1.0, hem);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

/** Plate pixels from the window's glass to each curtain's outer edge (clear of the sideboard at 1387). */
const CURTAIN_MARGIN = 12;

function Curtain({ side, map }: { side: -1 | 1; map: THREE.Texture }) {
  const z = WINDOW.z - 0.35;
  // Hung from a rod above the arch, to the floor, each half as wide as the opening plus a margin. The
  // outer edges sit just outside the window's trim: any wider and the left one hangs through the sideboard.
  const top = dir(0, WINDOW.y0 - 30).multiplyScalar(z).y;
  const bottom = FLOOR + 0.005;
  const left = dir(WINDOW.x0 - CURTAIN_MARGIN, 0).multiplyScalar(z).x;
  const right = dir(WINDOW.x1 + CURTAIN_MARGIN, 0).multiplyScalar(z).x;
  const W = (right - left) / 2 + 0.02;
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: CLOTH_VERT.replace('${W}', W.toFixed(4)), fragmentShader: CLOTH_FRAG, side: THREE.DoubleSide,
    uniforms: { uMap: { value: map }, uTime: { value: 0 }, uGather: { value: 1 }, uSide: { value: -side }, uSway: { value: 1 }, uLight: { value: 1 } },
  }), [map, side, W]);
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, top - bottom, 96, 48);
    g.translate(0, -(top - bottom) / 2, 0);
    return g;
  }, [top, bottom]);
  useFrame((s, dt) => {
    const env = useEnvironment.getState();
    const u = mat.uniforms;
    u.uTime!.value = s.clock.elapsedTime;
    u.uGather!.value = ease(u.uGather!.value as number, env.curtains === 'closed' ? 0 : 1, 2.2, dt);
    u.uLight!.value = 0.55 + 0.5 * env.lampLevel;
  });
  // Each curtain hangs from its outer end of the rod.
  const x = side < 0 ? left : right;
  return <mesh geometry={geo} material={mat} position={[x, top, -z]} frustumCulled={false} renderOrder={3} />;
}

function Curtains() {
  const map = useMemo(() => {
    const t = new THREE.TextureLoader().load('/art/room/velvet-green.webp');
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
    return t;
  }, []);
  const z = WINDOW.z - 0.35;
  const y = dir(0, WINDOW.y0 - 30).multiplyScalar(z).y + 0.008;
  const l = dir(WINDOW.x0 - CURTAIN_MARGIN - 18, 0).multiplyScalar(z).x, r = dir(WINDOW.x1 + CURTAIN_MARGIN + 18, 0).multiplyScalar(z).x;
  const rod = useMemo(() => new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(l, y, -z), new THREE.Vector3(r, y, -z)), 1, 0.008, 8, false), [l, r, y, z]);
  return (
    <group>
      <mesh geometry={rod}><meshStandardMaterial color="#b8893e" metalness={0.9} roughness={0.35} /></mesh>
      <group position={[0, 0, 0]}>
        <Curtain side={-1} map={map} />
        <Curtain side={1} map={map} />
      </group>
    </group>
  );
}

/** Everything above, plus picking for the gramophone (bounds test, like the desk objects). */
export function RoomProps({ hover, ndc, onGramophoneHover, curtainPoint, reduced }: {
  hover: React.MutableRefObject<THREE.Vector2 | null>; ndc: React.MutableRefObject<THREE.Vector2 | null>;
  onGramophoneHover: React.MutableRefObject<boolean>; curtainPoint: React.MutableRefObject<THREE.Vector2 | null>; reduced: boolean;
}) {
  const gram = useRef<THREE.Group>(null);
  const { camera, raycaster } = useThree();
  const box = useMemo(() => new THREE.Box3(), []);
  const hit = useMemo(() => new THREE.Vector3(), []);
  const curtainPlane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 0, 1), WINDOW.z - 0.35), []);
  useFrame(() => {
    if (!gram.current || !ndc.current) { onGramophoneHover.current = false; curtainPoint.current = null; return; }
    raycaster.setFromCamera(ndc.current, camera);
    // Where the pointer meets the curtains' plane, as plate pixels at that depth (how they were laid out).
    const zc = WINDOW.z - 0.35;
    if (raycaster.ray.intersectPlane(curtainPlane, hit)) {
      curtainPoint.current = new THREE.Vector2(CAMERA.cx + (CAMERA.f * hit.x) / zc, CAMERA.cy - (CAMERA.f * hit.y) / zc);
    } else curtainPoint.current = null;
    box.setFromObject(gram.current);
    onGramophoneHover.current = !box.isEmpty() && raycaster.ray.intersectBox(box, hit) !== null;
  });
  return (
    <>
      <Ladder hover={hover} reduced={reduced} />
      <LadderRail />
      <Sideboard />
      <MantelThings />
      <group ref={gram}><Gramophone /></group>
      <Grate />
      <Curtains />
    </>
  );
}

for (const u of ['/models/room/rolling-ladder.glb', '/models/room/gramophone.glb', '/models/room/fire-grate.glb']) useGLTF.preload(u, false, true);
