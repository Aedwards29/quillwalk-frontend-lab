import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { AdaptiveDpr } from '@react-three/drei';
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
import { DETAIL_TIER, DROP_P95_MS, TIERS, WINDOW_S, lowerTier, p95, probeTier, type Tier } from '../tiers';
import { useBlendedAtmosphere } from './useBlendedAtmosphere';
import { Reflections, RendererTone } from './Look';
import { setSurfaceLite } from './surfaces';
const Effects = lazy(() => import('./Effects'));

const room = TIMELESS_NOOK;

/**
 * The single shared WebGL canvas. Lazy-loaded so three.js never weighs on the welcome screen.
 * Renders on demand when nothing is animating; continuous only for fire/weather when allowed.
 */
export default function NookScene({ reducedMotion, paused = false, onReady }: { reducedMotion: boolean; paused?: boolean; onReady?(): void }) {
  const view = useNook((s) => s.view);
  const setHovered = useNook((s) => s.setHovered);
  const shelfPhase = useShelf((s) => s.phase);
  const { time, weather, lightning, animateAtmosphere, curtains, detail } = useEnvironment();
  const [software] = useState(isSoftwareRenderer);
  // Auto: start from the device probe and step down when frames run slow. A chosen level is kept.
  const [autoTier, setAutoTier] = useState<Tier>(probeTier);
  const tier: Tier = detail === 'auto' ? autoTier : DETAIL_TIER[detail];
  const settings = TIERS[tier];
  setSurfaceLite(!settings.shadows);
  const [compact, setCompact] = useState(() => window.matchMedia('(max-width: 640px)').matches);
  const atmosphere = useBlendedAtmosphere(atmosphereFor(time, weather), reducedMotion);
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
      dpr={[1, settings.dpr]}
      gl={{ antialias: settings.antialias && settings.post === 'none', powerPreference: 'high-performance' }}
      shadows={settings.shadows ? 'soft' : false}
      camera={{ position: room.seated.position, fov: room.seated.fov, near: 0.05, far: 30 }}
      onPointerMissed={() => setHovered(null)}
      // With post-processing on, tone mapping happens in the effect chain; otherwise in the renderer.
      onCreated={({ gl }) => { gl.toneMapping = settings.post === 'none' ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping; gl.toneMappingExposure = 1.15; onReady?.(); }}
      aria-hidden="true"
    >
      {detail === 'auto' && tier !== 'C' && <FrameSampler onSlow={() => setAutoTier((t) => lowerTier(t))} />}
      <AdaptiveDpr pixelated={false} />
      <color attach="background" args={['#0F0A14']} />
      <fog attach="fog" args={['#0F0A14', 6, 14]} />
      <ambientLight intensity={atmosphere.ambient} color={atmosphere.ambientColor} />
      <hemisphereLight args={['#f4e8d0', '#1b1426', 0.4]} />
      {/* Warm ceiling fill so the room never reads as a black box */}
      <pointLight position={[0, 2.6, 0.4]} intensity={0.45} color="#f1c98a" distance={8} decay={1.4} />
      {/* Daylight through the window */}
      <directionalLight position={[0.7, 3.4, -7]} intensity={atmosphere.sun * (curtains === 'closed' ? 0.15 : 1)} color={atmosphere.sunColor}
        castShadow={settings.shadows} shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.03}
        shadow-camera-left={-4} shadow-camera-right={4} shadow-camera-top={4} shadow-camera-bottom={-4} shadow-camera-near={1} shadow-camera-far={14} />
      {settings.shadows && <Reflections intensity={settings.post === 'none' ? 0.25 : 0.4} />}
      <Room room={room} atmosphere={atmosphere} animate={animate} reduced={reducedMotion} tier={settings} />
      <Weather kind={weather} animate={animate} lightning={lightning} density={settings.weather} />
      <RendererTone post={settings.post !== 'none'} />
      {settings.post !== 'none' && <Suspense fallback={null}><Effects mode={settings.post} /></Suspense>}
      <CameraRig room={room} view={view} reducedMotion={reducedMotion} compact={compact} />
    </Canvas>
  );
}

/**
 * Measures frame times while the room renders continuously and reports when the p95 of a 2 s window
 * is over 22 ms. On-demand frames (panels, CPU rendering) are not counted.
 */
function FrameSampler({ onSlow }: { onSlow(): void }) {
  const samples = useRef<number[]>([]);
  const elapsed = useRef(0);
  useFrame((state, dt) => {
    if (state.frameloop !== 'always' || dt > 0.25) { samples.current = []; elapsed.current = 0; return; }
    samples.current.push(dt * 1000);
    elapsed.current += dt;
    if (elapsed.current >= WINDOW_S) {
      if (p95(samples.current) > DROP_P95_MS) onSlow();
      samples.current = []; elapsed.current = 0;
    }
  });
  return null;
}
