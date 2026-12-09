/**
 * The desk's objects as real 3D models (Meshy, see ASSET_PROVENANCE.md), standing on the desk top
 * of the plate. Each is its own thing: the armillary's rings turn, the hourglass turns over when
 * touched and its sand runs back, the lamp switches the room's lamps, the quill nods in its well.
 */
import { useGLTF } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { LAMP_COLOURS, useEnvironment } from '../../../state/environment';
import { DESK } from './scene';
import { dressHourglass } from './hourglass';

type Kind = 'lamp' | 'inkwell' | 'teacup' | 'hourglass' | 'books' | 'armillary';
const FILES: Record<Kind, string> = {
  lamp: '/models/room/desk-lamp.glb', inkwell: '/models/room/inkwell-quill.glb', teacup: '/models/room/teacup.glb',
  hourglass: '/models/room/hourglass.glb', books: '/models/room/book-stack.glb', armillary: '/models/room/armillary.glb',
};

/** Scales a model to stand `h` tall with its base on the origin, turned towards the viewer. */
export function useStanding(url: string, h: number) {
  const { scene } = useGLTF(url, false, true);
  return useMemo(() => {
    const root = scene.clone(true);
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    const k = h / Math.max(1e-6, size.y);
    root.scale.setScalar(k);
    const c = box.getCenter(new THREE.Vector3());
    root.position.set(-c.x * k, -box.min.y * k, -c.z * k);
    root.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const holder = new THREE.Group();
    holder.add(root);
    holder.userData.footprint = [size.x * k, size.z * k];
    return holder;
  }, [scene, h]);
}

/** A soft contact shadow: the dark where an object meets the desk (light can't reach under it). */
let blobTex: THREE.Texture | null = null;
function blob() {
  if (blobTex) return blobTex;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(0,0,0,0.85)'); r.addColorStop(0.45, 'rgba(0,0,0,0.5)'); r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  blobTex = new THREE.CanvasTexture(c);
  return blobTex;
}
export function ContactShadow({ w, d, opacity = 0.7 }: { w: number; d: number; opacity?: number }) {
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, 0.0012, 0]} renderOrder={2}>
      <planeGeometry args={[w * 1.45, d * 1.45]} />
      <meshBasicMaterial map={blob()} transparent depthWrite={false} opacity={opacity} color="#000" toneMapped={false} />
    </mesh>
  );
}

/** The desk lamp's light, shared by its shade's glow, the pool on the desk and the point light. */
const LAMP = { glow: { value: new THREE.Color(0, 0, 0) }, tint: { value: new THREE.Color(1, 1, 1) }, level: 0 };

/** Makes the lamp's shade glow with the bulb: only the pale cloth, not the brass, so the shade's own
 *  pixels (light, unsaturated) take the bulb's colour and brightness. */
function glowingShade(obj: THREE.Object3D) {
  obj.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || m.userData.shade) return;
    m.userData.shade = true;
    const mat = (m.material as THREE.MeshStandardMaterial).clone();
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uGlow = LAMP.glow;
      sh.uniforms.uTint = LAMP.tint;
      // The pale cloth takes the bulb's colour (a cream shade lit rose looks rose), then glows with it.
      // The glow is held below white so the colour still reads with the lamp turned right up.
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uGlow;\nuniform vec3 uTint;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          float lum = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
          float sat = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)) - min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b));
          float cloth = smoothstep(0.42, 0.68, lum) * (1.0 - smoothstep(0.16, 0.34, sat));
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * uTint, cloth * 0.85);`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          totalEmissiveRadiance += uGlow * cloth * (0.25 + 0.4 * diffuseColor.rgb);`);
    };
    m.material = mat;
  });
}

