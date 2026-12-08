import { useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { Hotspot as HotspotDef } from '../rooms';
import { useNook } from '../../../state/nook';

/**
 * Wraps scene objects that are interactive. Hover (or keyboard focus in the Room menu) shows a small
 * ember marker; click focuses the hotspot. Every hotspot is also reachable from the HTML Room menu.
 */
export function Hotspot({ def, children }: { def: HotspotDef; children: ReactNode }) {
  const hovered = useNook((s) => s.hovered === def.id);
  const focused = useNook((s) => s.view.kind === 'focus' && s.view.hotspot === def.id);
  const setHovered = useNook((s) => s.setHovered);
  const focus = useNook((s) => s.focus);

  const over = (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); setHovered(def.id); document.body.style.cursor = 'pointer'; };
  const out = () => { setHovered(null); document.body.style.cursor = ''; };
  const click = (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); focus(def.id); };

  return (
    <group onPointerOver={over} onPointerOut={out} onClick={click}>
      {children}
      {def.anchor && <Marker position={def.anchor} visible={hovered && !focused} />}
    </group>
  );
}

function Marker({ position, visible }: { position: [number, number, number]; visible: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.scale.setScalar(1 + Math.sin(clock.elapsedTime * 3) * 0.12);
  });
  return (
    <mesh ref={ref} position={position} visible={visible} renderOrder={10}>
      <sphereGeometry args={[0.035, 16, 16]} />
      <meshBasicMaterial color="#E8C36A" transparent opacity={0.95} depthTest={false} toneMapped={false} />
    </mesh>
  );
}
