import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, Sparkles, useGLTF } from '@react-three/drei';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { WorkSummary } from '../../adapters/contracts';
import type { HotspotId } from '../sanctuary/rooms';
import { FIRE_COLOURS, LAMP_COLOURS, useEnvironment } from '../../state/environment';
import { usePreferences } from '../../state/preferences';
import { sceneImage } from '../sanctuary/windowScenes';
import { NookBookshelf3D } from './NookBookshelf3D';
import { PortalBookNooks } from './PortalBookNooks';
import roomGeo from './roomGeometry.json';

type CameraSpot = 'seated' | 'bookshelf' | 'desk' | 'window' | 'mantel' | 'gramophone';

function StandingModel({ url, height }: { url: string; height: number }) {
  const { scene } = useGLTF(url, false, true);
  const obj = useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const sz = box.getSize(new THREE.Vector3());
    const s = height / Math.max(1e-5, sz.y);
    clone.scale.setScalar(s);
    const c = box.getCenter(new THREE.Vector3());
    clone.position.set(-c.x * s, -box.min.y * s, -c.z * s);
    clone.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = true;
        m.receiveShadow = true;
        const mat = m.material as THREE.MeshStandardMaterial | undefined;
        if (mat && 'roughness' in mat) {
          mat.roughness = Math.max(mat.roughness ?? 0.5, 0.36);
          mat.metalness = Math.min(mat.metalness ?? 0.3, 0.78);
        }
      }
    });
    return clone;
  }, [scene, height]);
  return <primitive object={obj} />;
}

/** Our real Cycles-baked Blender room shell + rug + chandelier */
function BakedRoomShell({ onBackgroundClick }: { onBackgroundClick: () => void }) {
  const { scene } = useGLTF('/models/v1/nook-room.glb');
  return <primitive object={scene} onClick={onBackgroundClick} />;
}

