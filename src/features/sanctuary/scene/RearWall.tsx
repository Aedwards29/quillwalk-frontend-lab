import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { seatLook } from './CameraRig';
import { useNook } from '../../../state/nook';
import { isSoftwareRenderer } from '../webgl';
import { surface, type SurfaceKind } from './surfaces';

/**
 * The wall behind the armchair (z = 3.45), so the seat can swivel a full turn and find a finished room:
 * panelled wainscot, a framed landscape painting under a picture light, a pair of sconces and a console
 * with a candle and a small vase. Everything is procedural; the painting is painted here from noise.
 */
const Z = 3.45;
const H = 3.4;
const OAK = '#6a4426'; const OAK_DARK = '#432a18'; const WALL = '#5a3b26'; const BRASS = '#c49a45';

function painting(): THREE.CanvasTexture {
  const W = 768; const Hh = 512;
  const c = document.createElement('canvas'); c.width = W; c.height = Hh;
  const g = c.getContext('2d');
  if (g) {
    const sky = g.createLinearGradient(0, 0, 0, Hh * 0.65);
    sky.addColorStop(0, '#2b3557'); sky.addColorStop(0.55, '#b0715a'); sky.addColorStop(1, '#e8b27a');
    g.fillStyle = sky; g.fillRect(0, 0, W, Hh);
    let s = 9; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const ridge = (base: number, amp: number, col: string) => {
      g.fillStyle = col; g.beginPath(); g.moveTo(0, Hh);
      const p = [rnd() * 6, rnd() * 6];
      for (let x = 0; x <= W; x += 6) g.lineTo(x, Hh * base - (Math.sin(x / W * 6 + p[0]!) * 0.6 + Math.sin(x / W * 17 + p[1]!) * 0.25) * amp);
      g.lineTo(W, Hh); g.fill();
    };
    ridge(0.55, 40, '#5d4a5e'); ridge(0.64, 34, '#3f3446');
    g.fillStyle = '#c98a5a'; g.globalAlpha = 0.5; g.fillRect(0, Hh * 0.7, W, Hh * 0.06); g.globalAlpha = 1;   // lake catching the sunset
    ridge(0.82, 22, '#241c22');
    // brush texture
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(255,240,220,${rnd() * 0.04})`; g.fillRect(rnd() * W, rnd() * Hh, 6 + rnd() * 10, 1); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

const SURF: Record<string, SurfaceKind> = { [OAK]: 'wood', [OAK_DARK]: 'wood', [WALL]: 'wood', '#4c311f': 'wood' };
function Box({ args, position, color, rough = 0.8, metal = 0 }: { args: [number, number, number]; position: [number, number, number]; color: string; rough?: number; metal?: number }) {
  const kind = SURF[color];
  if (kind) return <mesh position={position} castShadow receiveShadow material={surface(kind, color, rough, metal)}><boxGeometry args={args} /></mesh>;
  return <mesh position={position} castShadow receiveShadow><boxGeometry args={args} /><meshStandardMaterial color={color} roughness={rough} metalness={metal} /></mesh>;
}

export function RearWall({ lights = true }: { lights?: boolean }) {
  const art = useMemo(painting, []);
  useEffect(() => () => art.dispose(), [art]);
  const f = Z - 0.06; // face of the wall, towards the room
  return (
    <group name="rear-wall">
      <Box args={[6.2, H, 0.1]} position={[0, H / 2, Z]} color={WALL} />
      {/* wainscot: rail, panels and skirting */}
      <Box args={[6.1, 0.06, 0.05]} position={[0, 1.0, f]} color={OAK} />
      <Box args={[6.1, 0.14, 0.04]} position={[0, 0.07, f]} color={OAK_DARK} />
      {[-2.25, -0.75, 0.75, 2.25].map((x) => <Box key={x} args={[1.3, 0.72, 0.03]} position={[x, 0.55, f + 0.01]} color="#4c311f" />)}
      {/* framed painting with a picture light */}
      <group position={[0, 1.7, f]}>
        <Box args={[1.5, 1.06, 0.06]} position={[0, 0, 0]} color={BRASS} rough={0.35} metal={0.8} />
        <mesh position={[0, 0, -0.035]} rotation={[0, Math.PI, 0]}><planeGeometry args={[1.34, 0.9]} /><meshStandardMaterial map={art} roughness={0.85} /></mesh>
        <Box args={[0.5, 0.03, 0.08]} position={[0, 0.62, -0.06]} color={BRASS} rough={0.3} metal={0.9} />
        {lights && <pointLight position={[0, 0.55, -0.3]} intensity={0.5} distance={1.6} decay={2} color="#ffd9a0" />}
      </group>
      {/* sconces either side */}
      {[-1.6, 1.6].map((x) => (
        <group key={x} position={[x, 1.95, f]}>
          <Box args={[0.08, 0.16, 0.04]} position={[0, 0, -0.02]} color={BRASS} rough={0.3} metal={0.9} />
          <mesh position={[0, 0.12, -0.12]}><cylinderGeometry args={[0.07, 0.05, 0.12, 16, 1, true]} /><meshStandardMaterial color="#f0d7a0" emissive="#ffcf87" emissiveIntensity={0.9} side={THREE.DoubleSide} /></mesh>
        </group>
      ))}
      {lights && <pointLight position={[0, 2.05, Z - 0.4]} color="#ffcf87" intensity={0.6} distance={3.5} decay={1.6} />}
      {/* console with a candle and a vase */}
      <group position={[1.6, 0, f - 0.2]}>
        <Box args={[1.1, 0.05, 0.36]} position={[0, 0.82, 0]} color={OAK} rough={0.45} />
        {[-0.5, 0.5].map((x) => <Box key={x} args={[0.05, 0.8, 0.05]} position={[x, 0.4, 0.13]} color={OAK_DARK} />)}
        {[-0.5, 0.5].map((x) => <Box key={x} args={[0.05, 0.8, 0.05]} position={[x, 0.4, -0.13]} color={OAK_DARK} />)}
        <mesh position={[-0.3, 0.95, 0]}><cylinderGeometry args={[0.02, 0.05, 0.2, 12]} /><meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.3} /></mesh>
        <mesh position={[-0.3, 1.1, 0]}><cylinderGeometry args={[0.018, 0.018, 0.12, 12]} /><meshStandardMaterial color="#efe6d6" roughness={0.6} /></mesh>
        <mesh position={[0.25, 0.97, 0]}><sphereGeometry args={[0.1, 20, 16]} /><meshStandardMaterial color="#2f3f5c" roughness={0.25} metalness={0.1} /></mesh>
      </group>
    </group>
  );
}

/** Hides the armchair while you face backwards, so you look past it instead of from inside it. */
export function SeatShell({ children }: { children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => { if (ref.current) ref.current.visible = Math.cos(seatLook.yaw) > -0.15; });
  return <group ref={ref}>{children}</group>;
}

/**
 * Turns the armillary slowly; a click gives it a spin that eases back to the idle turn.
 * Still with reduced motion (a click then turns it a quarter, instantly).
 */
export function Spinner({ children, animate, position }: { children: ReactNode; animate: boolean; position: [number, number, number] }) {
  const ref = useRef<THREE.Group>(null);
  const boost = useRef(0);
  useFrame((state, dt) => {
    const g = ref.current; if (!g) return;
    const d = Math.min(dt, 0.05);
    if (!animate) return;
    g.rotation.y += (0.35 + boost.current) * d;
    // The room renders on demand away from the armchair; keep the turn going while you are at the desk.
    const v = useNook.getState().view;
    if (v.kind === 'focus' && v.hotspot === 'desk' && !isSoftwareRenderer()) state.invalidate();
    if (boost.current > 0.01) { boost.current *= Math.exp(-d * 1.2); state.invalidate(); } else boost.current = 0;
  });
  return (
    <group ref={ref} position={position}
      onClick={(e) => { e.stopPropagation(); if (animate) boost.current = 7; else if (ref.current) ref.current.rotation.y += Math.PI / 2; }}>
      {children}
    </group>
  );
}
