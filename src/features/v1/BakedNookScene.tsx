import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, Sparkles, useGLTF } from '@react-three/drei';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { WorkSummary } from '../../adapters/contracts';
import type { HotspotId } from '../sanctuary/rooms';
import { FIRE_COLOURS, LAMP_COLOURS, useEnvironment } from '../../state/environment';
import { usePreferences } from '../../state/preferences';
import { sceneImage } from '../sanctuary/windowScenes';
import { NookBookshelf3D } from './NookBookshelf3D';
import { PortalBookNooks } from './PortalBookNooks';
import { getBookClothNormalMap, getPhotographicPBR } from '../v3/pbrMaps';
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

/** Our Blender PBR room shell upgraded with real Sobel normal/roughness maps & crushed-velvet MeshPhysicalMaterial drapes */
function BakedRoomShell({
  reduced,
  onBackgroundClick,
  onToggleCurtains,
  onHover,
}: {
  reduced: boolean;
  onBackgroundClick: () => void;
  onToggleCurtains: () => void;
  onHover: (label: string | null) => void;
}) {
  const { scene } = useGLTF('/models/v1/nook-room.glb');
  const curtainL = useRef<THREE.Object3D | null>(null);
  const curtainR = useRef<THREE.Object3D | null>(null);
  const closedProg = useRef(0);

  useEffect(() => {
    const walnutPBR = getPhotographicPBR('/art/variations/walnut-matte.jpg', 1, 1, 1.8, 0.62);
    const stonePBR = getPhotographicPBR('/art/variations/carved-stone.jpg', 1, 1, 2.0, 0.86);
    const brickPBR = getPhotographicPBR('/art/variations/hearth-brick.jpg', 1, 1, 2.2, 0.94);
    const velvetPBR = getPhotographicPBR('/art/variations/velvet-drapes.jpg', 1, 1, 1.7, 0.9);
    const clothNormal = getBookClothNormalMap();

    curtainL.current = scene.getObjectByName('CurtainLeft') ?? null;
    curtainR.current = scene.getObjectByName('CurtainRight') ?? null;

    scene.traverse((n) => {
      const mesh = n as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.receiveShadow = true;
      const mat = mesh.material as THREE.MeshStandardMaterial | undefined;
      if (!mat) return;

      if (mesh.name === 'CurtainLeft' || mesh.name === 'CurtainRight' || mat.name === 'VelvetGreen') {
        mesh.castShadow = true;
        mesh.material = new THREE.MeshPhysicalMaterial({
          map: velvetPBR.map,
          normalMap: velvetPBR.normalMap,
          normalScale: new THREE.Vector2(0.85, 0.85),
          roughnessMap: velvetPBR.roughnessMap,
          color: new THREE.Color('#2E4D3B'),
          roughness: 0.92,
          metalness: 0.0,
          sheen: 1.0,
          sheenRoughness: 0.44,
          sheenColor: new THREE.Color('#5A8268'),
          side: THREE.DoubleSide,
        });
      } else if (mat.name.startsWith('Walnut') || mat.name === 'OakFloor') {
        mat.normalMap = walnutPBR.normalMap;
        mat.normalScale = mat.name === 'OakFloor' ? new THREE.Vector2(0.32, 0.32) : new THREE.Vector2(0.45, 0.45);
        mat.roughnessMap = walnutPBR.roughnessMap;
        mat.roughness = mat.name === 'OakFloor' ? 0.80 : 0.76;
        mat.color.set(mat.name === 'OakFloor' ? '#A89482' : '#C8B8A6');
        mat.needsUpdate = true;
      } else if (mat.name === 'Limestone') {
        mat.normalMap = stonePBR.normalMap;
        mat.normalScale = new THREE.Vector2(0.85, 0.85);
        mat.roughnessMap = stonePBR.roughnessMap;
        mat.roughness = 0.88;
        mat.needsUpdate = true;
      } else if (mat.name === 'FireboxBrick') {
        mat.normalMap = brickPBR.normalMap;
        mat.normalScale = new THREE.Vector2(1.0, 1.0);
        mat.roughness = 0.96;
        mat.needsUpdate = true;
      } else if (mat.name === 'PersianRug' || mat.name === 'DeskLeather') {
        mat.normalMap = clothNormal;
        mat.normalScale = new THREE.Vector2(0.32, 0.32);
        if (mat.name === 'DeskLeather') {
          mat.color.set('#1E3A2B');
          mat.roughness = 0.78;
        }
        mat.needsUpdate = true;
      }
    });
  }, [scene]);

  useFrame((state, dt) => {
    const wantClosed = useEnvironment.getState().curtains === 'closed' ? 1 : 0;
    const speed = reduced ? 24 : 4.2;
    closedProg.current += (wantClosed - closedProg.current) * Math.min(1, dt * speed);
    const p = closedProg.current;
    // Scale X from 1.0 (open, gathered on sides) to 2.92 (pleated drapes overlap seamlessly from top to floor!)
    const sx = 1.0 + p * 1.92;
    // Subtle breeze breath when open
    const sway = !reduced && p < 0.2 ? Math.sin(state.clock.elapsedTime * 1.1) * 0.012 : 0;
    if (curtainL.current) curtainL.current.scale.set(sx + sway, 1, 1 + p * 0.08);
    if (curtainR.current) curtainR.current.scale.set(sx - sway, 1, 1 + p * 0.08);
  });

  return (
    <primitive
      object={scene}
      onPointerOver={(e: { stopPropagation: () => void; object: THREE.Object3D }) => {
        const name = e.object?.name ?? '';
        if (name === 'CurtainLeft' || name === 'CurtainRight') {
          e.stopPropagation();
          const closed = useEnvironment.getState().curtains === 'closed';
          onHover(closed ? 'Velvet curtains · Click to draw open' : 'Velvet curtains · Click to draw shut');
          document.body.style.cursor = 'pointer';
        }
      }}
      onPointerOut={(e: { object: THREE.Object3D }) => {
        const name = e.object?.name ?? '';
        if (name === 'CurtainLeft' || name === 'CurtainRight') {
          onHover(null);
          document.body.style.cursor = '';
        }
      }}
      onClick={(e: { stopPropagation: () => void; object: THREE.Object3D }) => {
        const name = e.object?.name ?? '';
        if (name === 'CurtainLeft' || name === 'CurtainRight') {
          e.stopPropagation();
          onToggleCurtains();
          return;
        }
        onBackgroundClick();
      }}
    />
  );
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

      {/* Precision Architectural Walnut & Brass Rolling Ladder (seated flush on brass rail x=-2.70, y=2.66; feet at x=-2.14 — 34cm clear of credenza & zero shelf clash!) */}
      <group
        ref={ladderRef}
        position={[0, 0, 1.40]}
        {...hoverProps('Rolling walnut library ladder · Visit the bookshelf', () => onOpen('bookshelf'))}
      >
        {(() => {
          const topX = -2.63;
          const topY = 2.68;
          const botX = -2.14;
          const botY = 0.0;
          const dx = botX - topX; // +0.49
          const dy = topY - botY; // 2.68
          const len = Math.hypot(dx, dy);
          const tiltZ = Math.atan2(dx, dy); // ~0.181 rad outward lean
          const midX = (topX + botX) / 2;
          const midY = (topY + botY) / 2;
          const halfW = 0.165;
          const steps = 8;

          return (
            <>
              {/* Twin sculpted walnut side stiles */}
              {([-halfW, halfW] as const).map((dz) => (
                <group key={dz}>
                  <mesh position={[midX, midY, dz]} rotation={[0, 0, tiltZ]} castShadow receiveShadow>
                    <boxGeometry args={[0.058, len, 0.028]} />
                    <meshStandardMaterial color="#3A2114" roughness={0.44} metalness={0.06} />
                  </mesh>
                  {/* Curved brass hook bracket + pulley wheel seated cleanly ON the brass rail (x=-2.70, y=2.66) */}
                  <mesh position={[-2.665, 2.685, dz]} castShadow>
                    <boxGeometry args={[0.09, 0.018, 0.022]} />
                    <meshStandardMaterial color="#C89E4A" roughness={0.30} metalness={0.88} />
                  </mesh>
                  <mesh position={[-2.70, 2.688, dz]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                    <cylinderGeometry args={[0.026, 0.026, 0.018, 16]} />
                    <meshStandardMaterial color="#DFB864" roughness={0.26} metalness={0.90} />
                  </mesh>
                  <mesh position={[-2.718, 2.658, dz]} castShadow>
                    <boxGeometry args={[0.014, 0.056, 0.020]} />
                    <meshStandardMaterial color="#B98E3E" roughness={0.32} metalness={0.86} />
                  </mesh>
                  {/* Brushed brass floor shoe resting flush on oak floorboards */}
                  <mesh position={[botX, 0.024, dz]} castShadow>
                    <boxGeometry args={[0.072, 0.048, 0.036]} />
                    <meshStandardMaterial color="#B88E3F" roughness={0.34} metalness={0.85} />
                  </mesh>
                </group>
              ))}

              {/* 8 perfectly level walnut treads with brushed brass front nosing & support tie rods */}
              {Array.from({ length: steps }, (_, i) => {
                const frac = (i + 1) / (steps + 1);
                const sy = botY + frac * dy;
                const sx = botX - frac * dx;
                return (
                  <group key={i} position={[sx, sy, 0]}>
                    <mesh castShadow receiveShadow>
                      <boxGeometry args={[0.088, 0.022, halfW * 2 - 0.012]} />
                      <meshStandardMaterial color="#4A2B1A" roughness={0.42} metalness={0.05} />
                    </mesh>
                    {/* Brass front non-slip tread bead */}
                    <mesh position={[0.042, 0.010, 0]}>
                      <boxGeometry args={[0.008, 0.006, halfW * 2 - 0.024]} />
                      <meshStandardMaterial color="#D4AA56" roughness={0.28} metalness={0.88} />
                    </mesh>
                    {/* Under-tread brass tension rod */}
                    <mesh position={[0, -0.022, 0]} rotation={[Math.PI / 2, 0, 0]}>
                      <cylinderGeometry args={[0.0045, 0.0045, halfW * 2, 8]} />
                      <meshStandardMaterial color="#BA9040" roughness={0.32} metalness={0.86} />
                    </mesh>
                  </group>
                );
              })}
            </>
          );
        })()}
      </group>

      {/* Fireplace Grate + Charred Logs + Glowing Embers + Volumetric Flames */}
      <group position={[3.32, 0.10, -0.85]} rotation={[0, -Math.PI / 2, 0]} {...hoverProps('The hearth & mantelpiece', () => onOpen('mantel'))}>
        <StandingModel url="/models/room/fire-grate.glb" height={0.28} />
        {/* Charred oak logs & glowing coal bed */}
        <mesh position={[0, 0.15, 0.02]} rotation={[0.1, 0.25, Math.PI / 2 - 0.15]}>
          <cylinderGeometry args={[0.048, 0.056, 0.56, 10]} />
          <meshStandardMaterial color="#24150E" roughness={0.95} />
        </mesh>
        <mesh position={[-0.04, 0.19, -0.04]} rotation={[-0.2, -0.4, Math.PI / 2 + 0.18]}>
          <cylinderGeometry args={[0.04, 0.048, 0.52, 10]} />
          <meshStandardMaterial color="#1E110B" roughness={0.95} />
        </mesh>
        <mesh position={[0, 0.09, -0.05]} scale={[0.84, 0.22, 0.56]}>
          <sphereGeometry args={[0.20, 12, 8]} />
          <meshBasicMaterial color="#C8380C" toneMapped={false} />
        </mesh>
        <mesh ref={flameMesh} position={[0, 0.38, 0]} material={flameMat}>
          <planeGeometry args={[0.62, 0.68, 8, 12]} />
        </mesh>
        <mesh position={[0, 0.35, 0]} rotation={[0, Math.PI / 3, 0]} material={flameMat}>
          <planeGeometry args={[0.52, 0.60, 8, 12]} />
        </mesh>
        <mesh position={[0, 0.34, 0]} rotation={[0, -Math.PI / 3, 0]} material={flameMat}>
          <planeGeometry args={[0.48, 0.54, 8, 12]} />
        </mesh>
        <pointLight ref={fireLight} position={[0, 0.42, 0.52]} intensity={4.8} distance={7.2} color="#ff7a24" />
        {!reduced && <Sparkles count={28} scale={[0.5, 0.72, 0.38]} position={[0, 0.4, 0]} size={1.9} speed={0.9} color="#FFAE48" />}
      </group>
    </group>
  );
}

