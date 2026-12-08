import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useLoader, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { RoomManifest } from '../rooms';
import { Hotspot } from './Hotspot';
import type { Atmosphere } from './atmosphere';
import { useEnvironment } from '../../../state/environment';
import { DECOR_TITLES, useShelf } from '../../../state/shelf';
import { ShelfBooks } from '../shelf/ShelfBooks';
import { WindowView } from './WindowView';
import { RearWall, SeatShell, Spinner } from './RearWall';
import { surface, type SurfaceKind } from './surfaces';
import { TIERS, type TierSettings } from '../tiers';
import { SHELF, ease } from '../shelf/layout';
import { Prop } from './Prop';

/**
 * The Timeless Reading Nook, built procedurally from primitives and laid out after the owner's
 * refined master concept: bookcase left, writing desk centre (close to the armchair), tall window
 * on the far wall, fireplace and mantel right. The furniture and props are generated models
 * (`Prop`, public/models) fetched at runtime; each keeps its primitive version as the stand-in while it
 * loads, if it fails, and on the low detail level. The shell, books, window and fire stay procedural.
 */
const C = {
  floor: '#5a3a22', wall: '#5a3b26', panel: '#4c311f', trim: '#6b4529', ceiling: '#3b271a',
  oak: '#6a4426', oakDark: '#432a18', leather: '#5a2a1e', brass: '#c49a45', stone: '#6e655e',
  rug: '#5e1f28', rugBorder: '#c49a4a', shade: '#f0d7a0', curtain: '#1f4a32',
};
const H = 3.4; // ceiling height
const WIN = { x: 0.7, w: 1.8, y0: 0.55, y1: 2.95 }; // window opening in the back wall (z = -3)

const SHELVES = [0.14, 0.64, 1.14, 1.64, 2.14, 2.64];
const RESERVE = { y: SHELF.y, z: SHELF.reserve };

const SPINES = ['#3a1f24', '#2f3f5c', '#2d5a27', '#6b4a2b', '#1c1418', '#722F37', '#243a2e', '#4a3524', '#26323a', '#5a3a28', '#2b2238', '#8a6a3a', '#efe6d6'];

/** Which painted surface a shell colour gets: oak grain, floor planks or plaster; anything else stays plain. */
const SURFACE: Record<string, SurfaceKind> = {
  [C.oak]: 'wood', [C.oakDark]: 'wood', [C.trim]: 'wood', [C.panel]: 'wood', [C.floor]: 'planks',
  [C.wall]: 'wood', [C.ceiling]: 'plaster',
};

function Box({ args, position, color, rough = 0.85, metal = 0, rotation }: {
  args: [number, number, number]; position: [number, number, number]; color: string; rough?: number; metal?: number; rotation?: [number, number, number];
}) {
  const kind = SURFACE[color];
  if (kind) {
    return (
      <mesh position={position} rotation={rotation} material={surface(kind, color, kind === 'planks' ? 0.5 : rough, metal)} castShadow receiveShadow>
        <boxGeometry args={args} />
      </mesh>
    );
  }
  return (
    <mesh position={position} rotation={rotation} castShadow receiveShadow>
      <boxGeometry args={args} />
      <meshStandardMaterial color={color} roughness={rough} metalness={metal} />
    </mesh>
  );
}

/** The real Quillwalk quill mark, gilded. Used as the nook's crest. */
function Crest({ position, rotation, height = 0.32, disc = true }: { position: [number, number, number]; rotation?: [number, number, number]; height?: number; disc?: boolean }) {
  const tex = useLoader(THREE.TextureLoader, '/brand/quillwalk-icon-on-dark.png');
  tex.colorSpace = THREE.SRGBColorSpace;
  const w = height * (91 / 160);
  return (
    <group position={position} rotation={rotation}>
      {disc && (
        <>
          <mesh position={[0, 0, -0.012]}><circleGeometry args={[height * 0.68, 48]} /><meshStandardMaterial color={C.oakDark} roughness={0.6} /></mesh>
          <mesh position={[0, 0, -0.008]}><ringGeometry args={[height * 0.64, height * 0.7, 48]} /><meshStandardMaterial color={C.brass} metalness={0.85} roughness={0.3} /></mesh>
        </>
      )}
      <mesh>
        <planeGeometry args={[w, height]} />
        <meshStandardMaterial map={tex} color="#e8c36a" metalness={0.6} roughness={0.35} transparent alphaTest={0.1} emissive="#3a2508" />
      </mesh>
    </group>
  );
}

/**
 * The decorative volumes, instanced. Every one can be clicked: it tilts out of the shelf and the room
 * shows its (invented) title. Only the genre books on the eye-level shelf start a story.
 */
