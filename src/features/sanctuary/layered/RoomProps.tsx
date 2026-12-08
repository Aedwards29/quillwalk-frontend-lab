/**
 * The room's larger things as real 3D models and cloth (Meshy, see ASSET_PROVENANCE.md):
 * - the rolling library ladder rides its brass rail along the bookcase, following the shelf section
 *   under the pointer (it never moves with the books);
 * - the gramophone stands in the corner; touching it opens the gramophone menu, and its horn turns
 *   a little while sound is on;
 * - the cast-iron grate and logs sit in the firebox with their own ember glow;
 * - velvet curtains hang either side of the window as cloth: folds, a slow sway, and they gather
 *   or draw across when the window menu's Curtains choice changes.
 */
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useEnvironment } from '../../../state/environment';
import { usePreferences } from '../../../state/preferences';
import { useStanding } from './DeskObjects';
import { CAMERA, FIREBOX, WINDOW } from './scene';

const { cx: CX, cy: CY, f: F } = CAMERA;
const FLOOR = -0.61;
const dir = (u: number, v: number) => new THREE.Vector3((u - CX) / F, -(v - CY) / F, -1);
const ease = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));

// ── Ladder ───────────────────────────────────────────────────────────────────────────────────────
const LADDER = { h: 1.18, zNear: 2.35, zFar: 4.6, foot: -0.8 };

function Ladder({ hover, reduced }: { hover: React.MutableRefObject<THREE.Vector2 | null>; reduced: boolean }) {
  const obj = useStanding('/models/room/rolling-ladder.glb', LADDER.h);
  const ref = useRef<THREE.Group>(null);
  const z = useRef(3.1);
  useFrame((_, dt) => {
    const g = ref.current; if (!g) return;
    const p = hover.current;
    // The bookcase front is X = -1, so a plate column u on it lies at depth F / (CX - u).
    if (p && p.x < 870 && p.x > 40) {
      const want = Math.min(LADDER.zFar, Math.max(LADDER.zNear, F / (CX - p.x)));
      z.current = reduced ? want : ease(z.current, want, 1.6, dt);
    }
    g.position.z = -z.current;
    // Wheels roll: a faint rock while it moves.
    g.rotation.x = reduced ? 0 : Math.sin(performance.now() / 180) * Math.min(0.01, Math.abs(g.position.z + z.current) * 0.2);
  });
  return (
    <group ref={ref} position={[LADDER.foot, FLOOR, -3.1]}>
      {/* Leans in towards the shelves from its foot on the floor. */}
      <group rotation={[0, Math.PI / 2, 0]}>
        <group rotation={[-0.2, 0, 0]}><primitive object={obj} /></group>
      </group>
    </group>
  );
}

/** The brass rail the ladder hangs from, along the bookcase just under the cornice. */
function LadderRail() {
  const geo = useMemo(() => {
    const y = FLOOR + LADDER.h * Math.cos(0.2) + 0.01;
    const path = new THREE.LineCurve3(new THREE.Vector3(-0.97, y, -1.9), new THREE.Vector3(-0.97, y, -6.2));
    return new THREE.TubeGeometry(path, 1, 0.006, 8, false);
  }, []);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial color="#c99a45" metalness={0.9} roughness={0.3} />
    </mesh>
  );
}

// ── Gramophone ───────────────────────────────────────────────────────────────────────────────────
export const GRAMOPHONE = { x: 1.2, z: -2.08, h: 0.36 };

function Gramophone() {
  const obj = useStanding('/models/room/gramophone.glb', GRAMOPHONE.h);
  const ref = useRef<THREE.Group>(null);
  useFrame((s) => {
    const g = ref.current; if (!g) return;
    const on = usePreferences.getState().soundEnabled;
    g.rotation.y = -1.1 + (on ? Math.sin(s.clock.elapsedTime * 0.6) * 0.015 : 0);
  });
  return <group ref={ref} position={[GRAMOPHONE.x, FLOOR, GRAMOPHONE.z]} userData={{ place: 'gramophone' }}><primitive object={obj} /></group>;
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
  const at = dir((FIREBOX.x0 + FIREBOX.x1) / 2 + 6, FIREBOX.y1 - 10).multiplyScalar(FIREBOX.z + 0.04);
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    if (glow.current) glow.current.intensity = 0.9 + 0.35 * Math.sin(t * 5.1) * Math.sin(t * 2.3 + 1);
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
  float span = mix(1.0, 0.34, uGather) * mix(1.0, 0.75, uGather * tie);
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

function Curtain({ side, map }: { side: -1 | 1; map: THREE.Texture }) {
  const z = WINDOW.z - 0.35;
  // Hung from a rod above the arch, to the floor, each half as wide as the opening plus a margin.
  const top = dir(0, WINDOW.y0 - 30).multiplyScalar(z).y;
  const bottom = FLOOR + 0.005;
  const left = dir(WINDOW.x0 - 70, 0).multiplyScalar(z).x;
  const right = dir(WINDOW.x1 + 70, 0).multiplyScalar(z).x;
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
  const l = dir(WINDOW.x0 - 90, 0).multiplyScalar(z).x, r = dir(WINDOW.x1 + 90, 0).multiplyScalar(z).x;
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
export function RoomProps({ hover, ndc, onGramophoneHover, reduced }: {
  hover: React.MutableRefObject<THREE.Vector2 | null>; ndc: React.MutableRefObject<THREE.Vector2 | null>;
  onGramophoneHover: React.MutableRefObject<boolean>; reduced: boolean;
}) {
  const gram = useRef<THREE.Group>(null);
  const { camera, raycaster } = useThree();
  const box = useMemo(() => new THREE.Box3(), []);
  const hit = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    if (!gram.current || !ndc.current) { onGramophoneHover.current = false; return; }
    raycaster.setFromCamera(ndc.current, camera);
    box.setFromObject(gram.current);
    onGramophoneHover.current = !box.isEmpty() && raycaster.ray.intersectBox(box, hit) !== null;
  });
  return (
    <>
      <Ladder hover={hover} reduced={reduced} />
      <LadderRail />
      <group ref={gram}><Gramophone /></group>
      <Grate />
      <Curtains />
    </>
  );
}

for (const u of ['/models/room/rolling-ladder.glb', '/models/room/gramophone.glb', '/models/room/fire-grate.glb']) useGLTF.preload(u, false, true);
