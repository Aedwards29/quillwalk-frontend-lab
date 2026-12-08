import { useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { AdaptiveDpr, PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import { TIMELESS_NOOK } from '../rooms';
import { useNook } from '../../../state/nook';
import { useShelf } from '../../../state/shelf';
import { useEnvironment } from '../../../state/environment';
import { Room } from './Room';
import { Weather } from './Weather';
import { CameraRig } from './CameraRig';
import { atmosphereFor } from './atmosphere';
import { isSoftwareRenderer } from '../webgl';

const room = TIMELESS_NOOK;

/**
 * The single shared WebGL canvas. Lazy-loaded so three.js never weighs on the welcome screen.
 * Renders on demand when nothing is animating; continuous only for fire/weather when allowed.
 */
export default function NookScene({ reducedMotion, paused = false, onReady }: { reducedMotion: boolean; paused?: boolean; onReady?(): void }) {
  const view = useNook((s) => s.view);
  const setHovered = useNook((s) => s.setHovered);
  const shelfPhase = useShelf((s) => s.phase);
  const { time, weather, lightning, animateAtmosphere, curtains } = useEnvironment();
  const [software] = useState(isSoftwareRenderer);
  const [lowPower, setLowPower] = useState(software);
  const [compact, setCompact] = useState(() => window.matchMedia('(max-width: 640px)').matches);
  const atmosphere = atmosphereFor(time, weather);
  const animate = animateAtmosphere && !reducedMotion;

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 640px)');
    const on = () => setCompact(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  return (
    <Canvas
      className="qw-nook-canvas"
      // Continuous frames only for the seated view on a real GPU; panels and CPU rendering draw on demand.
      frameloop={paused || shelfPhase === 'morph' ? 'never' : animate && view.kind === 'seated' && !software ? 'always' : 'demand'}
      dpr={[1, lowPower ? 1 : 1.5]}
      gl={{ antialias: !lowPower, powerPreference: 'high-performance' }}
      camera={{ position: room.seated.position, fov: room.seated.fov, near: 0.05, far: 30 }}
      onPointerMissed={() => setHovered(null)}
      onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.15; onReady?.(); }}
      aria-hidden="true"
    >
      <PerformanceMonitor onDecline={() => setLowPower(true)} />
      <AdaptiveDpr pixelated={false} />
      <color attach="background" args={['#0F0A14']} />
      <fog attach="fog" args={['#0F0A14', 6, 14]} />
      <ambientLight intensity={atmosphere.ambient} color={atmosphere.ambientColor} />
      <hemisphereLight args={['#f4e8d0', '#1b1426', 0.4]} />
      {/* Warm ceiling fill so the room never reads as a black box */}
      <pointLight position={[0, 2.6, 0.4]} intensity={0.45} color="#f1c98a" distance={8} decay={1.4} />
      {/* Daylight through the window */}
      <directionalLight position={[0.7, 3.4, -7]} intensity={atmosphere.sun * (curtains === 'closed' ? 0.15 : 1)} color={atmosphere.sunColor} />
      <Room room={room} atmosphere={atmosphere} animate={animate} reduced={reducedMotion} />
      <Weather kind={weather} animate={animate} lightning={lightning} lowPower={lowPower} />
      <CameraRig room={room} view={view} reducedMotion={reducedMotion} compact={compact} />
    </Canvas>
  );
}