/** Real interactive 3D props placed flush on Blender's exact geometric surfaces */
function InteractiveRoomProps({
  reduced,
  onOpen,
  onJournal,
  onHover,
}: {
  reduced: boolean;
  onOpen: (id: Exclude<HotspotId, 'settings' | 'journal'>) => void;
  onJournal: () => void;
  onHover: (label: string | null) => void;
}) {
  const yDesk = roomGeo.deskTopY;
  const armillaryRef = useRef<THREE.Group>(null);
  const hourglassRef = useRef<THREE.Group>(null);
  const gramRef = useRef<THREE.Group>(null);
  const ladderRef = useRef<THREE.Group>(null);
  const lampLight = useRef<THREE.PointLight>(null);
  const fireLight = useRef<THREE.PointLight>(null);
  const flameMesh = useRef<THREE.Mesh>(null);
  const flipAnim = useRef({ active: false, t: 0, from: 0 });
  const envColor = useMemo(() => new THREE.Color(), []);
  const lampColor = useMemo(() => new THREE.Color(), []);

  const flameMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uColor: { value: new THREE.Color('#ff7a24') },
          uOn: { value: 1 },
        },
        vertexShader: `
          varying vec2 vUv;
          uniform float uTime;
          void main() {
            vUv = uv;
            vec3 p = position;
            p.x += sin(uv.y * 6.0 - uTime * 5.2) * 0.04 * uv.y;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          }
        `,
        fragmentShader: `
          varying vec2 vUv;
          uniform float uTime;
          uniform vec3 uColor;
          uniform float uOn;
          float n(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
          void main() {
            vec2 q = vUv - vec2(0.5, 0.0);
            float w = mix(0.42, 0.05, vUv.y);
            float lick = sin(vUv.y * 9.0 - uTime * 7.5 + sin(vUv.x * 12.0)) * 0.06 * vUv.y;
            float shape = smoothstep(w, 0.0, abs(q.x + lick)) * smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.2, vUv.y);
            vec3 col = mix(uColor, vec3(1.0, 0.92, 0.65), shape * 0.65);
            gl_FragColor = vec4(col * uOn, shape * 0.88 * uOn);
          }
        `,
      }),
    [],
  );

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const env = useEnvironment.getState();
    const soundOn = usePreferences.getState().soundEnabled;

    if (!reduced && armillaryRef.current) {
      armillaryRef.current.rotation.y += dt * 0.35;
    }
    if (flipAnim.current.active && hourglassRef.current) {
      flipAnim.current.t = Math.min(1, flipAnim.current.t + dt * 1.15);
      const u = flipAnim.current.t;
      const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      hourglassRef.current.rotation.z = flipAnim.current.from + Math.PI * e;
      hourglassRef.current.position.y = yDesk + 0.11 + Math.sin(Math.PI * u) * 0.08;
      if (u >= 1) flipAnim.current.active = false;
    }
    if (gramRef.current) {
      gramRef.current.rotation.y = 0.25 + (soundOn && !reduced ? Math.sin(t * 0.9) * 0.04 : 0);
    }
    if (ladderRef.current && !reduced) {
      ladderRef.current.position.z = 0.72 + Math.sin(t * 0.12) * 0.12;
    }

    // Dynamic Desk Lamp light
    const lc = LAMP_COLOURS[env.lampColour] ?? LAMP_COLOURS.warm;
    lampColor.set(lc.hex);
    if (lampLight.current) {
      lampLight.current.color.lerp(lampColor, 0.12);
      lampLight.current.intensity = env.lampLevel * 2.2;
    }

    // Dynamic Fire light & flame shader
    const fc = FIRE_COLOURS[env.fireColour] ?? FIRE_COLOURS.natural;
    envColor.set(fc.light);
    flameMat.uniforms.uTime!.value = reduced ? 0 : t;
    flameMat.uniforms.uColor!.value.lerp(envColor, 0.1);
    const targetOn = env.fireOn ? 1 : 0;
    flameMat.uniforms.uOn!.value += (targetOn - flameMat.uniforms.uOn!.value) * Math.min(1, dt * 3);
    if (fireLight.current) {
      const flick = reduced ? 1 : 0.88 + 0.16 * Math.sin(t * 7.1) + 0.08 * Math.sin(t * 13.7);
      fireLight.current.color.lerp(envColor, 0.1);
      fireLight.current.intensity = flameMat.uniforms.uOn!.value * 4.5 * flick;
    }
  });

  const hoverProps = (label: string, onClick: () => void) => ({
    onPointerOver: (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      onHover(label);
      document.body.style.cursor = 'pointer';
    },
    onPointerOut: () => {
      onHover(null);
      document.body.style.cursor = '';
    },
    onClick: (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      onClick();
    },
  });

  return (
    <group>
      {/* Desk Lamp (click toggles on/off) */}
      <group
        position={[-0.62, yDesk, -0.46]}
        {...hoverProps('Desk lamp · Click to toggle', () => {
          const e = useEnvironment.getState();
          e.setLampLevel(e.lampLevel > 0.05 ? 0 : 0.85);
        })}
      >
        <StandingModel url="/models/room/desk-lamp.glb" height={0.44} />
        <pointLight ref={lampLight} position={[0, 0.34, 0.06]} intensity={1.9} distance={3.2} color="#ffd58c" />
      </group>

      {/* Book Stack on left-front desk */}
      <group position={[-0.44, yDesk, -0.14]} rotation={[0, 0.22, 0]} {...hoverProps('Desk books · Open desk panel', () => onOpen('desk'))}>
        <StandingModel url="/models/room/book-stack.glb" height={0.11} />
      </group>

      {/* Open Leather Journal on center green leather blotter */}
      <group position={[0.02, yDesk + 0.012, -0.26]} rotation={[0, -0.05, 0]} {...hoverProps('Open your leather journal', onJournal)}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.36, 0.024, 0.25]} />
          <meshStandardMaterial color="#4A2118" roughness={0.68} />
        </mesh>
        <mesh position={[-0.085, 0.013, 0]}>
          <boxGeometry args={[0.16, 0.008, 0.22]} />
          <meshStandardMaterial color="#F2E6CC" roughness={0.9} />
        </mesh>
        <mesh position={[0.085, 0.013, 0]}>
          <boxGeometry args={[0.16, 0.008, 0.22]} />
          <meshStandardMaterial color="#EFE1C2" roughness={0.9} />
        </mesh>
      </group>

      {/* Inkwell & Feather Quill */}
      <group position={[-0.22, yDesk, -0.44]} {...hoverProps('Inkwell & quill · Your desk', () => onOpen('desk'))}>
        <StandingModel url="/models/room/inkwell-quill.glb" height={0.22} />
      </group>

      {/* Porcelain Teacup */}
      <group position={[0.26, yDesk, -0.16]} {...hoverProps('Teacup · Your desk', () => onOpen('desk'))}>
        <StandingModel url="/models/room/teacup.glb" height={0.075} />
      </group>

      {/* Flipping Hourglass (pivots cleanly around center!) */}
      <group
        ref={hourglassRef}
        position={[0.42, yDesk + 0.11, -0.44]}
        {...hoverProps('Brass hourglass · Click to turn', () => {
          if (!flipAnim.current.active && hourglassRef.current) {
            flipAnim.current = { active: true, t: 0, from: hourglassRef.current.rotation.z };
          }
        })}
      >
        <group position={[0, -0.11, 0]}>
          <StandingModel url="/models/room/hourglass.glb" height={0.22} />
        </group>
      </group>

      {/* Spinning Brass Armillary Sphere */}
      <group ref={armillaryRef} position={[0.66, yDesk, -0.42]} {...hoverProps('Brass armillary · Your desk', () => onOpen('desk'))}>
        <StandingModel url="/models/room/armillary.glb" height={0.34} />
      </group>

      {/* Gramophone on the Back-Wall Walnut Sideboard */}
      <group ref={gramRef} position={[-0.35, roomGeo.sideboardTop[1] ?? 0.842, -2.68]} {...hoverProps('The gramophone · Music & ambience', () => onOpen('gramophone'))}>
        <StandingModel url="/models/room/gramophone.glb" height={0.56} />
      </group>

      {/* Rolling Library Ladder resting cleanly on the divider stile between left & center bays */}
      <group ref={ladderRef} position={[-2.52, 0.0, -1.16]} rotation={[0, Math.PI / 2, 0]} {...hoverProps('Library ladder · Visit the bookshelf', () => onOpen('bookshelf'))}>
        <group rotation={[-0.14, 0, 0]}>
          <StandingModel url="/models/room/rolling-ladder.glb" height={2.76} />
        </group>
      </group>

      {/* Fireplace Grate + Volumetric Flames + Embers */}
      <group position={[3.32, 0.10, -0.85]} rotation={[0, -Math.PI / 2, 0]} {...hoverProps('The hearth & mantelpiece', () => onOpen('mantel'))}>
        <StandingModel url="/models/room/fire-grate.glb" height={0.28} />
        <mesh ref={flameMesh} position={[0, 0.34, 0]} material={flameMat}>
          <planeGeometry args={[0.58, 0.62, 8, 12]} />
        </mesh>
        <mesh position={[0, 0.32, 0]} rotation={[0, Math.PI / 3, 0]} material={flameMat}>
          <planeGeometry args={[0.48, 0.56, 8, 12]} />
        </mesh>
        <pointLight ref={fireLight} position={[0, 0.38, 0.45]} intensity={4.2} distance={6.5} color="#ff7a24" />
        {!reduced && <Sparkles count={22} scale={[0.45, 0.65, 0.35]} position={[0, 0.36, 0]} size={1.6} speed={0.8} color="#FFAA44" />}
      </group>
    </group>
  );
}