/** Live animated exterior world behind the open Gothic window mullions (changes instantly on scene/hour/weather!) */
function GothicWindowExterior({
  reduced,
  onOpen,
  onHover,
}: {
  reduced: boolean;
  onOpen: () => void;
  onHover: (l: string | null) => void;
}) {
  const sceneId = useEnvironment((s) => s.scene);
  const time = useEnvironment((s) => s.time);
  const weather = useEnvironment((s) => s.weather);
  const animateAtmos = useEnvironment((s) => s.animateAtmosphere);
  const lightning = useEnvironment((s) => s.lightning);

  const url = sceneImage(sceneId, time);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const imgReady = useRef(false);

  const { canvas, tex } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 768;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return { canvas: c, tex: t };
  }, []);

  // Load new painting whenever destination OR time of day changes
  useEffect(() => {
    let alive = true;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!alive) return;
      imgRef.current = img;
      imgReady.current = true;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        tex.needsUpdate = true;
      }
    };
    img.src = url;
    return () => { alive = false; };
  }, [url, canvas, tex]);

  // Pre-seeded weather particles for rain, snow, clouds, embers, and stars
  const drops = useMemo(
    () =>
      Array.from({ length: 72 }, (_, i) => ({
        x: ((i * 73) % 512),
        y: ((i * 131) % 768),
        speed: 320 + (i % 5) * 75,
        len: 18 + (i % 4) * 9,
        size: 1.6 + (i % 3) * 1.1,
        phase: i * 0.7,
      })),
    [],
  );

  const frameAccum = useRef(0);
  const flashRef = useRef(0);

  useFrame((state, dt) => {
    if (!imgReady.current || !imgRef.current) return;
    frameAccum.current += dt;
    // Update canvas at ~24 fps for silky animation with negligible CPU overhead
    if (frameAccum.current < 1 / 24) return;
    const step = frameAccum.current;
    frameAccum.current = 0;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const W = canvas.width;
    const H = canvas.height;
    const t = state.clock.elapsedTime;
    const live = animateAtmos && !reduced;
    const isSpace = sceneId === 'moonbase' || sceneId === 'departure' || sceneId === 'spacebattle';

    // 1. Subtle breathing pan of the painted backdrop so the horizon feels genuinely alive
    const driftX = live ? Math.sin(t * 0.16) * 10 : 0;
    const driftY = live ? Math.cos(t * 0.12) * 5 : 0;
    ctx.drawImage(imgRef.current, -14 + driftX, -8 + driftY, W + 28, H + 16);

    // 2. Time / weather atmospheric tint
    if (!isSpace) {
      if (weather === 'storm') {
        ctx.fillStyle = 'rgba(18, 26, 44, 0.34)';
        ctx.fillRect(0, 0, W, H);
      } else if (weather === 'rain' || weather === 'cloudy') {
        ctx.fillStyle = 'rgba(28, 38, 56, 0.22)';
        ctx.fillRect(0, 0, W, H);
      }
    }

    // 3. Drifting cloud / valley mist wisps across the upper half
    if (!isSpace && live) {
      for (let i = 0; i < 4; i++) {
        const cx = ((t * (12 + i * 5) + i * 165) % (W + 240)) - 120;
        const cy = 95 + i * 58;
        const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 115);
        grad.addColorStop(0, weather === 'storm' ? 'rgba(160, 178, 205, 0.22)' : 'rgba(255, 245, 224, 0.16)');
        grad.addColorStop(1, 'rgba(255, 245, 224, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(cx - 120, cy - 60, 240, 120);
      }
    }

    // 4. Water / horizon shimmer ribbons on sunlit earth worlds
    if (!isSpace && live && (sceneId === 'countryside' || sceneId === 'harbour' || sceneId === 'valley')) {
      ctx.fillStyle = time === 'night' ? 'rgba(170, 205, 255, 0.12)' : 'rgba(255, 232, 176, 0.14)';
      for (let i = 0; i < 6; i++) {
        const sx = 60 + ((i * 83 + Math.sin(t * 0.9 + i) * 26) % (W - 120));
        const sy = H * 0.64 + i * 32;
        ctx.fillRect(sx, sy, 36 + Math.sin(t * 2.1 + i) * 14, 2.5);
      }
    }

    // 5. Siege & Dragon fire embers OR Space twinkling stars
    if (live && (sceneId === 'siege' || sceneId === 'dragon')) {
      for (let i = 0; i < 24; i++) {
        const d = drops[i]!;
        const ey = H - ((d.y + t * 55) % (H * 0.85));
        const ex = (d.x + Math.sin(t * 1.8 + d.phase) * 22 + W) % W;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 165, 65, 0.85)' : 'rgba(255, 224, 130, 0.78)';
        ctx.beginPath();
        ctx.arc(ex, ey, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (live && isSpace) {
      for (let i = 0; i < 36; i++) {
        const d = drops[i]!;
        const alpha = 0.25 + 0.75 * Math.abs(Math.sin(t * 1.4 + d.phase));
        ctx.fillStyle = `rgba(225, 240, 255, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.size * 0.85, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 6. Live Rain Streaks, Falling Snowflakes & Soft Distant Lightning
    if (!isSpace && live && (weather === 'rain' || weather === 'storm')) {
      ctx.strokeStyle = 'rgba(210, 228, 252, 0.42)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (const d of drops) {
        const ry = (d.y + t * d.speed) % (H + 40) - 20;
        const rx = (d.x - t * (d.speed * 0.22) + W * 20) % W;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 6, ry + d.len);
      }
      ctx.stroke();

      if (weather === 'storm' && lightning) {
        if (Math.sin(t * 0.9) > 0.985) flashRef.current = 0.55;
        flashRef.current = Math.max(0, flashRef.current - step * 1.4);
        if (flashRef.current > 0.01) {
          ctx.fillStyle = `rgba(220, 236, 255, ${flashRef.current.toFixed(2)})`;
          ctx.fillRect(0, 0, W, H);
        }
      }
    } else if (!isSpace && live && weather === 'snow') {
      ctx.fillStyle = 'rgba(245, 250, 255, 0.82)';
      for (const d of drops) {
        const sy = (d.y + t * (d.speed * 0.16)) % (H + 20) - 10;
        const sx = (d.x + Math.sin(t * 0.9 + d.phase) * 28 + W) % W;
        ctx.beginPath();
        ctx.arc(sx, sy, d.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    tex.needsUpdate = true;
  });

  return (
    <group
      onPointerOver={(e) => { e.stopPropagation(); onHover('At the Gothic window · Change world & weather'); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { onHover(null); document.body.style.cursor = ''; }}
      onClick={(e) => { e.stopPropagation(); onOpen(); }}
    >
      {/* Live animated exterior sky/world plane standing behind the real 3D Gothic window mullions */}
      <mesh position={[1.05, 1.80, -4.8]}>
        <planeGeometry args={[3.4, 4.2]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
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

/** Studio Glass volumetric light shafts entering from the Gothic window, fading smoothly when curtains close. */
function GothicWindowLightShafts({ reduced }: { reduced: boolean }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uColor: { value: new THREE.Color('#FFDDA8') },
          uOpen: { value: 1 },
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          varying vec2 vUv;
          uniform float uTime;
          uniform vec3 uColor;
          uniform float uOpen;
          void main() {
            float mullion1 = smoothstep(0.03, 0.14, abs(vUv.x - 0.34));
            float mullion2 = smoothstep(0.03, 0.14, abs(vUv.x - 0.66));
            float edges = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
            float lengthFade = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.08, vUv.y);
            float shimmer = 0.86 + 0.14 * sin(vUv.x * 8.0 + uTime * 0.45);
            float alpha = edges * lengthFade * mullion1 * mullion2 * shimmer * 0.16 * uOpen;
            gl_FragColor = vec4(uColor, alpha);
          }
        `,
      }),
    [],
  );

  const openRef = useRef(1);
  const targetCol = useMemo(() => new THREE.Color('#FFDDA8'), []);

  useFrame((state, dt) => {
    const env = useEnvironment.getState();
    const wantOpen = env.curtains === 'closed' ? 0 : 1;
    openRef.current += (wantOpen - openRef.current) * Math.min(1, dt * 4.0);
    const timeHex =
      env.time === 'morning'
        ? '#FFC996'
        : env.time === 'afternoon'
          ? '#FFF0CE'
          : env.time === 'sunset'
            ? '#FFAD74'
            : '#8EB4F0';
    targetCol.set(timeHex);
    mat.uniforms.uColor!.value.lerp(targetCol, Math.min(1, dt * 3.5));
    const strength = env.time === 'afternoon' ? 1.15 : env.time === 'night' ? 0.72 : 0.95;
    mat.uniforms.uOpen!.value = openRef.current * strength;
    if (!reduced) mat.uniforms.uTime!.value = state.clock.elapsedTime;
  });

  return (
    <group position={[0.92, 1.48, -1.96]} rotation={[-0.58, -0.18, 0.06]}>
      <mesh material={mat}>
        <planeGeometry args={[1.45, 2.85]} />
      </mesh>
      <mesh position={[0.04, -0.05, 0.22]} rotation={[0, 0.12, 0]} material={mat}>
        <planeGeometry args={[1.38, 2.65]} />
      </mesh>
    </group>
  );
}

/** Optical glass reflection + animated raindrops strictly on the Gothic window pane when raining/storming. */
function GothicWindowGlass({ reduced }: { reduced: boolean }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uRain: { value: 0 },
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          varying vec2 vUv;
          uniform float uTime;
          uniform float uRain;
          float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          void main() {
            float sheen = exp(-pow((vUv.x * 0.8 + vUv.y * 0.6 - 0.72) * 5.4, 2.0)) * 0.08;
            vec3 col = vec3(0.84, 0.90, 0.98);
            float alpha = sheen;
            if (uRain > 0.01) {
              vec2 st = vUv * vec2(26.0, 16.0);
              vec2 id = floor(st);
              float n = hash(id);
              float dropY = fract(st.y + uTime * (0.24 + n * 0.30) + n * 6.28);
              float dropX = fract(st.x) - 0.5 - sin(dropY * 6.28 + n * 8.0) * 0.07;
              float bead = smoothstep(0.14, 0.03, length(vec2(dropX * 1.4, (dropY - 0.24) * 1.8)));
              float trail = smoothstep(0.05, 0.0, abs(dropX)) * smoothstep(0.24, 0.85, dropY) * (1.0 - dropY) * 0.36;
              alpha += (bead * 0.32 + trail * 0.18) * step(0.46, n) * uRain;
              col = mix(col, vec3(0.95, 0.98, 1.0), bead * uRain);
            }
            gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.44));
          }
        `,
      }),
    [],
  );

  useFrame((state, dt) => {
    const w = useEnvironment.getState().weather;
    const wantRain = w === 'rain' || w === 'storm' ? 1 : 0;
    mat.uniforms.uRain!.value += (wantRain - mat.uniforms.uRain!.value) * Math.min(1, dt * 4);
    if (!reduced) mat.uniforms.uTime!.value = state.clock.elapsedTime;
  });

  return (
    <mesh position={[1.05, 1.75, -3.00]} material={mat}>
      <planeGeometry args={[1.38, 2.18]} />
    </mesh>
  );
}

/**
 * Physical 3D Achievement Trophy & Literary Relic Display standing along the carved limestone mantelpiece.
 * Showcases where earned Quillwalk wax seals & trophies will stand inside your sanctuary!
 */
function AchievementTrophyMantel({
  reduced,
  onHover,
  onOpenAchievements,
}: {
  reduced: boolean;
  onHover: (label: string | null) => void;
  onOpenAchievements: () => void;
}) {
  const orreryRef = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (!reduced && orreryRef.current) orreryRef.current.rotation.y += dt * 0.42;
  });

  // Mantel shelf top sits at y = 1.46, x = 2.94, spanning z = -0.35..-1.35 (between the outer candles)
  const trophies = [
    { z: -0.45, name: 'I. First Crossing — Brass Compass Relic (Coming Soon)', kind: 'compass' as const },
    { z: -0.65, name: 'II. Candlelit Vigil — Gilded Lantern Trophy (Coming Soon)', kind: 'lantern' as const },
    { z: -0.85, name: 'III. Keeper of Five Worlds — Miniature Orrery (Coming Soon)', kind: 'orrery' as const },
    { z: -1.05, name: 'V. Patron of the Press — Crimson Wax Seal Stand (Coming Soon)', kind: 'seal' as const },
    { z: -1.25, name: 'VIII. Master Archivist — Glass Chalice Trophy (Coming Soon)', kind: 'chalice' as const },
  ];

  return (
    <group position={[2.93, 1.46, 0]}>
      {trophies.map((t) => (
        <group
          key={t.z}
          position={[0, 0, t.z]}
          onPointerOver={(e) => {
            e.stopPropagation();
            onHover(`${t.name} · Click to view in Journal`);
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            onHover(null);
            document.body.style.cursor = '';
          }}
          onClick={(e) => {
            e.stopPropagation();
            onOpenAchievements();
          }}
        >
          {/* Beveled walnut & brass trophy plinth */}
          <mesh position={[0, 0.015, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.11, 0.03, 0.11]} />
            <meshStandardMaterial color="#2C1910" roughness={0.55} />
          </mesh>
          <mesh position={[-0.056, 0.015, 0]}>
            <boxGeometry args={[0.004, 0.014, 0.068]} />
            <meshStandardMaterial color="#D4AA54" roughness={0.3} metalness={0.88} />
          </mesh>

          {t.kind === 'compass' && (
            <group position={[0, 0.085, 0]}>
              <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
                <torusGeometry args={[0.044, 0.007, 10, 24]} />
                <meshStandardMaterial color="#CFA452" roughness={0.28} metalness={0.9} />
              </mesh>
              <mesh castShadow>
                <octahedronGeometry args={[0.024, 0]} />
                <meshStandardMaterial color="#E6C374" roughness={0.24} metalness={0.92} />
              </mesh>
            </group>
          )}

          {t.kind === 'lantern' && (
            <group position={[0, 0.095, 0]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.034, 0.038, 0.11, 6]} />
                <meshPhysicalMaterial
                  color="#FFE2A4"
                  roughness={0.12}
                  metalness={0.14}
                  clearcoat={1}
                  clearcoatRoughness={0.08}
                  transparent
                  opacity={0.76}
                  emissive="#FFAE4A"
                  emissiveIntensity={0.55}
                />
              </mesh>
              <mesh position={[0, 0.068, 0]} castShadow>
                <coneGeometry args={[0.046, 0.036, 6]} />
                <meshStandardMaterial color="#BA9040" roughness={0.32} metalness={0.88} />
              </mesh>
            </group>
          )}

          {t.kind === 'orrery' && (
            <group ref={orreryRef} position={[0, 0.115, 0]}>
              <mesh rotation={[0.4, 0, 0]} castShadow>
                <torusGeometry args={[0.058, 0.0045, 8, 24]} />
                <meshStandardMaterial color="#D6AE5A" roughness={0.26} metalness={0.9} />
              </mesh>
              <mesh rotation={[-0.5, 0.8, 0]} castShadow>
                <torusGeometry args={[0.044, 0.004, 8, 24]} />
                <meshStandardMaterial color="#C89B46" roughness={0.3} metalness={0.9} />
              </mesh>
              <mesh>
                <sphereGeometry args={[0.018, 12, 12]} />
                <meshStandardMaterial color="#F2CC74" roughness={0.22} metalness={0.85} emissive="#D49830" emissiveIntensity={0.3} />
              </mesh>
            </group>
          )}

          {t.kind === 'seal' && (
            <group position={[0, 0.088, 0]} rotation={[0, -Math.PI / 2, 0]}>
              <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
                <cylinderGeometry args={[0.046, 0.048, 0.016, 20]} />
                <meshStandardMaterial color="#8A202D" roughness={0.42} metalness={0.08} />
              </mesh>
              <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.009]}>
                <torusGeometry args={[0.036, 0.004, 8, 20]} />
                <meshStandardMaterial color="#DFB864" roughness={0.28} metalness={0.9} />
              </mesh>
            </group>
          )}

          {t.kind === 'chalice' && (
            <group position={[0, 0.095, 0]}>
              <mesh position={[0, -0.04, 0]} castShadow>
                <cylinderGeometry args={[0.012, 0.032, 0.05, 16]} />
                <meshStandardMaterial color="#C49A48" roughness={0.3} metalness={0.88} />
              </mesh>
              <mesh position={[0, 0.025, 0]} castShadow>
                <cylinderGeometry args={[0.046, 0.018, 0.095, 20]} />
                <meshPhysicalMaterial
                  color="#DFECFA"
                  roughness={0.08}
                  metalness={0.22}
                  clearcoat={1}
                  clearcoatRoughness={0.05}
                  transparent
                  opacity={0.68}
                />
              </mesh>
            </group>
          )}
        </group>
      ))}
    </group>
  );
}

export function BakedNookScene({
  works,
  spot,
  pulledBookId,
  highlightBookId,
  reduced,
  onOpen,
  onJournal,
  onOpenAchievements,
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
  onOpenAchievements: () => void;
  onPickBook: (id: string) => void;
  onPickPortal: (workId: string) => void;
  onClearPull: () => void;
  onHover: (label: string | null) => void;
}) {
  const [ready, setReady] = useState(false);

  return (
    <div className="fixed inset-0 z-0" data-v1-scene data-ready={ready}>
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ fov: 56, near: 0.1, far: 40, position: roomGeo.cameras.seated.pos as [number, number, number] }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.04 }}
        onCreated={() => setReady(true)}
      >
        <color attach="background" args={['#0E0A08']} />
        <ambientLight intensity={0.42} color="#FFE5BE" />
        <hemisphereLight args={['#FFE2B8', '#1F120A', 0.76]} />
        {/* Warm central chandelier glow */}
        <pointLight position={[0, 2.75, -0.35]} intensity={4.8} distance={10} decay={1.55} color="#FFD496" />
        {/* Architectural grazing key light onto the walnut bookcase & desk with crisp soft shadows */}
        <directionalLight
          position={[2.2, 2.4, 0.9]}
          intensity={1.12}
          color="#FFD8A4"
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0004}
        />
        {/* Crisp daylight / moonlight rim entering through the Gothic window */}
        <directionalLight position={[1.1, 2.3, -3.5]} intensity={0.9} color="#A6C4F0" />
        <Environment resolution={128} frames={1} environmentIntensity={0.48}>
          <Lightformer form="ring" intensity={2.2} color="#FFCF86" position={[0, 3.2, -0.3]} rotation={[Math.PI / 2, 0, 0]} scale={[3, 3, 1]} />
          <Lightformer form="rect" intensity={2.8} color="#FF9238" position={[3.6, 0.9, -0.85]} rotation={[0, -Math.PI / 2, 0]} scale={[2.2, 1.6, 1]} />
          <Lightformer form="rect" intensity={1.7} color="#9BB6E6" position={[1.05, 1.8, -3.4]} scale={[1.8, 2.4, 1]} />
          <Lightformer form="rect" intensity={1.3} color="#F2C88B" position={[-3.2, 1.9, -0.4]} rotation={[0, Math.PI / 2, 0]} scale={[3.4, 1.4, 1]} />
        </Environment>
        <SmoothCameraRig spot={spot} reduced={reduced} />

        <Suspense fallback={null}>
          <BakedRoomShell
            reduced={reduced}
            onBackgroundClick={onClearPull}
            onToggleCurtains={() => {
              const cur = useEnvironment.getState();
              cur.setCurtains(cur.curtains === 'closed' ? 'open' : 'closed');
            }}
            onHover={onHover}
          />
          <GothicWindowExterior reduced={reduced} onOpen={() => onOpen('window')} onHover={onHover} />
          <GothicWindowGlass reduced={reduced} />
          <GothicWindowLightShafts reduced={reduced} />
          <InteractiveRoomProps reduced={reduced} onOpen={onOpen} onJournal={onJournal} onHover={onHover} />
          <AchievementTrophyMantel reduced={reduced} onHover={onHover} onOpenAchievements={onOpenAchievements} />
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
          {/* Subtle architectural floor grounding shadows beneath desk & rolling ladder (baked once for 60fps) */}
          <ContactShadows
            frames={1}
            position={[-0.5, 0.012, -0.2]}
            opacity={0.44}
            scale={7.2}
            blur={2.4}
            far={1.6}
            resolution={512}
            color="#090503"
          />
        </Suspense>

        {!reduced && <Sparkles count={45} scale={[5.4, 2.8, 4.4]} position={[0, 1.5, -0.3]} size={1.5} speed={0.18} opacity={0.35} color="#F7D794" />}
      </Canvas>
    </div>
  );
}

useGLTF.preload('/models/v1/nook-room.glb');
