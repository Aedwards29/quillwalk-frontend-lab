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

/** Our real Blender PBR room shell + rug + chandelier + animated pleated velvet curtains */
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
    curtainL.current = scene.getObjectByName('CurtainLeft') ?? null;
    curtainR.current = scene.getObjectByName('CurtainRight') ?? null;
    for (const c of [curtainL.current, curtainR.current]) {
      c?.traverse((n) => {
        if ((n as THREE.Mesh).isMesh) {
          const mat = (n as THREE.Mesh).material as THREE.MeshStandardMaterial;
          if (mat) {
            mat.side = THREE.DoubleSide;
            mat.roughness = 0.88;
            mat.needsUpdate = true;
          }
        }
      });
    }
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
    if (ladderRef.current && !reduced) {
      ladderRef.current.position.z = -1.16 + Math.sin(t * 0.15) * 0.05;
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