/** The lamp's light on the painted desk top: a soft pool in the bulb's colour, added over the plate. */
function LampPool() {
  const tex = useMemo(() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d')!;
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,0.9)'); r.addColorStop(0.35, 'rgba(255,255,255,0.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }, []);
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const halo = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(() => {
    if (mat.current) { mat.current.color.copy(LAMP.glow.value).multiplyScalar(0.5); }
    if (halo.current) { halo.current.color.copy(LAMP.glow.value).multiplyScalar(0.3); }
  });
  const l = DESK.lamp!;
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[l.x + 0.04, l.y + 0.002, l.z + 0.05]} renderOrder={2}>
        <planeGeometry args={[0.75, 0.5]} />
        <meshBasicMaterial ref={mat} map={tex} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      <mesh position={[l.x, l.y + l.h * 0.78, l.z + 0.03]} renderOrder={4}>
        <planeGeometry args={[0.42, 0.34]} />
        <meshBasicMaterial ref={halo} map={tex} transparent depthWrite={false} depthTest={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Item({ kind, act }: { kind: Kind; act: React.MutableRefObject<Partial<Record<Kind, number>>> }) {
  const at = DESK[kind]!;
  const obj = useStanding(FILES[kind], at.h);
  useMemo(() => { if (kind === 'lamp') glowingShade(obj); }, [kind, obj]);
  const sand = useMemo(() => (kind === 'hourglass' ? dressHourglass(obj) : null), [kind, obj]);
  const ref = useRef<THREE.Group>(null);
  const flip = useRef({ from: 0, to: 0, t: 1 });
  useFrame((_, dt) => {
    const g = ref.current; if (!g) return;
    const touched = act.current[kind];
    if (touched) {
      act.current[kind] = 0;
      if (kind === 'hourglass') flip.current = { from: g.rotation.z, to: g.rotation.z + Math.PI, t: 0 };
      if (kind === 'lamp') { const env = useEnvironment.getState(); env.setLampLevel(env.lampLevel > 0.05 ? 0 : 0.85); }
      if (kind === 'inkwell' || kind === 'teacup' || kind === 'books') flip.current = { from: 0, to: 0, t: 0 };
    }
    const f = flip.current;
    if (f.t < 1) {
      f.t = Math.min(1, f.t + dt / (kind === 'hourglass' ? 1.1 : 0.7));
      const e = f.t < 0.5 ? 4 * f.t ** 3 : 1 - (-2 * f.t + 2) ** 3 / 2;
      if (kind === 'hourglass') {
        // Lift, turn over about its middle, set down.
        g.rotation.z = f.from + (f.to - f.from) * e;
        // (The group's origin is the glass's middle, half its height above the desk.)
        g.position.y = at.y + at.h / 2 + Math.sin(Math.PI * f.t) * at.h * 0.35;
      } else {
        // A small nudge: lift and settle.
        g.rotation.z = Math.sin(Math.PI * f.t) * 0.08;
        g.position.y = at.y + Math.sin(Math.PI * f.t) * at.h * 0.06;
      }
    }
    sand?.(dt, g.rotation.z, false);
    if (kind === 'armillary') {
      const rings = g.getObjectByName('rings');
      if (rings) rings.rotation.y += dt * 0.35;
    }
  });
  // Hourglass turns about its centre, so offset the model down by half its height inside the pivot.
  const pivotY = kind === 'hourglass' ? at.h / 2 : 0;
  const [fw, fd] = (obj.userData.footprint as [number, number] | undefined) ?? [at.h, at.h];
  const turn = Math.atan2(-at.x, -at.z) * 0.5;
  return (
    <>
      <group position={[at.x, at.y, at.z]} rotation={[0, turn, 0]}><ContactShadow w={fw} d={fd} /></group>
      <group ref={ref} position={[at.x, at.y + pivotY, at.z]} rotation={[0, turn, 0]} userData={{ kind }}>
        <primitive object={obj} position={[0, -pivotY, 0]} />
      </group>
    </>
  );
}

/** Desk objects plus picking from the pointer (the room's UI sits over the canvas). */
export function DeskObjects({ ndc, click }: { ndc: React.MutableRefObject<THREE.Vector2 | null>; click: React.MutableRefObject<boolean> }) {
  const group = useRef<THREE.Group>(null);
  const act = useRef<Partial<Record<Kind, number>>>({});
  const { camera, raycaster } = useThree();
  const lampLight = useRef<THREE.PointLight>(null);
  const tint = useMemo(() => new THREE.Color(), []);
  const bulb = useMemo(() => new THREE.Color(LAMP_COLOURS.warm.hex), []);
  const box = useMemo(() => new THREE.Box3(), []);
  const hitPoint = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, dt) => {
    const env = useEnvironment.getState();
    const k = 1 - Math.exp(-dt * 5);
    LAMP.level += (env.lampLevel - LAMP.level) * k;
    tint.set((LAMP_COLOURS[env.lampColour] ?? LAMP_COLOURS.warm).hex);
    bulb.lerp(tint, k);
    LAMP.glow.value.copy(bulb).multiplyScalar(LAMP.level * 1.15);
    // The shade's cloth is tinted by the bulb only while it is lit; unlit, it is plain cream.
    LAMP.tint.value.setRGB(1, 1, 1).lerp(bulb, Math.min(1, LAMP.level * 1.4));
    if (lampLight.current) { lampLight.current.intensity = LAMP.level * 1.6; lampLight.current.color.copy(bulb); }
    if (!group.current || !ndc.current) return;
    raycaster.setFromCamera(ndc.current, camera);
    // Pick by each object's bounds (quantised meshes don't raycast reliably, and bounds are kinder
    // to small things like the teacup).
    let kind: Kind | null = null; let best = Infinity;
    for (const g of group.current.children) {
      const k = g.userData.kind as Kind | undefined; if (!k) continue;
      box.setFromObject(g).expandByScalar(0.01);
      const p = raycaster.ray.intersectBox(box, hitPoint);
      if (p) { const d = p.distanceTo(raycaster.ray.origin); if (d < best) { best = d; kind = k; } }
    }
    if (kind) document.body.dataset.deskHover = kind; else delete document.body.dataset.deskHover;
    if (click.current) { click.current = false; if (kind) act.current[kind] = 1; }
  });
  const l = DESK.lamp!;
  return (
    <group ref={group}>
      {(Object.keys(FILES) as Kind[]).map((k) => <Item key={k} kind={k} act={act} />)}
      <pointLight ref={lampLight} position={[l.x, l.y + l.h * 0.8, l.z]} intensity={1.4} distance={2.2} color="#ffd08a" />
      <LampPool />
    </group>
  );
}

for (const url of Object.values(FILES)) useGLTF.preload(url, false, true);