function Books({ x, z0, z1, shelves, reserve, reduced }: {
  x: number; z0: number; z1: number; shelves: number[]; reserve?: { y: number; z: [number, number] }; reduced: boolean;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const tilt = useRef(0);
  const shown = useRef<number | null>(null);
  const invalidate = useThree((s) => s.invalidate);
  const picked = useShelf((s) => (s.pulled?.kind === 'decor' ? s.pulled.index : null));
  const phase = useShelf((s) => s.phase);
  const items = useMemo(() => {
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const out: { pos: THREE.Vector3; scale: THREE.Vector3; tilt: number; color: string }[] = [];
    for (const y of shelves) {
      let z = z0 + 0.04;
      while (z < z1 - 0.06) {
        const w = 0.03 + rnd() * 0.035;
        const h = 0.26 + rnd() * 0.12;
        const d = 0.17 + rnd() * 0.05;
        if (reserve && Math.abs(y - reserve.y) < 0.01 && z + w > reserve.z[0] && z < reserve.z[1]) { z = reserve.z[1] + 0.004; continue; }
        if (rnd() < 0.06) { z += 0.08; continue; } // gaps between volumes
        const tilt = rnd() < 0.05 ? 0.25 : 0;
        out.push({ pos: new THREE.Vector3(x, y + h / 2, z + w / 2), scale: new THREE.Vector3(d, h, w), tilt, color: SPINES[Math.floor(rnd() * SPINES.length)]! });
        z += w + 0.004;
      }
    }
    return out;
  }, [x, z0, z1, shelves, reserve]);

  const o = useMemo(() => new THREE.Object3D(), []);
  const place = (i: number, amount: number) => {
    const b = items[i]; const m = ref.current; if (!b || !m) return;
    // Tilt about the bottom edge facing the room, and ease a little way out of the row.
    const a = -0.42 * amount;
    const px = b.pos.x + b.scale.x / 2; const py = b.pos.y - b.scale.y / 2;
    const dx = b.pos.x - px; const dy = b.pos.y - py;
    o.position.set(px + dx * Math.cos(a) - dy * Math.sin(a) + 0.07 * amount, py + dx * Math.sin(a) + dy * Math.cos(a), b.pos.z);
    o.scale.copy(b.scale); o.rotation.set(b.tilt * (1 - amount), 0, a); o.updateMatrix();
    m.setMatrixAt(i, o.matrix); m.instanceMatrix.needsUpdate = true;
  };

  useLayoutEffect(() => {
    const m = ref.current; if (!m) return;
    const col = new THREE.Color();
    items.forEach((b, i) => { place(i, 0); m.setColorAt(i, col.set(b.color)); });
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);

  useEffect(() => { invalidate(); }, [picked, phase, invalidate]);

  useFrame((_, dt) => {
    const want = picked !== null && phase !== 'in' ? 1 : 0;
    if (picked !== null) shown.current = picked;
    const i = shown.current;
    if (i === null) return;
    const pending = picked !== null && ((phase === 'out' && tilt.current === 1) || (phase === 'in' && tilt.current === 0));
    if (tilt.current === want && !pending) return;
    tilt.current = reduced ? want : want > tilt.current ? Math.min(1, tilt.current + dt / 0.6) : Math.max(0, tilt.current - dt / 0.6);
    place(i, ease(tilt.current));
    const shelf = useShelf.getState();
    if (picked !== null && shelf.phase === 'out' && tilt.current === 1) shelf.settle('inspect');
    else if (picked !== null && shelf.phase === 'in' && tilt.current === 0) { shelf.settle('idle'); shown.current = null; }
    invalidate();
  });

  const click = (e: ThreeEvent<MouseEvent>) => {
    if (e.instanceId === undefined || useShelf.getState().phase !== 'idle') return;
    useShelf.getState().pull({ kind: 'decor', index: e.instanceId, title: DECOR_TITLES[e.instanceId % DECOR_TITLES.length]! });
  };

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, items.length]} onClick={click}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial roughness={0.7} />
    </instancedMesh>
  );
}

/* ---------- Fire: layered shader flames with a flickering light ---------- */
const FLAME_FRAG = `
uniform float time; uniform float seed; varying vec2 vUv;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
void main(){
  vec2 uv = vUv; float t = time * 1.6 + seed * 10.0;
  float n = noise(vec2(uv.x * 4.0 + seed, uv.y * 3.0 - t)) * 0.6 + noise(vec2(uv.x * 9.0, uv.y * 7.0 - t * 1.7)) * 0.4;
  float width = (1.0 - uv.y) * 0.42 + 0.04;
  float d = abs(uv.x - 0.5 + (n - 0.5) * 0.25 * uv.y);
  float shape = smoothstep(width, width * 0.35, d) * smoothstep(1.0, 0.25, uv.y + n * 0.35) * smoothstep(0.0, 0.08, uv.y);
  vec3 col = mix(vec3(1.0, 0.32, 0.05), vec3(1.0, 0.82, 0.45), smoothstep(0.2, 0.9, shape));
  gl_FragColor = vec4(col * 1.4, shape);
}`;
const PLAIN_VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }';

function Flame({ position, scale, seed, animate }: { position: [number, number, number]; scale: [number, number]; seed: number; animate: boolean }) {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { time: { value: seed }, seed: { value: seed } },
    vertexShader: PLAIN_VERT, fragmentShader: FLAME_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
  }), [seed]);
  useFrame((_, dt) => { if (animate) mat.uniforms.time!.value += Math.min(dt, 0.05); });
  return <mesh position={position} material={mat}><planeGeometry args={scale} /></mesh>;
}