/** Real exterior world standing behind the open Gothic window mullions */
function GothicWindowExterior({ onOpen, onHover }: { onOpen: () => void; onHover: (l: string | null) => void }) {
  const env = useEnvironment();
  const url = sceneImage(env.scene, env.time);
  const tex = useMemo(() => {
    const t = new THREE.TextureLoader().load(url);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [url]);

  const dim = env.weather === 'storm' ? '#707C94' : env.weather === 'rain' ? '#95A4BA' : env.time === 'night' ? '#8C9AC0' : '#FFFFFF';

  return (
    <group
      onPointerOver={(e) => { e.stopPropagation(); onHover('At the Gothic window · Change world & weather'); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { onHover(null); document.body.style.cursor = ''; }}
      onClick={(e) => { e.stopPropagation(); onOpen(); }}
    >
      {/* Distant parallax sky/world plane 2.2m behind the window mullions */}
      <mesh position={[1.05, 1.80, -5.2]}>
        <planeGeometry args={[3.6, 4.4]} />
        <meshBasicMaterial map={tex} color={dim} toneMapped={false} />
      </mesh>
      {/* Drawn velvet curtain blocker inside window recess when closed */}
      {env.curtains === 'closed' && (
        <mesh position={[1.05, 1.75, -2.86]}>
          <planeGeometry args={[1.55, 2.35]} />
          <meshStandardMaterial color="#123020" roughness={0.9} />
        </mesh>
      )}
    </group>
  );
}

/** Single unified camera rig — smoothly glides from Seated Armchair 90° left to the Bookcase and every room hotspot */
function SmoothCameraRig({ spot, reduced }: { spot: CameraSpot; reduced: boolean }) {
  const { camera } = useThree();
  const pointer = useRef({ x: 0, y: 0 });
  const lookAtCur = useRef(new THREE.Vector3(...roomGeo.cameras.seated.target));

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.current.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  useFrame((_, dt) => {
    const pose = roomGeo.cameras[spot] ?? roomGeo.cameras.seated;
    const cam = camera as THREE.PerspectiveCamera;
    const k = 1 - Math.exp(-dt * (reduced ? 24 : 3.8));
    const sway = reduced ? 0 : spot === 'seated' ? 0.16 : 0.06;

    const targetPos = new THREE.Vector3(
      pose.pos[0]! + pointer.current.x * sway,
      pose.pos[1]! - pointer.current.y * (sway * 0.5),
      pose.pos[2]!,
    );
    const targetLook = new THREE.Vector3(pose.target[0]!, pose.target[1]!, pose.target[2]!);

    cam.position.lerp(targetPos, k);
    lookAtCur.current.lerp(targetLook, k);
    cam.fov += (pose.fov - cam.fov) * k;
    cam.updateProjectionMatrix();
    cam.lookAt(lookAtCur.current);
  });

  return null;
}

export function BakedNookScene({
  works,
  spot,
  pulledBookId,
  highlightBookId,
  reduced,
  onOpen,
  onJournal,
  onPickBook,
  onPickPortal,
  onClearPull,
  onHover,
}: {
  works: WorkSummary[];
  spot: CameraSpot;
  pulledBookId: string | null;
  highlightBookId: string | null;
  reduced: boolean;
  onOpen: (id: Exclude<HotspotId, 'settings' | 'journal'>) => void;
  onJournal: () => void;
  onPickBook: (id: string) => void;
  onPickPortal: (workId: string) => void;
  onClearPull: () => void;
  onHover: (label: string | null) => void;
}) {
  const [ready, setReady] = useState(false);

  return (
    <div className="fixed inset-0 z-0" data-v1-scene data-ready={ready}>
      <Canvas
        dpr={[1, 1.5]}
        camera={{ fov: 56, near: 0.1, far: 40, position: roomGeo.cameras.seated.pos as [number, number, number] }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.08 }}
        onCreated={() => setReady(true)}
      >
        <color attach="background" args={['#0E0A08']} />
        <ambientLight intensity={0.55} color="#FFE5BE" />
        <hemisphereLight args={['#FFE0B2', '#2A180F', 0.85]} />
        {/* Warm central chandelier glow */}
        <pointLight position={[0, 2.7, -0.35]} intensity={5.4} distance={10} decay={1.5} color="#FFD496" />
        {/* Warm grazing fill onto the left walnut bookcase wall */}
        <directionalLight position={[2.2, 2.0, 0.8]} intensity={0.95} color="#FFD49C" />
        {/* Subtle daylight / moonlight rim entering through the Gothic window */}
        <directionalLight position={[1.1, 2.2, -3.5]} intensity={0.75} color="#A6C2ED" />
        <Environment resolution={128} frames={1} environmentIntensity={0.48}>
          <Lightformer form="ring" intensity={2.2} color="#FFCF86" position={[0, 3.2, -0.3]} rotation={[Math.PI / 2, 0, 0]} scale={[3, 3, 1]} />
          <Lightformer form="rect" intensity={2.8} color="#FF9238" position={[3.6, 0.9, -0.85]} rotation={[0, -Math.PI / 2, 0]} scale={[2.2, 1.6, 1]} />
          <Lightformer form="rect" intensity={1.5} color="#8BA6D9" position={[1.05, 1.8, -3.4]} scale={[1.8, 2.4, 1]} />
          <Lightformer form="rect" intensity={1.4} color="#F2C88B" position={[-3.2, 1.9, -0.4]} rotation={[0, Math.PI / 2, 0]} scale={[3.4, 1.4, 1]} />
        </Environment>
        <SmoothCameraRig spot={spot} reduced={reduced} />

        <Suspense fallback={null}>
          <BakedRoomShell onBackgroundClick={onClearPull} />
          <GothicWindowExterior onOpen={() => onOpen('window')} onHover={onHover} />
          <InteractiveRoomProps reduced={reduced} onOpen={onOpen} onJournal={onJournal} onHover={onHover} />
          <PortalBookNooks
            shelvesY={roomGeo.bookcase.shelvesY}
            frontX={roomGeo.bookcase.frontX}
            rowHeight={roomGeo.bookcase.rowHeight}
            reduced={reduced}
            onHover={onHover}
            onPick={onPickPortal}
          />
          <NookBookshelf3D
            works={works}
            bays={roomGeo.bookcase.bays}
            shelvesY={roomGeo.bookcase.shelvesY}
            frontX={roomGeo.bookcase.frontX}
            pulledId={pulledBookId}
            highlightId={highlightBookId}
            reduced={reduced}
            onHover={onHover}
            onPick={onPickBook}
          />
        </Suspense>

        {!reduced && <Sparkles count={45} scale={[5.4, 2.8, 4.4]} position={[0, 1.5, -0.3]} size={1.5} speed={0.18} opacity={0.35} color="#F7D794" />}
      </Canvas>
    </div>
  );
}

useGLTF.preload('/models/v1/nook-room.glb');
