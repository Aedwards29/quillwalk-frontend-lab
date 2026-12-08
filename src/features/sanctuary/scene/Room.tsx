import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { RoomManifest } from '../rooms';
import { Hotspot } from './Hotspot';
import type { Atmosphere } from './atmosphere';

/**
 * The Timeless Reading Nook, built procedurally from primitives (blockout for Milestone 2).
 * No external models or textures are loaded, so there is nothing to license. Final art replaces
 * these meshes object by object; hotspot ids and positions come from the room manifest.
 */
const C = {
  floor: '#4e3220', wall: '#4a3a44', wainscot: '#4e3220', trim: '#5a3a24', ceiling: '#2e2428',
  oak: '#5b3a22', oakDark: '#3e2716', leather: '#5a2a1e', brass: '#b8913e', stone: '#5c5450',
  rug: '#5e1f28', rugBorder: '#c49a4a', shade: '#e9cf9a', iron: '#2a2624',
};

const SPINES = ['#3a1f24', '#2f3f5c', '#2d5a27', '#6b4a2b', '#1c1418', '#722F37', '#243a2e', '#4a3524', '#26323a', '#5a3a28', '#2b2238', '#8a6a3a', '#efe6d6'];

function Box({ args, position, color, rough = 0.85, metal = 0, rotation }: {
  args: [number, number, number]; position: [number, number, number]; color: string; rough?: number; metal?: number; rotation?: [number, number, number];
}) {
  return (
    <mesh position={position} rotation={rotation}>
      <boxGeometry args={args} />
      <meshStandardMaterial color={color} roughness={rough} metalness={metal} />
    </mesh>
  );
}

function Books({ x, z0, z1, shelves }: { x: number; z0: number; z1: number; shelves: number[] }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const items = useMemo(() => {
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const out: { pos: THREE.Vector3; scale: THREE.Vector3; tilt: number; color: string }[] = [];
    for (const y of shelves) {
      let z = z0 + 0.04;
      while (z < z1 - 0.06) {
        const w = 0.03 + rnd() * 0.035;
        const h = 0.24 + rnd() * 0.12;
        const d = 0.17 + rnd() * 0.05;
        if (rnd() < 0.06) { z += 0.08; continue; } // gaps
        const tilt = rnd() < 0.05 ? 0.25 : 0;
        out.push({ pos: new THREE.Vector3(x, y + h / 2, z + w / 2), scale: new THREE.Vector3(d, h, w), tilt, color: SPINES[Math.floor(rnd() * SPINES.length)]! });
        z += w + 0.004;
      }
    }
    return out;
  }, [x, z0, z1, shelves]);

  useLayoutEffect(() => {
    const m = ref.current; if (!m) return;
    const o = new THREE.Object3D(); const col = new THREE.Color();
    items.forEach((b, i) => {
      o.position.copy(b.pos); o.scale.copy(b.scale); o.rotation.set(b.tilt, 0, 0); o.updateMatrix();
      m.setMatrixAt(i, o.matrix); m.setColorAt(i, col.set(b.color));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [items]);

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, items.length]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial roughness={0.7} />
    </instancedMesh>
  );
}

function Fire({ atmosphere, animate }: { atmosphere: Atmosphere; animate: boolean }) {
  const light = useRef<THREE.PointLight>(null);
  const glow = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const f = animate ? 0.85 + Math.sin(t * 7.3) * 0.06 + Math.sin(t * 13.1) * 0.05 + Math.sin(t * 2.1) * 0.04 : 1;
    if (light.current) light.current.intensity = atmosphere.fire * 2.2 * f;
    if (glow.current) glow.current.opacity = 0.75 * f;
  });
  return (
    <group position={[0, 0, -2.78]}>
      <pointLight ref={light} position={[0, 0.35, 0.35]} color="#ff8a3d" distance={6} decay={1.6} />
      <mesh position={[0, 0.28, 0.02]}>
        <planeGeometry args={[0.62, 0.42]} />
        <meshBasicMaterial ref={glow} color="#ff9a4a" transparent toneMapped={false} />
      </mesh>
      {/* logs */}
      <Box args={[0.5, 0.07, 0.08]} position={[0, 0.1, 0.12]} color="#2a1a10" rotation={[0, 0.2, 0]} />
      <Box args={[0.45, 0.07, 0.08]} position={[0, 0.15, 0.08]} color="#33200f" rotation={[0, -0.3, 0]} />
    </group>
  );
}

