import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { Weather as WeatherKind } from '../../../state/environment';

/** Weather is concentrated in a thin volume behind the window glass, not simulated across the scene. */
const VOL = { x0: -0.15, x1: 1.55, y0: 0.6, y1: 2.9, z0: -3.6, z1: -3.12 };

function seeded(n: number) {
  let s = n;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

function Rain({ count, animate }: { count: number; animate: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const drops = useMemo(() => {
    const r = seeded(11);
    return Array.from({ length: count }, () => ({
      x: VOL.x0 + r() * (VOL.x1 - VOL.x0), y: VOL.y0 + r() * (VOL.y1 - VOL.y0), z: VOL.z0 + r() * (VOL.z1 - VOL.z0), v: 3.5 + r() * 2,
    }));
  }, [count]);
  const o = useMemo(() => new THREE.Object3D(), []);
  useFrame((_, dt) => {
    const m = ref.current; if (!m) return;
    const step = animate ? Math.min(dt, 0.05) : 0;
    drops.forEach((d, i) => {
      d.y -= d.v * step;
      if (d.y < VOL.y0) d.y = VOL.y1;
      o.position.set(d.x, d.y, d.z); o.rotation.set(0, 0, 0.12); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} frustumCulled={false}>
      <boxGeometry args={[0.0025, 0.08, 0.0025]} />
      <meshBasicMaterial color="#c9d6e4" transparent opacity={0.45} toneMapped={false} />
    </instancedMesh>
  );
}

function Snow({ count, animate }: { count: number; animate: boolean }) {
  const ref = useRef<THREE.Points>(null);
  const { positions, speeds } = useMemo(() => {
    const r = seeded(23);
    const p = new Float32Array(count * 3); const s = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      p[i * 3] = VOL.x0 + r() * (VOL.x1 - VOL.x0); p[i * 3 + 1] = VOL.y0 + r() * (VOL.y1 - VOL.y0); p[i * 3 + 2] = VOL.z0 + r() * (VOL.z1 - VOL.z0);
      s[i] = 0.25 + r() * 0.35;
    }
    return { positions: p, speeds: s };
  }, [count]);
  useFrame(({ clock }, dt) => {
    const g = ref.current?.geometry; if (!g || !animate) return;
    const a = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      let y = a.getY(i) - speeds[i]! * Math.min(dt, 0.05);
      if (y < VOL.y0) y = VOL.y1;
      a.setY(i, y);
      a.setX(i, a.getX(i) + Math.sin(clock.elapsedTime + i) * 0.0008);
    }
    a.needsUpdate = true;
  });
  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[positions, 3]} /></bufferGeometry>
      <pointsMaterial color="#ffffff" size={0.02} transparent opacity={0.85} toneMapped={false} />
    </points>
  );
}

/** Distant lightning: a gentle sky brightening, at most once every ~6 s, only when enabled (off by default). */
function Lightning() {
  const scene = useThree((s) => s.scene);
  const next = useRef(4);
  const flash = useRef(0);
  useFrame(({ clock }, dt) => {
    const sky = scene.getObjectByName('sky') as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> | undefined;
    if (!sky) return;
    if (clock.elapsedTime > next.current) {
      flash.current = 0.35; next.current = clock.elapsedTime + 6 + Math.random() * 8;
      window.dispatchEvent(new Event('qw:lightning'));   // thunder follows (AudioSync)
    }
    flash.current = Math.max(0, flash.current - dt * 1.2); // slow fade: no rapid strobing
    sky.material.uniforms.flash!.value = flash.current;
  });
  return null;
}

export function Weather({ kind, animate, lightning, density }: { kind: WeatherKind; animate: boolean; lightning: boolean; density: number }) {
  const n = density;
  return (
    <group>
      {(kind === 'rain' || kind === 'storm') && <Rain count={Math.round((kind === 'storm' ? 420 : 260) * n)} animate={animate} />}
      {kind === 'snow' && <Snow count={Math.round(300 * n)} animate={animate} />}
      {kind === 'storm' && lightning && animate && <Lightning />}
    </group>
  );
}