function Fire({ atmosphere, animate }: { atmosphere: Atmosphere; animate: boolean }) {
  const light = useRef<THREE.PointLight>(null);
  const embers = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const f = animate ? 0.82 + Math.sin(t * 7.3) * 0.07 + Math.sin(t * 13.1) * 0.05 + Math.sin(t * 2.1) * 0.05 : 1;
    if (light.current) light.current.intensity = atmosphere.fire * 2.6 * f;
    if (embers.current) embers.current.opacity = 0.7 + (f - 0.8) * 1.2;
  });
  // Local frame faces +z; rotated so the hearth faces into the room from the right wall.
  return (
    <group position={[2.8, 0, -1.0]} rotation={[0, -Math.PI / 2, 0]}>
      <pointLight ref={light} position={[0, 0.4, 0.45]} color="#ff8a3d" distance={7} decay={1.5} />
      <mesh position={[0, 0.1, 0.05]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.55, 0.22]} />
        <meshBasicMaterial ref={embers} color="#ff5a1a" transparent toneMapped={false} />
      </mesh>
      <Box args={[0.5, 0.07, 0.08]} position={[0, 0.1, 0.1]} color="#2a1a10" rotation={[0, 0.2, 0]} />
      <Box args={[0.45, 0.07, 0.08]} position={[0, 0.15, 0.05]} color="#33200f" rotation={[0, -0.3, 0]} />
      <Flame position={[-0.1, 0.33, 0.06]} scale={[0.32, 0.46]} seed={1.3} animate={animate} />
      <Flame position={[0.09, 0.36, 0.08]} scale={[0.36, 0.52]} seed={4.7} animate={animate} />
      <Flame position={[0, 0.3, 0.1]} scale={[0.5, 0.4]} seed={8.1} animate={animate} />
    </group>
  );
}

/* ---------- Window on the far wall, with curtains that open and close ---------- */
function Curtain({ side, animate }: { side: -1 | 1; animate: boolean }) {
  const closed = useEnvironment((s) => s.curtains === 'closed');
  const ref = useRef<THREE.Group>(null);
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, WIN.y1 - WIN.y0 + 0.6, 24, 1);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) + 0.5) * Math.PI * 7) * 0.035);
    g.computeVertexNormals();
    g.translate(0.5, 0, 0); // pivot on the outer edge
    return g;
  }, []);
  const open = 0.32; const shut = WIN.w / 2 + 0.3;
  useFrame((state, dt) => {
    const g = ref.current; if (!g) return;
    const target = closed ? shut : open;
    const k = animate ? 1 - Math.exp(-dt * 4) : 1;
    g.scale.x += (target - g.scale.x) * k;
    if (Math.abs(target - g.scale.x) > 0.002) state.invalidate();
  });
  const toggle = (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); useEnvironment.getState().setCurtains(closed ? 'open' : 'closed'); };
  const edge = WIN.x + side * (WIN.w / 2 + 0.3);
  return (
    <group ref={ref} position={[edge, (WIN.y0 + WIN.y1) / 2 + 0.15, -2.79]} scale={[closed ? shut : open, 1, 1]} rotation={[0, side === 1 ? Math.PI : 0, 0]}>
      <mesh geometry={geo} onClick={toggle} name="curtain">
        <meshStandardMaterial color={C.curtain} roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function Window({ atmosphere, animate, tier }: { atmosphere: Atmosphere; animate: boolean; tier: TierSettings }) {
  const weather = useEnvironment((s) => s.weather);
  const sky = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { top: { value: new THREE.Color() }, bottom: { value: new THREE.Color() }, flash: { value: 0 } },
    vertexShader: PLAIN_VERT,
    fragmentShader: 'uniform vec3 top; uniform vec3 bottom; uniform float flash; varying vec2 vUv; void main(){ vec3 c = mix(bottom, top, smoothstep(0.0, 1.0, vUv.y)); gl_FragColor = vec4(c + flash, 1.0); }',
    toneMapped: false,
  }), []);
  useLayoutEffect(() => {
    sky.uniforms.top!.value.set(atmosphere.skyTop);
    sky.uniforms.bottom!.value.set(atmosphere.skyBottom);
  }, [sky, atmosphere]);
  const cy = (WIN.y0 + WIN.y1) / 2; const wh = WIN.y1 - WIN.y0;
  return (
    <group>
      <mesh position={[WIN.x, cy + 0.3, -4.2]} name="sky" material={sky}><planeGeometry args={[6, 4.4]} /></mesh>
      <WindowView atmosphere={atmosphere} weather={weather} x={WIN.x} drift={animate && tier.clouds} />
      {/* frame, arch and mullions */}
      <Box args={[WIN.w + 0.16, 0.08, 0.14]} position={[WIN.x, WIN.y0, -2.95]} color={C.trim} />
      <Box args={[0.08, wh, 0.14]} position={[WIN.x - WIN.w / 2, cy, -2.95]} color={C.trim} />
      <Box args={[0.08, wh, 0.14]} position={[WIN.x + WIN.w / 2, cy, -2.95]} color={C.trim} />
      <mesh position={[WIN.x, WIN.y1, -2.95]}><torusGeometry args={[WIN.w / 2, 0.045, 8, 40, Math.PI]} /><meshStandardMaterial color={C.trim} /></mesh>
      <Box args={[0.04, wh + 0.85, 0.04]} position={[WIN.x, cy + 0.42, -2.96]} color={C.oakDark} />
      {[0.35, 0.55, 0.75, 1.0].map((f) => <Box key={f} args={[WIN.w, 0.035, 0.04]} position={[WIN.x, WIN.y0 + wh * f, -2.96]} color={C.oakDark} />)}
      <Box args={[WIN.w + 0.3, 0.06, 0.3]} position={[WIN.x, WIN.y0 - 0.02, -2.86]} color={C.oak} />
      {/* curtain rod and the two green curtains (click a curtain to draw it) */}
      <mesh position={[WIN.x, WIN.y1 + 0.55, -2.79]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.018, 0.018, WIN.w + 0.9, 10]} /><meshStandardMaterial color={C.brass} metalness={0.85} roughness={0.3} /></mesh>
      <Curtain side={-1} animate={animate} />
      <Curtain side={1} animate={animate} />
    </group>
  );
}