function Window({ atmosphere }: { atmosphere: Atmosphere }) {
  const sky = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { top: { value: new THREE.Color() }, bottom: { value: new THREE.Color() }, flash: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bottom; uniform float flash; varying vec2 vUv; void main(){ vec3 c = mix(bottom, top, smoothstep(0.0, 1.0, vUv.y)); gl_FragColor = vec4(c + flash, 1.0); }',
    toneMapped: false,
  }), []);
  useLayoutEffect(() => {
    sky.uniforms.top!.value.set(atmosphere.skyTop);
    sky.uniforms.bottom!.value.set(atmosphere.skyBottom);
  }, [sky, atmosphere]);

  // Right wall at x = 3 with an opening centred at z = -0.6, y = 1.6 (1.2 wide, 1.8 tall).
  return (
    <group>
      <mesh position={[3.6, 1.6, -0.6]} rotation={[0, -Math.PI / 2, 0]} name="sky" material={sky}>
        <planeGeometry args={[4, 3.4]} />
      </mesh>
      {/* distant hills silhouette */}
      <mesh position={[3.55, 0.95, -0.6]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[4, 0.7]} />
        <meshBasicMaterial color={new THREE.Color(atmosphere.skyBottom).multiplyScalar(0.35)} toneMapped={false} />
      </mesh>
      {/* frame + mullions */}
      <Box args={[0.08, 0.06, 1.3]} position={[3, 0.68, -0.6]} color={C.trim} />
      <Box args={[0.08, 0.06, 1.3]} position={[3, 2.52, -0.6]} color={C.trim} />
      <Box args={[0.08, 1.9, 0.06]} position={[3, 1.6, -1.23]} color={C.trim} />
      <Box args={[0.08, 1.9, 0.06]} position={[3, 1.6, 0.03]} color={C.trim} />
      <Box args={[0.05, 1.8, 0.03]} position={[3, 1.6, -0.6]} color={C.oakDark} />
      <Box args={[0.05, 0.03, 1.2]} position={[3, 1.75, -0.6]} color={C.oakDark} />
      {/* sill */}
      <Box args={[0.3, 0.05, 1.4]} position={[2.9, 0.66, -0.6]} color={C.oak} />
      {/* glass */}
      <mesh position={[3.01, 1.6, -0.6]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[1.2, 1.8]} />
        <meshPhysicalMaterial color="#a8c4d8" transparent opacity={0.12} roughness={0.05} transmission={0} />
      </mesh>
      {/* curtains */}
      <Box args={[0.06, 2.3, 0.35]} position={[2.94, 1.45, -1.45]} color="#4a1d24" />
      <Box args={[0.06, 2.3, 0.35]} position={[2.94, 1.45, 0.25]} color="#4a1d24" />
    </group>
  );
}

