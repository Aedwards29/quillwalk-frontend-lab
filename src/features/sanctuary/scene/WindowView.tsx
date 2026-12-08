import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { Atmosphere } from './atmosphere';
import type { Weather } from '../../../state/environment';

/**
 * The view through the window as 2.5D layers at different depths (REA_LITERARY_ENVIRONMENTS,
 * REA_ATMOSPHERE_AUDIO §2.2): drifting clouds, a far ridge, the castle hill, a river and a near
 * hedge line. Every layer is painted here from seeded noise; no external art. Looking around from
 * the armchair gives natural parallax because the layers sit at different depths.
 */
function seeded(n: number) { let s = n; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

function silhouette(seed: number, opts: { base: number; amp: number; rough: number; castle?: number; trees?: boolean }): THREE.CanvasTexture {
  const W = 1024; const H = 256;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  if (g) {
    const rnd = seeded(seed);
    const phases = [rnd() * 6, rnd() * 6, rnd() * 6];
    const y = (x: number) => {
      const u = x / W;
      const n = Math.sin(u * 5 + phases[0]!) * 0.6 + Math.sin(u * 13 + phases[1]!) * 0.28 + Math.sin(u * 31 + phases[2]!) * 0.12 * opts.rough;
      return H * (1 - opts.base - n * opts.amp);
    };
    g.fillStyle = '#fff';
    g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += 4) g.lineTo(x, y(x));
    g.lineTo(W, H); g.closePath(); g.fill();
    if (opts.castle !== undefined) {
      const cx = opts.castle * W; const top = y(cx);
      g.fillRect(cx - 34, top - 46, 68, 50);            // keep
      g.fillRect(cx - 52, top - 70, 18, 74);             // towers
      g.fillRect(cx + 34, top - 62, 18, 66);
      g.beginPath(); g.moveTo(cx - 56, top - 70); g.lineTo(cx - 43, top - 96); g.lineTo(cx - 30, top - 70); g.fill();
      g.beginPath(); g.moveTo(cx + 30, top - 62); g.lineTo(cx + 43, top - 86); g.lineTo(cx + 56, top - 62); g.fill();
      for (let i = -30; i < 30; i += 12) g.fillRect(cx + i, top - 54, 7, 8);   // crenellations
    }
    if (opts.trees) {
      for (let x = 0; x < W; x += 14 + rnd() * 22) {
        const top = y(x); const h = 18 + rnd() * 30; const w = 10 + rnd() * 12;
        g.beginPath(); g.ellipse(x, top - h * 0.5, w, h * 0.6, 0, 0, Math.PI * 2); g.fill();
      }
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function cloudTexture(seed: number): THREE.CanvasTexture {
  const W = 1024; const H = 256;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  if (g) {
    const rnd = seeded(seed);
    for (let i = 0; i < 70; i++) {
      const x = rnd() * W; const y = H * (0.25 + rnd() * 0.5); const r = 20 + rnd() * 60;
      for (const dx of [-W, 0, W]) {   // draw wrapped copies so the texture tiles seamlessly
        const grad = g.createRadialGradient(x + dx, y, 0, x + dx, y, r);
        grad.addColorStop(0, 'rgba(255,255,255,0.55)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = grad; g.beginPath(); g.ellipse(x + dx, y, r * 1.8, r * 0.7, 0, 0, Math.PI * 2); g.fill();
      }
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping;
  return t;
}

const COVER: Record<Weather, number> = { clear: 0.25, cloudy: 0.75, snow: 0.7, rain: 0.85, storm: 1 };

export function WindowView({ atmosphere, weather, x, drift }: { atmosphere: Atmosphere; weather: Weather; x: number; drift: boolean }) {
  const invalidate = useThree((s) => s.invalidate);
  const tex = useMemo(() => ({
    far: silhouette(11, { base: 0.42, amp: 0.16, rough: 0.6 }),
    mid: silhouette(23, { base: 0.3, amp: 0.12, rough: 1, castle: 0.36 }),
    near: silhouette(37, { base: 0.18, amp: 0.06, rough: 1.4, trees: true }),
    clouds: cloudTexture(5),
  }), []);
  useEffect(() => () => Object.values(tex).forEach((t) => t.dispose()), [tex]);
  const cloudMat = useRef<THREE.MeshBasicMaterial>(null);

  const sky = new THREE.Color(atmosphere.skyBottom);
  const night = new THREE.Color(atmosphere.skyTop).getHSL({ h: 0, s: 0, l: 0 }).l < 0.15;
  const far = sky.clone().multiplyScalar(0.55);
  const mid = sky.clone().multiplyScalar(0.34);
  const near = sky.clone().multiplyScalar(0.16);
  const cloud = night ? new THREE.Color('#3a4260') : new THREE.Color(atmosphere.skyBottom).lerp(new THREE.Color('#ffffff'), 0.6);
  const river = new THREE.Color(atmosphere.skyTop).lerp(sky, 0.5).multiplyScalar(0.7);

  useFrame((_, dt) => {
    if (!drift || !cloudMat.current?.map) return;
    cloudMat.current.map.offset.x = (cloudMat.current.map.offset.x + Math.min(dt, 0.05) * 0.002) % 1;
  });
  useEffect(() => { invalidate(); }, [weather, atmosphere, invalidate]);

  return (
    <group name="window-view">
      <mesh position={[x, 2.3, -4.15]}>
        <planeGeometry args={[6, 1.6]} />
        <meshBasicMaterial ref={cloudMat} map={tex.clouds} color={cloud} transparent opacity={COVER[weather]} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh position={[x, 1.2, -4.05]}><planeGeometry args={[6.4, 1.6]} /><meshBasicMaterial map={tex.far} color={far} transparent alphaTest={0.5} toneMapped={false} /></mesh>
      <mesh position={[x + 0.2, 1.0, -3.75]}><planeGeometry args={[5.4, 1.35]} /><meshBasicMaterial map={tex.mid} color={mid} transparent alphaTest={0.5} toneMapped={false} /></mesh>
      <mesh position={[x, 0.62, -3.55]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[6, 0.6]} /><meshBasicMaterial color={river} toneMapped={false} /></mesh>
      <mesh position={[x, 0.72, -3.3]}><planeGeometry args={[4.4, 1.0]} /><meshBasicMaterial map={tex.near} color={near} transparent alphaTest={0.5} toneMapped={false} /></mesh>
    </group>
  );
}