/* ---------- Lamps: dimmable; the desk lamp switches them on or off when clicked ---------- */
function Lamps({ atmosphere, animate, models }: { atmosphere: Atmosphere; animate: boolean; models: boolean }) {
  const level = useEnvironment((s) => s.lampLevel);
  const cur = useRef(level);
  const desk = useRef<THREE.PointLight>(null);
  const floor = useRef<THREE.PointLight>(null);
  const pendant = useRef<THREE.PointLight>(null);
  const sconces = useRef<THREE.PointLight>(null);
  const shades = useRef<THREE.MeshStandardMaterial[]>([]);
  useFrame((state, dt) => {
    cur.current += (level - cur.current) * (animate ? 1 - Math.exp(-dt * 6) : 1);
    const l = cur.current; const base = atmosphere.lamp;
    if (desk.current) desk.current.intensity = base * 2.0 * l;
    if (floor.current) floor.current.intensity = base * 2.2 * l;
    if (pendant.current) pendant.current.intensity = (0.5 + base * 0.6) * l;
    if (sconces.current) sconces.current.intensity = base * 1.2 * l;
    shades.current.forEach((m) => { m.emissiveIntensity = 0.05 + base * 0.7 * l; });
    if (Math.abs(level - cur.current) > 0.003) state.invalidate();
  });
  const shade = (i: number) => (m: THREE.MeshStandardMaterial | null) => { if (m) shades.current[i] = m; };
  const toggle = (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); useEnvironment.getState().toggleLamps(); };
  return (
    <group>
      <group position={[-0.62, 0.8, -0.1]} onClick={toggle} name="desk-lamp">
        <Prop name="desk-lamp" enabled={models} fit={{ height: 0.48 }} fallback={<>
          <mesh position={[0, 0.02, 0]}><cylinderGeometry args={[0.07, 0.08, 0.03, 20]} /><meshStandardMaterial color={C.brass} metalness={0.85} roughness={0.3} /></mesh>
          <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.012, 0.012, 0.36, 8]} /><meshStandardMaterial color={C.brass} metalness={0.85} roughness={0.3} /></mesh>
          <mesh position={[0, 0.4, 0]}><coneGeometry args={[0.11, 0.12, 24, 1, true]} /><meshStandardMaterial ref={shade(0)} color={C.shade} emissive={C.shade} side={THREE.DoubleSide} /></mesh>
        </>} />
        <pointLight ref={desk} position={[0, 0.32, 0]} color="#ffd08a" distance={5} decay={1.4} />
      </group>
      <group position={[-1.25, 0, 1.15]}>
        <mesh position={[0, 0.78, 0]}><cylinderGeometry args={[0.015, 0.015, 1.56, 8]} /><meshStandardMaterial color={C.brass} metalness={0.8} roughness={0.4} /></mesh>
        <mesh position={[0, 1.6, 0]}><coneGeometry args={[0.22, 0.25, 24, 1, true]} /><meshStandardMaterial ref={shade(1)} color={C.shade} emissive={C.shade} side={THREE.DoubleSide} /></mesh>
        <pointLight ref={floor} position={[0, 1.5, 0]} color="#ffd08a" distance={9} decay={1.3} />
      </group>
      <group position={[0, H - 0.75, -0.6]}>
        <mesh position={[0, 0.38, 0]}><cylinderGeometry args={[0.006, 0.006, 0.7, 6]} /><meshStandardMaterial color={C.brass} metalness={0.8} /></mesh>
        <mesh><sphereGeometry args={[0.16, 24, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} /><meshStandardMaterial ref={shade(2)} color="#f4e2b8" emissive="#f4d39a" side={THREE.DoubleSide} /></mesh>
        <pointLight ref={pendant} position={[0, -0.1, 0]} color="#f1c98a" distance={8} decay={1.3} />
      </group>
      {[-2.4, -1.1].map((x, i) => (
        <group key={x} position={[x, 1.95, -2.9]}>
          <Box args={[0.06, 0.12, 0.04]} position={[0, 0, 0]} color={C.brass} metal={0.8} rough={0.3} />
          <mesh position={[0, 0.1, 0.08]}><coneGeometry args={[0.06, 0.1, 16, 1, true]} /><meshStandardMaterial ref={shade(3 + i)} color={C.shade} emissive={C.shade} side={THREE.DoubleSide} /></mesh>
        </group>
      ))}
      <pointLight ref={sconces} position={[-1.75, 2.0, -2.6]} color="#ffcf87" distance={4} decay={1.5} />
    </group>
  );
}