export function Room({ room, atmosphere, animate }: { room: RoomManifest; atmosphere: Atmosphere; animate: boolean }) {
  const hs = Object.fromEntries(room.hotspots.map((h) => [h.id, h]));
  const lamp = useRef<THREE.PointLight>(null);

  return (
    <group>
      {/* Shell: floor, ceiling, walls (right wall built around the window opening) */}
      <Box args={[6.2, 0.05, 6]} position={[0, -0.025, -0.4]} color={C.floor} rough={0.7} />
      <Box args={[6.2, 0.05, 6]} position={[0, 3, -0.4]} color={C.ceiling} />
      <Box args={[6.2, 3, 0.1]} position={[0, 1.5, -3]} color={C.wall} />
      <Box args={[0.1, 3, 6]} position={[-3.05, 1.5, -0.4]} color={C.wall} />
      <Box args={[0.1, 0.65, 6]} position={[3.05, 0.325, -0.4]} color={C.wall} />
      <Box args={[0.1, 0.45, 6]} position={[3.05, 2.775, -0.4]} color={C.wall} />
      <Box args={[0.1, 1.9, 1.8]} position={[3.05, 1.6, -2.1]} color={C.wall} />
      <Box args={[0.1, 1.9, 2.4]} position={[3.05, 1.6, 1.4]} color={C.wall} />
      {/* wainscot and beams */}
      <Box args={[6.1, 0.9, 0.04]} position={[0, 0.45, -2.94]} color={C.wainscot} />
      {[-1.6, 0, 1.6].map((z) => <Box key={z} args={[6.2, 0.18, 0.2]} position={[0, 2.9, z - 0.8]} color={C.oakDark} />)}
      {/* rug */}
      <mesh position={[0, 0.006, -0.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3.2, 2.2]} />
        <meshStandardMaterial color={C.rug} roughness={1} />
      </mesh>
      <mesh position={[0, 0.005, -0.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3.4, 2.4]} />
        <meshStandardMaterial color={C.rugBorder} roughness={1} />
      </mesh>

      {/* Bookshelf (left wall) */}
      <Hotspot def={hs.bookshelf!}>
        <group>
          <Box args={[0.36, 2.7, 2.7]} position={[-2.86, 1.35, -0.9]} color={C.oakDark} />
          {[0.12, 0.62, 1.12, 1.62, 2.12, 2.62].map((y) => <Box key={y} args={[0.38, 0.04, 2.6]} position={[-2.7, y, -0.9]} color={C.oak} />)}
          {[-2.22, -0.9, 0.42].map((z) => <Box key={z} args={[0.38, 2.7, 0.05]} position={[-2.7, 1.35, z]} color={C.oak} />)}
          <Books x={-2.72} z0={-2.2} z1={0.4} shelves={[0.14, 0.64, 1.14, 1.64, 2.14]} />
        </group>
      </Hotspot>

      {/* Fireplace and mantel (back wall) */}
      <group position={[0, 0, -2.9]}>
        <Box args={[1.6, 1.15, 0.25]} position={[0, 0.575, 0.05]} color={C.stone} rough={0.95} />
        <Box args={[0.75, 0.6, 0.3]} position={[0, 0.3, 0.06]} color="#120c0a" />
      </group>
      <Fire atmosphere={atmosphere} animate={animate} />
      <Hotspot def={hs.mantel!}>
        <group>
          <Box args={[1.9, 0.07, 0.36]} position={[0, 1.2, -2.78]} color={C.oak} />
          {/* clock */}
          <group position={[0, 1.38, -2.78]}>
            <Box args={[0.22, 0.3, 0.1]} position={[0, 0, 0]} color={C.oakDark} />
            <mesh position={[0, 0.03, 0.055]}><circleGeometry args={[0.075, 32]} /><meshStandardMaterial color="#efe4cb" /></mesh>
            <mesh position={[0, 0.03, 0.058]}><ringGeometry args={[0.072, 0.082, 32]} /><meshStandardMaterial color={C.brass} metalness={0.8} roughness={0.35} /></mesh>
          </group>
          {/* campaign medals (decorative heirlooms, not achievements) */}
          {[-0.62, -0.5].map((x, i) => (
            <group key={x} position={[x, 1.3, -2.68]}>
              <Box args={[0.04, 0.09, 0.005]} position={[0, 0.05, 0]} color={i ? '#2f3f5c' : '#722F37'} />
              <mesh position={[0, -0.02, 0.004]}><circleGeometry args={[0.028, 24]} /><meshStandardMaterial color={C.brass} metalness={0.9} roughness={0.3} /></mesh>
            </group>
          ))}
          {/* candles */}
          {[-0.82, 0.82].map((x) => (
            <group key={x} position={[x, 1.24, -2.78]}>
              <mesh position={[0, 0.06, 0]}><cylinderGeometry args={[0.03, 0.035, 0.12, 12]} /><meshStandardMaterial color={C.brass} metalness={0.7} roughness={0.4} /></mesh>
              <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.018, 0.018, 0.16, 12]} /><meshStandardMaterial color="#efe4cb" /></mesh>
              <mesh position={[0, 0.3, 0]}><sphereGeometry args={[0.014, 8, 8]} /><meshBasicMaterial color="#ffd27a" toneMapped={false} /></mesh>
            </group>
          ))}
          {/* restrained futuristic device: a small brass orrery with a faint teal core */}
          <group position={[0.55, 1.33, -2.76]}>
            <mesh><sphereGeometry args={[0.035, 20, 20]} /><meshStandardMaterial color="#4FA8A8" emissive="#3D8B8B" emissiveIntensity={0.8} /></mesh>
            <mesh rotation={[1.2, 0.3, 0]}><torusGeometry args={[0.075, 0.004, 8, 48]} /><meshStandardMaterial color={C.brass} metalness={0.9} roughness={0.3} /></mesh>
            <mesh rotation={[0.3, 1.1, 0]}><torusGeometry args={[0.095, 0.004, 8, 48]} /><meshStandardMaterial color={C.brass} metalness={0.9} roughness={0.3} /></mesh>
            <Box args={[0.08, 0.04, 0.08]} position={[0, -0.1, 0]} color={C.oakDark} />
          </group>
        </group>
      </Hotspot>
      {/* ceremonial spear above the mantel */}
      <group position={[0, 2.05, -2.92]} rotation={[0, 0, -0.32]}>
        <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.014, 0.014, 1.7, 10]} /><meshStandardMaterial color={C.oakDark} /></mesh>
        <mesh position={[0.92, 0, 0]} rotation={[0, 0, -Math.PI / 2]}><coneGeometry args={[0.035, 0.18, 4]} /><meshStandardMaterial color="#9a9a9e" metalness={0.85} roughness={0.35} /></mesh>
      </group>

      {/* Window (right wall) */}
      <Hotspot def={hs.window!}>
        <Window atmosphere={atmosphere} />
      </Hotspot>

      {/* Desk / low table with the current book */}
      <Hotspot def={hs.desk!}>
        <group position={[0.35, 0, -0.1]}>
          <Box args={[1.1, 0.06, 0.62]} position={[0, 0.5, 0]} color={C.oak} rough={0.6} />
          {[[-0.48, -0.25], [0.48, -0.25], [-0.48, 0.25], [0.48, 0.25]].map(([x, z]) => (
            <Box key={`${x}${z}`} args={[0.05, 0.47, 0.05]} position={[x!, 0.235, z!]} color={C.oakDark} />
          ))}
          <Box args={[0.24, 0.045, 0.32]} position={[0.1, 0.555, 0.02]} color="#1c1418" rotation={[0, 0.25, 0]} />
          <Box args={[0.235, 0.03, 0.31]} position={[0.1, 0.556, 0.02]} color="#efe4cb" rotation={[0, 0.25, 0]} />
          <mesh position={[-0.3, 0.6, 0.05]}><cylinderGeometry args={[0.04, 0.035, 0.1, 16]} /><meshStandardMaterial color="#e9e2d2" roughness={0.4} /></mesh>
        </group>
      </Hotspot>

      {/* Gramophone on a side table (right) */}
      <Hotspot def={hs.gramophone!}>
        <group position={[2.15, 0, 0.6]}>
          <mesh position={[0, 0.3, 0]}><cylinderGeometry args={[0.28, 0.28, 0.04, 24]} /><meshStandardMaterial color={C.oak} /></mesh>
          <mesh position={[0, 0.15, 0]}><cylinderGeometry args={[0.03, 0.05, 0.3, 12]} /><meshStandardMaterial color={C.oakDark} /></mesh>
          <Box args={[0.3, 0.12, 0.3]} position={[0, 0.38, 0]} color={C.oakDark} />
          <mesh position={[0, 0.445, 0]}><cylinderGeometry args={[0.12, 0.12, 0.01, 24]} /><meshStandardMaterial color="#111" roughness={0.3} /></mesh>
          <mesh position={[-0.05, 0.75, -0.1]} rotation={[0.5, 0, 0.35]}><coneGeometry args={[0.2, 0.42, 24, 1, true]} /><meshStandardMaterial color={C.brass} metalness={0.85} roughness={0.3} side={THREE.DoubleSide} /></mesh>
        </group>
      </Hotspot>

      {/* Reading lamp beside the armchair */}
      <group position={[-1.2, 0, 1.0]}>
        <mesh position={[0, 0.75, 0]}><cylinderGeometry args={[0.015, 0.015, 1.5, 8]} /><meshStandardMaterial color={C.brass} metalness={0.8} roughness={0.4} /></mesh>
        <mesh position={[0, 1.55, 0]}><coneGeometry args={[0.22, 0.25, 24, 1, true]} /><meshStandardMaterial color={C.shade} emissive={C.shade} emissiveIntensity={atmosphere.lamp * 0.6} side={THREE.DoubleSide} /></mesh>
        <pointLight ref={lamp} position={[0, 1.45, 0]} intensity={atmosphere.lamp * 3.2} color="#ffd08a" distance={9} decay={1.3} />
      </group>

      {/* Armchair arms in the foreground: the reader is seated */}
      <Box args={[0.22, 0.2, 0.9]} position={[-0.62, 0.72, 1.75]} color={C.leather} rough={0.55} />
      <Box args={[0.22, 0.2, 0.9]} position={[0.62, 0.72, 1.75]} color={C.leather} rough={0.55} />
      {[-0.62, 0.62].map((x) => (
        <mesh key={x} position={[x, 0.83, 1.3]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.11, 0.11, 0.22, 16]} /><meshStandardMaterial color={C.leather} roughness={0.55} /></mesh>
      ))}

      {/* Reserved trophy anchors (empty in the prototype) */}
      {room.trophyAnchors.map((p, i) => <group key={i} position={p} name={`trophy-anchor-${i}`} />)}
    </group>
  );
}