export function Room({ room, atmosphere, animate, reduced = false, tier = TIERS.A }: { room: RoomManifest; atmosphere: Atmosphere; animate: boolean; reduced?: boolean; tier?: TierSettings }) {
  const hs = Object.fromEntries(room.hotspots.map((h) => [h.id, h]));
  const wl = WIN.x - WIN.w / 2; const wr = WIN.x + WIN.w / 2;
  const top = WIN.y1 + 0.9;

  return (
    <group>
      {/* Shell: floor, coffered ceiling, walls (back wall built around the window opening) */}
      {/* The room runs from the window wall (z = -3) to the wall behind the chair (z = 3.4). */}
      <Box args={[6.2, 0.05, 6.9]} position={[0, -0.025, 0.2]} color={C.floor} rough={0.55} />
      <Box args={[6.2, 0.05, 6.9]} position={[0, H, 0.2]} color={C.ceiling} />
      {[-2.2, -1.1, 0, 1.1, 2.2].map((x) => <Box key={`cx${x}`} args={[0.12, 0.14, 6.9]} position={[x, H - 0.08, 0.2]} color={C.oakDark} />)}
      {[-2.6, -1.4, -0.2, 1.0, 2.2, 3.2].map((z) => <Box key={`cz${z}`} args={[6.2, 0.14, 0.12]} position={[0, H - 0.08, z]} color={C.oakDark} />)}
      <Box args={[wl + 3.05, H, 0.1]} position={[(wl - 3.05) / 2, H / 2, -3]} color={C.wall} />
      <Box args={[3.05 - wr, H, 0.1]} position={[(wr + 3.05) / 2, H / 2, -3]} color={C.wall} />
      <Box args={[WIN.w, WIN.y0, 0.1]} position={[WIN.x, WIN.y0 / 2, -3]} color={C.wall} />
      <Box args={[WIN.w, H - top, 0.1]} position={[WIN.x, (H + top) / 2, -3]} color={C.wall} />
      {/* arch spandrels close the opening above the round head */}
      {[-1, 1].map((s) => <Box key={s} args={[0.45, 0.9, 0.1]} position={[WIN.x + s * (WIN.w / 2 - 0.2), WIN.y1 + 0.45 + 0.25, -3]} color={C.wall} rotation={[0, 0, s * 0.55]} />)}
      <Box args={[0.1, H, 6.9]} position={[-3.05, H / 2, 0.2]} color={C.wall} />
      <Box args={[0.1, H, 6.9]} position={[3.05, H / 2, 0.2]} color={C.wall} />
      {/* wainscot panelling */}
      <Box args={[wl + 3.0, 0.95, 0.04]} position={[(wl - 3.0) / 2, 0.475, -2.94]} color={C.panel} />
      <Box args={[3.0 - wr, 0.95, 0.04]} position={[(wr + 3.0) / 2, 0.475, -2.94]} color={C.panel} />
      <Box args={[0.04, 0.95, 6.9]} position={[2.98, 0.475, 0.2]} color={C.panel} />
      <Box args={[0.04, 0.95, 2.8]} position={[-2.98, 0.475, 2.0]} color={C.panel} />
      <Box args={[6.1, 0.06, 0.06]} position={[0, 0.98, -2.92]} color={C.trim} />
      {/* rug */}
      <mesh position={[0, 0.006, -0.3]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[3.4, 2.6]} /><meshStandardMaterial color={C.rug} roughness={1} /></mesh>
      <mesh position={[0, 0.005, -0.3]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[3.6, 2.8]} /><meshStandardMaterial color={C.rugBorder} roughness={1} /></mesh>

      {/* Bookcase (left wall), floor to near ceiling, with a library ladder */}
      <Hotspot def={hs.bookshelf!}>
        <group>
          <Box args={[0.4, 3.0, 3.3]} position={[-2.88, 1.5, -1.1]} color={C.oakDark} />
          {[0.12, 0.62, 1.12, 1.62, 2.12, 2.62, 2.98].map((y) => <Box key={y} args={[0.42, 0.04, 3.2]} position={[-2.7, y, -1.1]} color={C.oak} />)}
          {[-2.7, -1.63, -0.56, 0.5].map((z) => <Box key={z} args={[0.42, 3.0, 0.05]} position={[-2.7, 1.5, z]} color={C.oak} />)}
          <Books x={-2.72} z0={-2.68} z1={0.48} shelves={SHELVES} reserve={RESERVE} reduced={reduced} />
          <ShelfBooks pose={hs.bookshelf!.pose!} reduced={reduced} />
          <group position={[-2.35, 1.4, -0.2]} rotation={[0, 0, -0.18]}>
            <Prop name="library-ladder" enabled={tier.models} fit={{ size: [0.42, 2.9, 0.08] }} position={[0, -1.45, 0]} rotation={[0, Math.PI / 2, 0]} fallback={<>
              {[-0.18, 0.18].map((z) => <Box key={z} args={[0.04, 2.9, 0.04]} position={[0, 0, z]} color={C.oak} />)}
              {Array.from({ length: 9 }, (_, i) => <Box key={i} args={[0.03, 0.03, 0.36]} position={[0, -1.3 + i * 0.32, 0]} color={C.oak} />)}
            </>} />
          </group>
        </group>
      </Hotspot>

      {/* Decorated interior door (back wall, left) bearing the quill crest */}
      <group position={[-1.75, 0, -2.93]}>
        <Box args={[1.1, 2.4, 0.06]} position={[0, 1.2, 0]} color={C.trim} />
        <Box args={[0.92, 2.25, 0.05]} position={[0, 1.13, 0.03]} color="#5b3a21" />
        <Box args={[0.7, 0.75, 0.02]} position={[0, 0.55, 0.06]} color={C.panel} />
        <Box args={[0.7, 0.95, 0.02]} position={[0, 1.55, 0.06]} color={C.panel} />
        <mesh position={[0.36, 1.1, 0.08]}><sphereGeometry args={[0.03, 12, 12]} /><meshStandardMaterial color={C.brass} metalness={0.9} roughness={0.25} /></mesh>
        <Crest position={[0, 1.6, 0.075]} height={0.34} />
      </group>

      {/* Gramophone on a cabinet against the back wall */}
      <Hotspot def={hs.gramophone!}>
        <group position={[-0.8, 0, -2.72]}>
          <Box args={[0.62, 0.72, 0.4]} position={[0, 0.36, 0]} color={C.oak} rough={0.6} />
          <Box args={[0.66, 0.04, 0.44]} position={[0, 0.74, 0]} color={C.oakDark} />
          <Prop name="gramophone" enabled={tier.models} fit={{ height: 0.72 }} position={[0, 0.76, 0]} rotation={[0, 0.35, 0]} fallback={<>
            <Box args={[0.32, 0.12, 0.32]} position={[0, 0.82, 0]} color={C.oakDark} />
            <mesh position={[0, 0.885, 0]}><cylinderGeometry args={[0.12, 0.12, 0.01, 24]} /><meshStandardMaterial color="#111" roughness={0.3} /></mesh>
            <mesh position={[0.05, 1.18, -0.05]} rotation={[0.45, 0, -0.3]}><coneGeometry args={[0.14, 0.3, 24, 1, true]} /><meshStandardMaterial color={C.brass} metalness={0.85} roughness={0.3} side={THREE.DoubleSide} /></mesh>
          </>} />
        </group>
      </Hotspot>

      {/* Fern beside the window, and a desk globe on the sill */}
      <Prop name="fern-pot" enabled={tier.models} fit={{ height: 0.7 }} position={[-0.25, 0, -2.6]} fallback={
        <mesh position={[-0.25, 0.2, -2.6]}><sphereGeometry args={[0.18, 12, 12]} /><meshStandardMaterial color="#2d5a27" roughness={0.9} /></mesh>
      } />
      <Prop name="brass-globe" enabled={tier.models} fit={{ height: 0.42 }} position={[1.4, WIN.y0 + 0.01, -2.84]} rotation={[0, -0.5, 0]} fallback={
        <mesh position={[1.4, WIN.y0 + 0.17, -2.84]}><sphereGeometry args={[0.12, 20, 16]} /><meshStandardMaterial color="#b8955a" roughness={0.6} /></mesh>
      } />

      {/* Window (back wall) */}
      <Hotspot def={hs.window!}>
        <Window atmosphere={atmosphere} animate={animate} tier={tier} />
      </Hotspot>

      {/* Fireplace and chimney breast (right wall) with the Quillwalk crest */}
      <group position={[2.92, 0, -1.0]}>
        <Prop name="fireplace-surround" enabled={tier.models} fit={{ size: [1.7, 1.17, 0.34] }} position={[-0.02, 0, 0]} rotation={[0, -Math.PI / 2, 0]} envIntensity={0.2} fallback={<>
          <Box args={[0.3, 1.15, 1.7]} position={[0, 0.575, 0]} color={C.stone} rough={0.95} />
          <Box args={[0.32, 0.62, 0.8]} position={[-0.02, 0.31, 0]} color="#120c0a" />
        </>} />
        <Box args={[0.6, 0.04, 1.9]} position={[-0.2, 0.02, 0]} color={C.stone} rough={0.9} />
        <Box args={[0.12, 2.0, 1.4]} position={[0.05, 2.25, 0]} color={C.panel} />
        <Crest position={[-0.02, 2.25, 0]} rotation={[0, -Math.PI / 2, 0]} height={0.46} />
      </group>
      <Fire atmosphere={atmosphere} animate={animate && tier.flames} />
      <Hotspot def={hs.mantel!}>
        <group position={[2.74, 0, -1.0]}>
          <Box args={[0.38, 0.07, 2.0]} position={[0, 1.2, 0]} color={C.oak} />
          <Prop name="mantel-clock" enabled={tier.models} fit={{ height: 0.3 }} position={[0.02, 1.235, 0]} rotation={[0, -Math.PI / 2, 0]} fallback={
            <group position={[0.02, 1.38, 0]} rotation={[0, -Math.PI / 2, 0]}>
              <Box args={[0.22, 0.3, 0.1]} position={[0, 0, 0]} color={C.oakDark} />
              <mesh position={[0, 0.03, 0.055]}><circleGeometry args={[0.075, 32]} /><meshStandardMaterial color="#efe4cb" /></mesh>
              <mesh position={[0, 0.03, 0.058]}><ringGeometry args={[0.072, 0.082, 32]} /><meshStandardMaterial color={C.brass} metalness={0.8} roughness={0.35} /></mesh>
            </group>
          } />
          {/* campaign medals and a ship model: decorative heirlooms, not achievements */}
          {[-0.85, -0.75].map((z, i) => (
            <group key={z} position={[0.12, 1.42, z]} rotation={[0, -Math.PI / 2, 0]}>
              <Box args={[0.04, 0.09, 0.005]} position={[0, 0.05, 0]} color={i ? '#2f3f5c' : '#722F37'} />
              <mesh position={[0, -0.02, 0.004]}><circleGeometry args={[0.028, 24]} /><meshStandardMaterial color={C.brass} metalness={0.9} roughness={0.3} /></mesh>
            </group>
          ))}
          <Prop name="model-ship" enabled={tier.models} fit={{ height: 0.32 }} position={[0, 1.235, 0.55]} rotation={[0, Math.PI / 2 + 0.25, 0]} fallback={
            <group position={[0, 1.3, 0.62]}>
              <Box args={[0.08, 0.06, 0.3]} position={[0, 0, 0]} color={C.oakDark} />
              <Box args={[0.01, 0.2, 0.12]} position={[0, 0.13, 0.03]} color="#efe4cb" />
            </group>
          } />
          {[-0.95, 0.95].map((z) => (
            <group key={z} position={[0, 1.24, z]}>
              <Prop name="candlestick" enabled={tier.models} fit={{ height: 0.3 }} fallback={<>
                <mesh position={[0, 0.06, 0]}><cylinderGeometry args={[0.03, 0.035, 0.12, 12]} /><meshStandardMaterial color={C.brass} metalness={0.7} roughness={0.4} /></mesh>
                <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.018, 0.018, 0.16, 12]} /><meshStandardMaterial color="#efe4cb" /></mesh>
              </>} />
              <mesh position={[0, 0.31, 0]}><sphereGeometry args={[0.014, 8, 8]} /><meshBasicMaterial color="#ffd27a" toneMapped={false} /></mesh>
            </group>
          ))}
        </group>
      </Hotspot>
      {/* ceremonial spear and shield on the right wall */}
      <group position={[2.96, 2.0, 0.55]} rotation={[-0.35, 0, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.014, 0.014, 1.5, 10]} /><meshStandardMaterial color={C.oakDark} /></mesh>
        <mesh position={[0, 0, -0.82]} rotation={[-Math.PI / 2, 0, 0]}><coneGeometry args={[0.035, 0.18, 4]} /><meshStandardMaterial color="#9a9a9e" metalness={0.85} roughness={0.35} /></mesh>
      </group>
      <mesh position={[2.97, 1.7, 0.2]} rotation={[0, -Math.PI / 2, 0]}><circleGeometry args={[0.16, 6]} /><meshStandardMaterial color="#8a8c90" metalness={0.8} roughness={0.35} /></mesh>

      {/* Writing desk, close to the armchair, with the current book */}
      <Hotspot def={hs.desk!}>
        <group position={[0, 0, 0.05]}>
          <Prop name="writing-desk" enabled={tier.models} fit={{ size: [1.6, 0.8, 0.8] }} fallback={<>
            <Box args={[1.6, 0.06, 0.8]} position={[0, 0.77, 0]} color={C.oak} rough={0.5} />
            <Box args={[0.42, 0.7, 0.72]} position={[-0.58, 0.37, 0]} color={C.oakDark} />
            <Box args={[0.42, 0.7, 0.72]} position={[0.58, 0.37, 0]} color={C.oakDark} />
            {[0.15, 0.37, 0.59].flatMap((y) => [-0.58, 0.58].map((x) => (
              <mesh key={`${x}${y}`} position={[x, y, 0.37]}><boxGeometry args={[0.08, 0.015, 0.015]} /><meshStandardMaterial color={C.brass} metalness={0.85} roughness={0.3} /></mesh>
            )))}
          </>} />
          <group position={[0.05, 0.81, 0.02]} rotation={[0, 0.18, 0]}>
            <Box args={[0.26, 0.045, 0.34]} position={[0, 0, 0]} color="#5a2e22" />
            <Box args={[0.25, 0.035, 0.33]} position={[0.004, 0, 0]} color="#efe4cb" />
            <Crest position={[0, 0.024, 0]} rotation={[-Math.PI / 2, 0, 0]} height={0.16} disc={false} />
          </group>
          <Prop name="inkwell-quill" enabled={tier.models} fit={{ height: 0.26 }} position={[0.4, 0.8, -0.12]} rotation={[0, -0.4, 0]} fallback={<>
            <mesh position={[0.38, 0.84, -0.12]}><cylinderGeometry args={[0.035, 0.04, 0.07, 14]} /><meshStandardMaterial color="#1c1418" roughness={0.2} /></mesh>
            <mesh position={[0.4, 0.98, -0.12]} rotation={[0, 0, -0.35]}><coneGeometry args={[0.012, 0.26, 6]} /><meshStandardMaterial color="#efe6d6" roughness={0.8} /></mesh>
          </>} />
          <Prop name="hourglass" enabled={tier.models} fit={{ height: 0.22 }} position={[0.62, 0.8, 0.1]} fallback={
            <group position={[0.62, 0.8, 0.1]}>
              <mesh position={[0, 0.06, 0]}><cylinderGeometry args={[0.04, 0.008, 0.08, 14]} /><meshStandardMaterial color="#d9cfa8" transparent opacity={0.7} roughness={0.1} /></mesh>
              <mesh position={[0, 0.14, 0]}><cylinderGeometry args={[0.008, 0.04, 0.08, 14]} /><meshStandardMaterial color="#d9cfa8" transparent opacity={0.7} roughness={0.1} /></mesh>
            </group>
          } />
          <mesh position={[-0.3, 0.83, 0.15]}><cylinderGeometry args={[0.04, 0.032, 0.06, 16]} /><meshStandardMaterial color="#e9e2d2" roughness={0.4} /></mesh>
          {/* restrained futuristic device: a brass armillary with a teal core */}
          <Spinner animate={animate} position={[0.25, 0.8, -0.24]}>
            <Prop name="armillary-sphere" enabled={tier.models} fit={{ height: 0.36 }} fallback={
              <group position={[0.1, 0.2, 0.02]}>
                <mesh><sphereGeometry args={[0.05, 20, 20]} /><meshStandardMaterial color="#4FA8A8" emissive="#3D8B8B" emissiveIntensity={1.1} /></mesh>
                <mesh rotation={[1.2, 0.3, 0]}><torusGeometry args={[0.1, 0.005, 8, 48]} /><meshStandardMaterial color={C.brass} metalness={0.9} roughness={0.3} /></mesh>
                <mesh rotation={[0.3, 1.1, 0]}><torusGeometry args={[0.125, 0.005, 8, 48]} /><meshStandardMaterial color={C.brass} metalness={0.9} roughness={0.3} /></mesh>
                <mesh position={[0, -0.17, 0]}><cylinderGeometry args={[0.012, 0.05, 0.1, 12]} /><meshStandardMaterial color={C.brass} metalness={0.9} roughness={0.3} /></mesh>
              </group>
            } />
          </Spinner>
          {/* the teal core's glow, kept with either version */}
          <pointLight position={[0.25, 1.0, -0.24]} color="#3D8B8B" intensity={0.25} distance={0.8} decay={2} />
        </group>
      </Hotspot>

      <Lamps atmosphere={atmosphere} animate={animate} models={tier.models} />

      {/* The wall behind the chair: the seat swivels a full turn */}
      <RearWall lights={tier.shadows} />

      {/* Armchair arms and a burgundy throw in the foreground: the reader is seated */}
      <SeatShell>
      <Prop name="wingback-armchair" enabled={tier.models} fit={{ size: [1.5, 1.3, 1.05] }} position={[0, 0, 1.78]} rotation={[0, Math.PI, 0]} fallback={<>
        <Box args={[0.22, 0.2, 0.9]} position={[-0.62, 0.72, 1.75]} color={C.leather} rough={0.55} />
        <Box args={[0.22, 0.2, 0.9]} position={[0.62, 0.72, 1.75]} color={C.leather} rough={0.55} />
        {[-0.62, 0.62].map((x) => (
          <mesh key={x} position={[x, 0.83, 1.3]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.11, 0.11, 0.22, 16]} /><meshStandardMaterial color={C.leather} roughness={0.55} /></mesh>
        ))}
        <Box args={[0.05, 0.3, 0.5]} position={[-0.74, 0.7, 1.5]} color="#6a1e26" rough={1} rotation={[0, 0, 0.12]} />
      </>} />
      </SeatShell>

      {/* Reserved trophy anchors (empty in the prototype) */}
      {room.trophyAnchors.map((p, i) => <group key={i} position={p} name={`trophy-anchor-${i}`} />)}
    </group>
  );
}
