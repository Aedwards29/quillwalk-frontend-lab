import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, Sparkles } from '@react-three/drei';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { StoreEdition } from '../../fixtures/storeCatalogue';
import type { UploadedBook } from '../../state/shelf';
import {
  getEditionTextures,
  getFillerSpineTexture,
  getJournalTextures,
  getPagesTexture,
} from './proceduralBooks';

export type WindowWeather = 'sunlit' | 'golden' | 'rain' | 'snow' | 'moon';
export type IndoorLampMode = 'warm' | 'dim' | 'off';

export interface StudioShelfEntry {
  kind: 'journal' | 'edition' | 'upload';
  id: string;
  title: string;
  author: string;
  subtitle: string;
  edition?: StoreEdition;
  upload?: UploadedBook;
  cloth: string;
  foil: string;
  thickness: number;
  heightFactor: number;
}

interface PlacedBook {
  kind: 'journal' | 'edition' | 'upload' | 'filler';
  id: string;
  entry?: StudioShelfEntry;
  x: number;
  width: number;
  height: number;
  depth: number;
  tiltZ: number;
  cloth: string;
  variant: number;
}

interface WeatherLightSpec {
  wallTint: string;
  windowKeyColor: string;
  windowKeyIntensity: number;
  ambientColor: string;
  ambientIntensity: number;
  shaftColor: string;
  shaftStrength: number;
  envIntensity: number;
  exposure: number;
}

const WEATHER_SPECS: Record<WindowWeather, WeatherLightSpec> = {
  sunlit: {
    wallTint: '#3B322A',
    windowKeyColor: '#FFF0D0',
    windowKeyIntensity: 2.35,
    ambientColor: '#F6E8D4',
    ambientIntensity: 0.62,
    shaftColor: '#FFE8BA',
    shaftStrength: 0.42,
    envIntensity: 0.72,
    exposure: 1.08,
  },
  golden: {
    wallTint: '#36261D',
    windowKeyColor: '#FFB35C',
    windowKeyIntensity: 2.55,
    ambientColor: '#E8B88C',
    ambientIntensity: 0.52,
    shaftColor: '#FFB254',
    shaftStrength: 0.52,
    envIntensity: 0.66,
    exposure: 1.06,
  },
  rain: {
    wallTint: '#252B33',
    windowKeyColor: '#8FB2D9',
    windowKeyIntensity: 1.35,
    ambientColor: '#9FB6CE',
    ambientIntensity: 0.42,
    shaftColor: '#98BCE6',
    shaftStrength: 0.16,
    envIntensity: 0.52,
    exposure: 1.02,
  },
  snow: {
    wallTint: '#2E343E',
    windowKeyColor: '#C8DEFA',
    windowKeyIntensity: 1.75,
    ambientColor: '#CBDDF2',
    ambientIntensity: 0.54,
    shaftColor: '#D6E8FF',
    shaftStrength: 0.24,
    envIntensity: 0.62,
    exposure: 1.05,
  },
  moon: {
    wallTint: '#1D2230',
    windowKeyColor: '#8CB0F2',
    windowKeyIntensity: 1.45,
    ambientColor: '#7C94C2',
    ambientIntensity: 0.34,
    shaftColor: '#A8C6FF',
    shaftStrength: 0.36,
    envIntensity: 0.46,
    exposure: 1.0,
  },
};

const LAMP_INTENSITY: Record<IndoorLampMode, number> = {
  warm: 3.75,
  dim: 1.45,
  off: 0.0,
};

const FILLER_COLOURS = ['#3B231A', '#22342A', '#1E2B3D', '#4A1F28', '#2F2238', '#52361D'];

// Architectural window opening constants (real physical opening in the back room wall!)
const WIN_X = -1.68;
const WIN_Y = 0.68;
const WIN_W = 1.24;
const WIN_H = 1.66;
const WALL_Z = -0.56;

/** Procedural grained walnut wood texture for the architectural shelf & window trim. */
function useWalnutTexture(): THREE.CanvasTexture {
  return useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#3B2316';
    ctx.fillRect(0, 0, 512, 128);
    for (let y = 0; y < 128; y++) {
      const wave = Math.sin(y * 0.19) * 0.5 + Math.sin(y * 0.53) * 0.25;
      ctx.fillStyle =
        wave > 0
          ? `rgba(96, 58, 34, ${(0.12 + wave * 0.14).toFixed(3)})`
          : `rgba(20, 10, 5, ${(0.14 - wave * 0.12).toFixed(3)})`;
      ctx.fillRect(0, y, 512, 1);
    }
    for (let i = 0; i < 42; i++) {
      const y = (i * 19) % 128;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(130, 84, 50, 0.16)' : 'rgba(16, 8, 4, 0.22)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(170, y + Math.sin(i) * 5, 340, y - Math.cos(i) * 5, 512, y);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 1);
    return tex;
  }, []);
}

/**
 * Live animated exterior sky & weather strictly OUTSIDE the recessed architectural window (z = -1.32).
 * Rain & snow fall OUTSIDE the window glass — never inside the room or onto the books!
 */
function WindowExteriorWorld({
  weather,
  reduced,
}: {
  weather: WindowWeather;
  reduced: boolean;
}) {
  const { canvas, tex } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 680;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return { canvas: c, tex: t };
  }, []);

  const particles = useMemo(
    () =>
      Array.from({ length: 84 }, (_, i) => ({
        x: (i * 67) % 512,
        y: (i * 113) % 680,
        speed: 360 + (i % 5) * 80,
        len: 22 + (i % 4) * 11,
        r: 1.5 + (i % 3) * 1.15,
        phase: i * 0.85,
      })),
    [],
  );

  const accum = useRef(0);

  useFrame((state, dt) => {
    accum.current += dt;
    if (accum.current < 1 / 24) return;
    accum.current = 0;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const W = canvas.width;
    const H = canvas.height;
    const t = reduced ? 0 : state.clock.elapsedTime;

    // 1. Exterior sky gradient per weather preset
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    if (weather === 'sunlit') {
      sky.addColorStop(0, '#5E92C6');
      sky.addColorStop(0.52, '#A7CBE5');
      sky.addColorStop(0.82, '#F2DFC0');
      sky.addColorStop(1, '#D7BA95');
    } else if (weather === 'golden') {
      sky.addColorStop(0, '#3C2A4D');
      sky.addColorStop(0.38, '#9A4D46');
      sky.addColorStop(0.72, '#E8924C');
      sky.addColorStop(1, '#F7CA79');
    } else if (weather === 'rain') {
      sky.addColorStop(0, '#1B2534');
      sky.addColorStop(0.55, '#2E3D52');
      sky.addColorStop(0.85, '#415064');
      sky.addColorStop(1, '#26303E');
    } else if (weather === 'snow') {
      sky.addColorStop(0, '#445873');
      sky.addColorStop(0.55, '#7E96B3');
      sky.addColorStop(0.84, '#B9CBE0');
      sky.addColorStop(1, '#D4E1EE');
    } else {
      // moonlit night
      sky.addColorStop(0, '#090E1E');
      sky.addColorStop(0.58, '#131D38');
      sky.addColorStop(0.88, '#1F2F52');
      sky.addColorStop(1, '#121A2E');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // 2. Celestial body (sun / sunset orb / crescent moon + twinkling stars)
    if (weather === 'sunlit') {
      const sun = ctx.createRadialGradient(140, 150, 10, 140, 150, 170);
      sun.addColorStop(0, 'rgba(255, 252, 232, 0.95)');
      sun.addColorStop(0.28, 'rgba(255, 236, 184, 0.55)');
      sun.addColorStop(1, 'rgba(255, 236, 184, 0)');
      ctx.fillStyle = sun;
      ctx.fillRect(0, 0, W, H);
    } else if (weather === 'golden') {
      const sun = ctx.createRadialGradient(230, 385, 16, 230, 385, 210);
      sun.addColorStop(0, 'rgba(255, 244, 198, 0.98)');
      sun.addColorStop(0.32, 'rgba(255, 174, 86, 0.62)');
      sun.addColorStop(1, 'rgba(255, 140, 64, 0)');
      ctx.fillStyle = sun;
      ctx.fillRect(0, 0, W, H);
    } else if (weather === 'moon') {
      // Twinkling night stars
      for (let i = 0; i < 42; i++) {
        const p = particles[i]!;
        if (p.y > H * 0.72) continue;
        const a = 0.25 + 0.72 * Math.abs(Math.sin(t * 1.1 + p.phase));
        ctx.fillStyle = `rgba(226, 238, 255, ${a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }
      // Moon glow + crisp disc
      const mg = ctx.createRadialGradient(340, 165, 14, 340, 165, 145);
      mg.addColorStop(0, 'rgba(232, 242, 255, 0.95)');
      mg.addColorStop(0.26, 'rgba(162, 196, 255, 0.35)');
      mg.addColorStop(1, 'rgba(130, 168, 240, 0)');
      ctx.fillStyle = mg;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#F2F6FF';
      ctx.beginPath();
      ctx.arc(340, 165, 26, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Soft drifting exterior clouds
    const cloudCol =
      weather === 'rain'
        ? 'rgba(120, 140, 168, 0.28)'
        : weather === 'golden'
          ? 'rgba(255, 206, 152, 0.32)'
          : weather === 'moon'
            ? 'rgba(136, 164, 218, 0.16)'
            : 'rgba(255, 252, 246, 0.42)';
    for (let i = 0; i < 5; i++) {
      const cx = ((t * (10 + i * 3.5) + i * 140) % (W + 280)) - 140;
      const cy = 110 + i * 54;
      const cg = ctx.createRadialGradient(cx, cy, 14, cx, cy, 120);
      cg.addColorStop(0, cloudCol);
      cg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = cg;
      ctx.fillRect(cx - 120, cy - 55, 240, 110);
    }

    // 4. Layered painterly exterior hills + soft Georgian library rooftops & cypress silhouettes
    const farHill =
      weather === 'sunlit'
        ? 'rgba(116, 134, 152, 0.55)'
        : weather === 'golden'
          ? 'rgba(118, 68, 72, 0.58)'
          : weather === 'snow'
            ? 'rgba(130, 148, 170, 0.65)'
            : 'rgba(32, 44, 66, 0.65)';
    ctx.fillStyle = farHill;
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, H * 0.68);
    ctx.bezierCurveTo(130, H * 0.60, 260, H * 0.65, 390, H * 0.59);
    ctx.bezierCurveTo(450, H * 0.57, 490, H * 0.61, 512, H * 0.64);
    ctx.lineTo(512, H);
    ctx.closePath();
    ctx.fill();

    // Foreground architectural roofs & gentle garden trees
    ctx.fillStyle =
      weather === 'sunlit'
        ? '#58636B'
        : weather === 'golden'
          ? '#342028'
          : weather === 'snow'
            ? '#526378'
            : '#141B26';
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, H * 0.76);
    ctx.lineTo(82, H * 0.76);
    ctx.lineTo(82, H * 0.71);
    ctx.lineTo(134, H * 0.67);
    ctx.lineTo(186, H * 0.71);
    ctx.lineTo(186, H * 0.77);
    ctx.lineTo(270, H * 0.77);
    ctx.lineTo(270, H * 0.69);
    ctx.lineTo(340, H * 0.65);
    ctx.lineTo(410, H * 0.69);
    ctx.lineTo(410, H * 0.75);
    ctx.lineTo(512, H * 0.75);
    ctx.lineTo(512, H);
    ctx.closePath();
    ctx.fill();

    // Soft warm distant townhouse windows at night / rain / golden hour
    if (weather === 'rain' || weather === 'moon' || weather === 'golden') {
      ctx.fillStyle = weather === 'golden' ? 'rgba(255, 216, 138, 0.58)' : 'rgba(255, 206, 122, 0.82)';
      const litWins: [number, number][] = [
        [104, H * 0.74],
        [124, H * 0.74],
        [144, H * 0.74],
        [296, H * 0.72],
        [318, H * 0.72],
        [340, H * 0.72],
        [362, H * 0.72],
        [318, H * 0.79],
      ];
      for (const [wx, wy] of litWins) {
        ctx.fillRect(wx, wy, 8, 13);
      }
    }

    // 5. Outdoor rain streaks OR outdoor falling snow (strictly OUTSIDE the window!)
    if (weather === 'rain') {
      ctx.strokeStyle = 'rgba(205, 224, 248, 0.48)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (const p of particles) {
        const ry = ((p.y + t * p.speed) % (H + 40)) - 20;
        const rx = (p.x - t * (p.speed * 0.24) + W * 24) % W;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 7, ry + p.len);
      }
      ctx.stroke();
    } else if (weather === 'snow') {
      ctx.fillStyle = 'rgba(246, 250, 255, 0.88)';
      for (const p of particles) {
        const sy = ((p.y + t * (p.speed * 0.16)) % (H + 20)) - 10;
        const sx = (p.x + Math.sin(t * 0.85 + p.phase) * 26 + W) % W;
        ctx.beginPath();
        ctx.arc(sx, sy, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    tex.needsUpdate = true;
  });

  return (
    <mesh position={[WIN_X, WIN_Y, -1.32]}>
      <planeGeometry args={[WIN_W + 0.55, WIN_H + 0.6]} />
      <meshBasicMaterial map={tex} toneMapped={false} />
    </mesh>
  );
}

/**
 * Translucent architectural window glass pane strictly inside the window frame (z = -0.71).
 * Renders subtle glass specular sheen + animated wet raindrops ONLY on the window pane when raining!
 */
function WindowGlassPane({
  weather,
  reduced,
}: {
  weather: WindowWeather;
  reduced: boolean;
}) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uRain: { value: 0 },
          uFrost: { value: 0 },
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
          uniform float uFrost;

          float hash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
          }

          void main() {
            // Subtle architectural glass diagonal reflection
            float sheen = exp(-pow((vUv.x * 0.9 + vUv.y * 0.55 - 0.72) * 5.2, 2.0)) * 0.09;
            float edgeCondense = (1.0 - smoothstep(0.0, 0.16, min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y))));

            vec3 col = vec3(0.84, 0.90, 0.98);
            float alpha = sheen + edgeCondense * 0.05;

            // Glistening animated raindrops trickling down the window glass ONLY when raining!
            if (uRain > 0.01) {
              vec2 grid = vec2(22.0, 12.0);
              vec2 st = vUv * grid;
              vec2 id = floor(st);
              float n = hash(id);
              float dropY = fract(st.y + uTime * (0.28 + n * 0.35) + n * 6.28);
              float dropX = fract(st.x) - 0.5 - sin(dropY * 6.28 + n * 9.0) * 0.08;
              float bead = smoothstep(0.16, 0.04, length(vec2(dropX * 1.4, (dropY - 0.25) * 1.8)));
              float trail = smoothstep(0.06, 0.0, abs(dropX)) * smoothstep(0.25, 0.85, dropY) * (1.0 - dropY) * 0.45;
              float mask = step(0.42, n);
              alpha += (bead * 0.34 + trail * 0.22) * mask * uRain + edgeCondense * 0.12 * uRain;
              col = mix(col, vec3(0.92, 0.96, 1.0), bead * uRain);
            }

            // Soft winter frost rim ONLY when snowing
            if (uFrost > 0.01) {
              alpha += edgeCondense * 0.22 * uFrost;
              col = mix(col, vec3(0.92, 0.96, 1.0), edgeCondense * uFrost);
            }

            gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.52));
          }
        `,
      }),
    [],
  );

  useFrame((state, dt) => {
    const wantRain = weather === 'rain' ? 1 : 0;
    const wantFrost = weather === 'snow' ? 1 : 0;
    mat.uniforms.uRain!.value += (wantRain - mat.uniforms.uRain!.value) * Math.min(1, dt * 4);
    mat.uniforms.uFrost!.value += (wantFrost - mat.uniforms.uFrost!.value) * Math.min(1, dt * 4);
    if (!reduced) mat.uniforms.uTime!.value = state.clock.elapsedTime;
  });

  return (
    <mesh position={[WIN_X, WIN_Y, -0.71]} material={mat}>
      <planeGeometry args={[WIN_W - 0.04, WIN_H - 0.04]} />
    </mesh>
  );
}

/**
 * Real physical 3D Venetian Blinds seated inside the recessed architectural window!
 * Dragging the blinds slider physically lowers all 18 slats from the valance AND tilts them shut.
 */
function VenetianBlinds3D({
  blinds,
  reduced,
}: {
  blinds: number; // 0 = raised open, 1 = lowered & tilted shut
  reduced: boolean;
}) {
  const slatCount = 18;
  const slatRefs = useRef<(THREE.Mesh | null)[]>([]);
  const cordL = useRef<THREE.Mesh>(null);
  const cordR = useRef<THREE.Mesh>(null);
  const smoothBlinds = useRef(blinds);

  const topY = WIN_Y + WIN_H / 2 - 0.05;
  const fullDrop = WIN_H - 0.09;

  useFrame((_, dt) => {
    const k = reduced ? 1 : 1 - Math.exp(-dt * 7.5);
    smoothBlinds.current += (blinds - smoothBlinds.current) * k;
    const b = smoothBlinds.current;

    // Blinds lower across 0..0.78 and tilt flat closed across 0.25..1.0
    const dropFrac = Math.min(1, 0.07 + b * 0.93);
    const currentDrop = fullDrop * dropFrac;
    const slatPitch = currentDrop / slatCount;
    const tiltX = THREE.MathUtils.lerp(0.18, Math.PI * 0.45, Math.min(1, Math.max(0, (b - 0.12) / 0.88)));

    for (let i = 0; i < slatCount; i++) {
      const m = slatRefs.current[i];
      if (!m) continue;
      m.position.y = topY - (i + 1) * slatPitch;
      m.rotation.x = tiltX;
    }

    if (cordL.current && cordR.current) {
      cordL.current.scale.y = Math.max(0.05, dropFrac);
      cordL.current.position.y = topY - currentDrop / 2;
      cordR.current.scale.y = Math.max(0.05, dropFrac);
      cordR.current.position.y = topY - currentDrop / 2;
    }
  });

  return (
    <group position={[WIN_X, 0, -0.61]}>
      {/* Top architectural walnut blind valance box */}
      <mesh position={[0, topY + 0.02, 0.01]} castShadow>
        <boxGeometry args={[WIN_W - 0.02, 0.055, 0.07]} />
        <meshStandardMaterial color="#2C1A10" roughness={0.5} />
      </mesh>

      {/* Twin vertical lift cords */}
      <mesh ref={cordL} position={[-WIN_W * 0.34, topY - fullDrop / 2, 0.005]}>
        <boxGeometry args={[0.005, fullDrop, 0.004]} />
        <meshStandardMaterial color="#8A7660" roughness={0.85} />
      </mesh>
      <mesh ref={cordR} position={[WIN_W * 0.34, topY - fullDrop / 2, 0.005]}>
        <boxGeometry args={[0.005, fullDrop, 0.004]} />
        <meshStandardMaterial color="#8A7660" roughness={0.85} />
      </mesh>

      {/* 18 real 3D movable Venetian blind slats */}
      {Array.from({ length: slatCount }, (_, i) => (
        <mesh
          key={i}
          ref={(el) => {
            slatRefs.current[i] = el;
          }}
          position={[0, topY - (i + 1) * 0.04, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[WIN_W - 0.05, 0.006, 0.054]} />
          <meshStandardMaterial color="#4D3322" roughness={0.58} metalness={0.05} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Diagonal volumetric light shafts slanting FROM the recessed left window INTO the interior room.
 * Physically dimmed & sliced as you close the 3D Venetian blinds!
 */
function WindowLightShafts({
  weather,
  blinds,
  reduced,
}: {
  weather: WindowWeather;
  blinds: number;
  reduced: boolean;
}) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uColor: { value: new THREE.Color('#FFE8BA') },
          uStrength: { value: 0.42 },
          uBlinds: { value: blinds },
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
          uniform float uStrength;
          uniform float uBlinds;
          void main() {
            // Slanted rays streaming left-to-right from the window panes
            float ray1 = exp(-pow((vUv.y - 0.72 + vUv.x * 0.34) * 5.2, 2.0));
            float ray2 = exp(-pow((vUv.y - 0.46 + vUv.x * 0.34) * 5.4, 2.0)) * 0.85;
            float ray3 = exp(-pow((vUv.y - 0.22 + vUv.x * 0.34) * 5.6, 2.0)) * 0.55;
            float rays = ray1 + ray2 + ray3;

            // Horizontal slat bands appear as blinds lower, then fade cleanly to zero when closed shut
            float slats = smoothstep(0.18, 0.82, sin((vUv.y * 18.0 + vUv.x * 2.5) * 3.14159));
            float blindSlice = mix(1.0, 0.2 + 0.65 * slats, smoothstep(0.05, 0.65, uBlinds));
            float openFactor = pow(max(0.0, 1.0 - uBlinds * 1.04), 1.4);

            float horizFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.18, vUv.x);
            float vertFade = smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
            float drift = 0.90 + 0.10 * sin(vUv.x * 7.0 - uTime * 0.45);

            float alpha = rays * blindSlice * openFactor * horizFade * vertFade * drift * uStrength;
            gl_FragColor = vec4(uColor, clamp(alpha, 0.0, 0.48));
          }
        `,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const targetCol = useMemo(() => new THREE.Color(), []);

  useFrame((state, dt) => {
    const spec = WEATHER_SPECS[weather];
    targetCol.set(spec.shaftColor);
    mat.uniforms.uColor!.value.lerp(targetCol, Math.min(1, dt * 4));
    mat.uniforms.uStrength!.value += (spec.shaftStrength - mat.uniforms.uStrength!.value) * Math.min(1, dt * 4);
    mat.uniforms.uBlinds!.value += (blinds - mat.uniforms.uBlinds!.value) * Math.min(1, dt * 7);
    if (!reduced) mat.uniforms.uTime!.value = state.clock.elapsedTime;
  });

  return (
    <group position={[-0.25, 0.60, -0.18]} rotation={[0, -0.12, 0]}>
      <mesh material={mat}>
        <planeGeometry args={[3.1, 1.85]} />
      </mesh>
      <mesh position={[0.15, -0.06, 0.34]} material={mat}>
        <planeGeometry args={[2.8, 1.65]} />
      </mesh>
    </group>
  );
}

/** Physical Sculpted 3D Hardcover Book (with real cover art, overhanging boards, gilded pages & Journal ribbon). */
function SculptedHardcover({
  vol,
  selected,
  hovered,
  anySelected,
  reduced,
  cameraTargetX,
  dragRot,
  onHover,
  onSelect,
}: {
  vol: PlacedBook;
  selected: boolean;
  hovered: boolean;
  anySelected: boolean;
  reduced: boolean;
  cameraTargetX: React.MutableRefObject<number>;
  dragRot: React.MutableRefObject<{ x: number; y: number }>;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
}) {
  const group = useRef<THREE.Group>(null);
  const selProg = useRef(0);
  const peekProg = useRef(0);

  const mats = useMemo(() => {
    const pagesTex = getPagesTexture();
    const pageMat = new THREE.MeshStandardMaterial({
      map: pagesTex,
      roughness: 0.78,
      metalness: 0.04,
      color: '#FAF0DC',
    });

    if (vol.kind === 'journal') {
      const tex = getJournalTextures();
      return {
        front: new THREE.MeshStandardMaterial({ map: tex.front, roughness: 0.56, metalness: 0.16 }),
        back: new THREE.MeshStandardMaterial({ map: tex.back, roughness: 0.62, metalness: 0.12 }),
        spine: new THREE.MeshStandardMaterial({ map: tex.spine, roughness: 0.54, metalness: 0.18 }),
        edge: new THREE.MeshStandardMaterial({ color: '#441E14', roughness: 0.64, metalness: 0.1 }),
        pages: pageMat,
      };
    }

    if (vol.kind === 'edition' && vol.entry?.edition) {
      const tex = getEditionTextures(vol.entry.edition);
      return {
        front: new THREE.MeshStandardMaterial({ map: tex.front, roughness: 0.54, metalness: 0.14 }),
        back: new THREE.MeshStandardMaterial({ map: tex.back, roughness: 0.64, metalness: 0.1 }),
        spine: new THREE.MeshStandardMaterial({ map: tex.spine, roughness: 0.58, metalness: 0.16 }),
        edge: new THREE.MeshStandardMaterial({ color: vol.cloth, roughness: 0.68, metalness: 0.08 }),
        pages: pageMat,
      };
    }

    if (vol.kind === 'upload' && vol.entry?.upload) {
      const u = vol.entry.upload;
      const tex = getEditionTextures({
        id: u.id,
        title: u.title,
        author: u.author,
        year: new Date().getFullYear(),
        blurb: 'Bound locally in your personal Quillwalk library.',
        editionNo: 'OWN',
        binding: 'Personal Linen Binding',
        coverArt: '',
        cover: { cloth: u.cloth, foil: u.foil, ink: '#1B1410', pattern: 'rules' },
        spineLabelBg: '#1C130E',
      });
      return {
        front: new THREE.MeshStandardMaterial({ map: tex.front, roughness: 0.62, metalness: 0.1 }),
        back: new THREE.MeshStandardMaterial({ map: tex.back, roughness: 0.66, metalness: 0.08 }),
        spine: new THREE.MeshStandardMaterial({ map: tex.spine, roughness: 0.62, metalness: 0.12 }),
        edge: new THREE.MeshStandardMaterial({ color: u.cloth, roughness: 0.72, metalness: 0.06 }),
        pages: pageMat,
      };
    }

    const fSpine = getFillerSpineTexture(vol.cloth, '#C9A258', vol.variant);
    const clothMat = new THREE.MeshStandardMaterial({ color: vol.cloth, roughness: 0.76, metalness: 0.05 });
    return {
      front: clothMat,
      back: clothMat,
      spine: new THREE.MeshStandardMaterial({ map: fSpine, roughness: 0.68, metalness: 0.12 }),
      edge: clothMat,
      pages: pageMat,
    };
  }, [vol]);

  const frontBoardMats = useMemo(
    () => [mats.edge, mats.front, mats.edge, mats.edge, mats.edge, mats.edge],
    [mats],
  );
  const backBoardMats = useMemo(
    () => [mats.back, mats.edge, mats.edge, mats.edge, mats.edge, mats.edge],
    [mats],
  );

  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    const speed = reduced ? 24 : 5.6;
    const wantSel = selected ? 1 : 0;
    const wantPeek = hovered && !selected ? 1 : 0;
    selProg.current += (wantSel - selProg.current) * (1 - Math.exp(-dt * speed));
    peekProg.current += (wantPeek - peekProg.current) * (1 - Math.exp(-dt * (speed * 1.4)));

    const p = selProg.current;
    const e = p * p * (3 - 2 * p);
    const k = peekProg.current;

    const restX = vol.x;
    const restY = vol.height / 2 + 0.002;
    const restZ = anySelected && !selected ? -0.18 : -0.10;

    // Position the inspected book cleanly relative to the current scrolled camera X!
    const inspX = cameraTargetX.current - 0.42;
    const inspY = 0.44 + (reduced ? 0 : Math.sin(state.clock.elapsedTime * 1.35) * 0.008);
    const inspZ = 0.86;

    g.position.set(
      THREE.MathUtils.lerp(restX, inspX, e),
      THREE.MathUtils.lerp(restY + k * 0.022, inspY, e),
      THREE.MathUtils.lerp(restZ + k * 0.22, inspZ, e),
    );

    const targetRotY = e * (Math.PI / 2 - 0.26 + dragRot.current.y);
    const targetRotX = e * (0.04 + dragRot.current.x) - k * 0.055;
    const targetRotZ = vol.tiltZ * (1 - e);
    g.rotation.set(targetRotX, targetRotY, targetRotZ);
    g.scale.setScalar(THREE.MathUtils.lerp(1, 1.05, e));
  });

  const interactive = vol.kind !== 'filler';
  const boardT = 0.008;
  const pageW = Math.max(0.02, vol.width - boardT * 2.1);
  const pageH = vol.height - 0.022;
  const pageD = vol.depth - 0.018;

  return (
    <group
      ref={group}
      onPointerOver={(e) => {
        if (!interactive) return;
        e.stopPropagation();
        onHover(vol.id);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        if (!interactive) return;
        onHover(null);
        document.body.style.cursor = '';
      }}
      onClick={(e) => {
        if (!interactive) return;
        e.stopPropagation();
        onSelect(vol.id);
      }}
    >
      <mesh position={[0, 0, -0.004]} material={mats.pages} castShadow receiveShadow>
        <boxGeometry args={[pageW, pageH, pageD]} />
      </mesh>
      <mesh position={[-vol.width / 2 + boardT / 2, 0, 0]} material={frontBoardMats} castShadow receiveShadow>
        <boxGeometry args={[boardT, vol.height, vol.depth]} />
      </mesh>
      <mesh position={[vol.width / 2 - boardT / 2, 0, 0]} material={backBoardMats} castShadow receiveShadow>
        <boxGeometry args={[boardT, vol.height, vol.depth]} />
      </mesh>
      <mesh
        position={[0, 0, vol.depth / 2 - 0.004]}
        scale={[vol.width * 0.51, 1, 0.024]}
        material={mats.spine}
        castShadow
        receiveShadow
      >
        <cylinderGeometry args={[1, 1, vol.height, 16, 1, false, -Math.PI / 2, Math.PI]} />
      </mesh>

      {vol.kind === 'journal' && (
        <group>
          <mesh position={[0, -vol.height / 2 + 0.01, vol.depth / 2 + 0.022]} rotation={[0.18, 0, 0]}>
            <boxGeometry args={[0.022, 0.14, 0.003]} />
            <meshStandardMaterial color="#8F1D28" roughness={0.62} metalness={0.08} />
          </mesh>
          <mesh position={[-vol.width / 2 - 0.002, 0, -vol.depth / 2 + 0.04]}>
            <boxGeometry args={[0.012, 0.068, 0.048]} />
            <meshStandardMaterial color="#D9B15E" roughness={0.28} metalness={0.86} />
          </mesh>
        </group>
      )}
    </group>
  );
}

/**
 * Full 3D Architectural Reading Study Room:
 * - Left side: Real recessed tall window with 3D Venetian blinds, live outdoor weather, and raindrops strictly on window glass
 * - Center/Right interior wall: Scroll-extending walnut & brass bookshelf with warm overhead brass gallery lamp & sculpted 3D books!
 */
function ArchitecturalStudyRoom({
  entries,
  selectedId,
  hoveredId,
  weather,
  lampMode,
  blinds,
  shelfExtend,
  reduced,
  dragRot,
  onHover,
  onSelect,
  onScrollToStore,
}: {
  entries: StudioShelfEntry[];
  selectedId: string | null;
  hoveredId: string | null;
  weather: WindowWeather;
  lampMode: IndoorLampMode;
  blinds: number;
  shelfExtend: number; // 0 = base room framing, 1 = extended rightward shelf view
  reduced: boolean;
  dragRot: React.MutableRefObject<{ x: number; y: number }>;
  onHover: (id: string | null) => void;
  onSelect: (id: string | null) => void;
  onScrollToStore: () => void;
}) {
  const walnutTex = useWalnutTexture();
  const windowLight = useRef<THREE.DirectionalLight>(null);
  const lampLight1 = useRef<THREE.PointLight>(null);
  const lampLight2 = useRef<THREE.PointLight>(null);
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const wallMat = useRef<THREE.MeshStandardMaterial>(null);
  const shelfPlankRef = useRef<THREE.Group>(null);
  const rightBookendRef = useRef<THREE.Group>(null);
  const extraBayRef = useRef<THREE.Group>(null);
  const cameraTargetX = useRef(0.05);
  const smoothExtend = useRef(shelfExtend);

  // Place books starting cleanly to the right of the architectural window (window ends at x = -1.06)
  const { volumes, booksStartX, booksEndX } = useMemo(() => {
    const out: PlacedBook[] = [];
    const startX = -0.78;
    let cursor = startX;

    // 1 quiet antique bookend volume on left flank
    const lw = 0.088;
    out.push({
      kind: 'filler',
      id: 'filler-l-0',
      x: cursor + lw / 2,
      width: lw,
      height: 0.64,
      depth: 0.44,
      tiltZ: 0.03,
      cloth: FILLER_COLOURS[0]!,
      variant: 0,
    });
    cursor += lw + 0.025;

    entries.forEach((entry, idx) => {
      const width = entry.kind === 'journal' ? 0.128 : Math.min(0.132, 0.104 * entry.thickness + (idx % 2) * 0.008);
      const height = entry.kind === 'journal' ? 0.76 : Math.min(0.80, 0.72 * entry.heightFactor + ((idx * 3) % 3) * 0.015);
      out.push({
        kind: entry.kind,
        id: entry.id,
        entry,
        x: cursor + width / 2,
        width,
        height,
        depth: entry.kind === 'journal' ? 0.49 : 0.47,
        tiltZ: 0,
        cloth: entry.cloth,
        variant: idx,
      });
      cursor += width + (entry.kind === 'journal' ? 0.048 : 0.022);
    });

    // 2 quiet collector volumes flanking the right side
    cursor += 0.025;
    for (let i = 0; i < 2; i++) {
      const w = 0.088 + i * 0.016;
      const h = 0.65 - i * 0.04;
      out.push({
        kind: 'filler',
        id: `filler-r-${i}`,
        x: cursor + w / 2,
        width: w,
        height: h,
        depth: 0.44,
        tiltZ: i === 1 ? -0.04 : 0,
        cloth: FILLER_COLOURS[(i + 2) % FILLER_COLOURS.length]!,
        variant: i + 2,
      });
      cursor += w + 0.014;
    }

    return { volumes: out, booksStartX: startX, booksEndX: cursor };
  }, [entries]);

  const baseShelfSpan = Math.max(2.15, booksEndX - booksStartX + 0.45);
  const maxExtraSpan = 2.45; // Mouse scroll physically extends the walnut shelf by +2.45m!

  const tmpColor = useMemo(() => new THREE.Color(), []);

  useFrame(({ camera, gl, clock }, dt) => {
    const spec = WEATHER_SPECS[weather];
    const k = reduced ? 1 : 1 - Math.exp(-dt * 4.2);

    // Smooth mouse-scroll shelf extension
    smoothExtend.current += (shelfExtend - smoothExtend.current) * (reduced ? 1 : 1 - Math.exp(-dt * 6.5));
    const ext = smoothExtend.current;
    const activeShelfLen = baseShelfSpan + ext * maxExtraSpan;
    const shelfLeftEdge = booksStartX - 0.16;

    // Physically telescope the walnut shelf plank & glide the right brass bookend outward!
    if (shelfPlankRef.current) {
      shelfPlankRef.current.scale.x = activeShelfLen;
      shelfPlankRef.current.position.x = shelfLeftEdge + activeShelfLen / 2;
    }
    if (rightBookendRef.current) {
      rightBookendRef.current.position.x = shelfLeftEdge + activeShelfLen - 0.14;
    }
    if (extraBayRef.current) {
      extraBayRef.current.visible = ext > 0.08;
      extraBayRef.current.position.x = booksEndX + 0.48;
    }

    // Update interior room wall tint & exposure based on outdoor weather + blinds
    const blindsOpen = 1 - blinds * 0.78;
    if (wallMat.current) {
      tmpColor.set(spec.wallTint);
      wallMat.current.color.lerp(tmpColor, k);
    }
    gl.toneMappingExposure += (spec.exposure - gl.toneMappingExposure) * k;

    if (windowLight.current) {
      tmpColor.set(spec.windowKeyColor);
      windowLight.current.color.lerp(tmpColor, k);
      windowLight.current.intensity += (spec.windowKeyIntensity * blindsOpen - windowLight.current.intensity) * k;
    }
    if (ambientRef.current) {
      tmpColor.set(spec.ambientColor);
      ambientRef.current.color.lerp(tmpColor, k);
      const lampBoost = lampMode === 'warm' ? 0.16 : lampMode === 'dim' ? 0.08 : 0;
      ambientRef.current.intensity += (spec.ambientIntensity * (0.45 + 0.55 * blindsOpen) + lampBoost - ambientRef.current.intensity) * k;
    }

    // Indoor warm brass shelf lamp lighting (independent of outdoor weather!)
    const lampGoal = LAMP_INTENSITY[lampMode];
    const gentleFlicker = lampMode === 'warm' && !reduced ? 0.97 + Math.sin(clock.elapsedTime * 3.1) * 0.03 : 1;
    if (lampLight1.current) {
      lampLight1.current.intensity += (lampGoal * gentleFlicker - lampLight1.current.intensity) * k;
    }
    if (lampLight2.current) {
      lampLight2.current.intensity += (lampGoal * (0.55 + ext * 0.55) * gentleFlicker - lampLight2.current.intensity) * k;
    }

    // Smooth camera pan along the extended bookshelf as user scrolls!
    const cam = camera as THREE.PerspectiveCamera;
    const panOffset = ext * (maxExtraSpan * 0.78 + Math.max(0, booksEndX - 1.35));
    const focusVol = volumes.find((v) => v.id === (selectedId ?? hoveredId));
    const baseCamX = -0.18 + panOffset;
    const tx = selectedId
      ? Math.max(-0.18, Math.min(baseCamX + 0.25, (focusVol?.x ?? baseCamX) + 0.12))
      : baseCamX + (focusVol ? (focusVol.x - baseCamX) * 0.08 : 0);
    const ty = selectedId ? 0.62 : 0.68;
    const tz = selectedId ? 3.25 : 3.48;

    cam.position.x += (tx - cam.position.x) * k;
    cam.position.y += (ty - cam.position.y) * k;
    cam.position.z += (tz - cam.position.z) * k;
    cameraTargetX.current = cam.position.x;
    cam.lookAt(cam.position.x - 0.06, selectedId ? 0.48 : 0.54, -0.2);
  });

  const spec = WEATHER_SPECS[weather];
  const shelfLeftEdge = booksStartX - 0.16;

  return (
    <>
      <color attach="background" args={['#14110F']} />

      <Environment resolution={128} frames={1} environmentIntensity={spec.envIntensity}>
        <Lightformer form="rect" intensity={2.6} color="#FFE9C6" position={[-3.2, 2.2, 1.4]} rotation={[0, Math.PI / 3, 0]} scale={[3.4, 2.4, 1]} />
        <Lightformer form="rect" intensity={1.7} color="#FFD292" position={[1.2, 2.4, 2.6]} rotation={[Math.PI / 4, 0, 0]} scale={[4.8, 1.5, 1]} />
        <Lightformer form="rect" intensity={1.1} color="#8BAAD6" position={[-2.0, 1.4, -1.6]} scale={[2.0, 2.4, 1]} />
      </Environment>

      <ambientLight ref={ambientRef} intensity={spec.ambientIntensity} color={spec.ambientColor} />

      {/* Natural directional light entering from the left architectural window */}
      <directionalLight
        ref={windowLight}
        position={[-3.8, 2.6, 1.2]}
        intensity={spec.windowKeyIntensity}
        color={spec.windowKeyColor}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
      />

      {/* Independent Indoor Architectural Brass Picture Lamps mounted cleanly above the books */}
      <pointLight ref={lampLight1} position={[0.22, 0.96, 0.14]} intensity={LAMP_INTENSITY[lampMode]} distance={5.8} decay={1.55} color="#FFCB82" />
      <pointLight ref={lampLight2} position={[2.08, 0.96, 0.14]} intensity={LAMP_INTENSITY[lampMode] * 0.72} distance={6.0} decay={1.55} color="#FFCB82" />

      {/* === 1. EXTERIOR WORLD & WEATHER STRICTLY OUTSIDE THE WINDOW === */}
      <WindowExteriorWorld weather={weather} reduced={reduced} />
      <WindowGlassPane weather={weather} reduced={reduced} />
      <VenetianBlinds3D blinds={blinds} reduced={reduced} />

      {/* === 2. REAL 3D ARCHITECTURAL STUDY ROOM ENCLOSURE === */}
      <group onClick={() => onSelect(null)}>
        {/* Back Room Wall constructed from 4 solid architectural segments framing the real open window cutout */}
        {/* Left of window */}
        <mesh position={[-3.42, 0.9, WALL_Z]} receiveShadow>
          <boxGeometry args={[2.24, 4.4, 0.12]} />
          <meshStandardMaterial ref={wallMat} color={spec.wallTint} roughness={0.9} metalness={0.02} />
        </mesh>
        {/* Main Bookshelf Wall (right of window, long enough to support extended scroll!) */}
        <mesh position={[3.94, 0.9, WALL_Z]} receiveShadow>
          <boxGeometry args={[10.0, 4.4, 0.12]} />
          <meshStandardMaterial color={spec.wallTint} roughness={0.9} metalness={0.02} />
        </mesh>
        {/* Below window */}
        <mesh position={[WIN_X, -0.74, WALL_Z]} receiveShadow>
          <boxGeometry args={[WIN_W, 1.18, 0.12]} />
          <meshStandardMaterial color={spec.wallTint} roughness={0.9} metalness={0.02} />
        </mesh>
        {/* Above window */}
        <mesh position={[WIN_X, 2.31, WALL_Z]} receiveShadow>
          <boxGeometry args={[WIN_W, 1.6, 0.12]} />
          <meshStandardMaterial color={spec.wallTint} roughness={0.9} metalness={0.02} />
        </mesh>

        {/* Left return corner wall + ceiling cornice + oak study floor */}
        <mesh position={[-2.72, 0.9, 1.6]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
          <planeGeometry args={[5.0, 4.4]} />
          <meshStandardMaterial color="#251E19" roughness={0.92} />
        </mesh>
        <mesh position={[1.8, -0.96, 1.4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[14, 5.2]} />
          <meshStandardMaterial map={walnutTex} color="#543828" roughness={0.52} />
        </mesh>
        {/* Architectural wall wainscot dado rail & crown cornice */}
        <mesh position={[3.9, -0.34, WALL_Z + 0.075]} receiveShadow>
          <boxGeometry args={[10.0, 0.045, 0.032]} />
          <meshStandardMaterial color="#2B1B12" roughness={0.54} />
        </mesh>
        <mesh position={[1.8, 1.82, WALL_Z + 0.085]}>
          <boxGeometry args={[14.0, 0.08, 0.08]} />
          <meshStandardMaterial color="#24160E" roughness={0.55} />
        </mesh>
        {/* Subtle vertical architectural panel stiles along gallery wall */}
        {[-0.85, 0.65, 2.15, 3.65, 5.15].map((px) => (
          <mesh key={px} position={[px, 0.72, WALL_Z + 0.068]} receiveShadow>
            <boxGeometry args={[0.024, 2.16, 0.016]} />
            <meshStandardMaterial color="#241C17" roughness={0.86} />
          </mesh>
        ))}

        {/* Deep Beveled Architectural Window Frame, Mullions & Walnut Sill */}
        <group position={[WIN_X, WIN_Y, WALL_Z - 0.10]}>
          {/* Deep jambs (left, right, top, bottom) */}
          <mesh position={[-WIN_W / 2 - 0.025, 0, 0]} receiveShadow castShadow>
            <boxGeometry args={[0.06, WIN_H + 0.08, 0.28]} />
            <meshStandardMaterial color="#2D1C12" roughness={0.48} />
          </mesh>
          <mesh position={[WIN_W / 2 + 0.025, 0, 0]} receiveShadow castShadow>
            <boxGeometry args={[0.06, WIN_H + 0.08, 0.28]} />
            <meshStandardMaterial color="#2D1C12" roughness={0.48} />
          </mesh>
          <mesh position={[0, WIN_H / 2 + 0.025, 0]} receiveShadow castShadow>
            <boxGeometry args={[WIN_W + 0.12, 0.06, 0.28]} />
            <meshStandardMaterial color="#2D1C12" roughness={0.48} />
          </mesh>
          {/* Protruding interior window sill ledge */}
          <mesh position={[0, -WIN_H / 2 - 0.025, 0.05]} receiveShadow castShadow>
            <boxGeometry args={[WIN_W + 0.18, 0.055, 0.36]} />
            <meshStandardMaterial map={walnutTex} roughness={0.38} />
          </mesh>
          {/* Slim bronze-walnut window mullions (6-pane architectural grid) */}
          <mesh position={[0, 0, -0.05]}>
            <boxGeometry args={[0.026, WIN_H, 0.032]} />
            <meshStandardMaterial color="#201610" roughness={0.46} metalness={0.22} />
          </mesh>
          {[-0.26, 0.28].map((my) => (
            <mesh key={my} position={[0, my, -0.05]}>
              <boxGeometry args={[WIN_W, 0.024, 0.032]} />
              <meshStandardMaterial color="#201610" roughness={0.46} metalness={0.22} />
            </mesh>
          ))}
        </group>

        {/* Overhead Architectural Brass Gallery Picture Lamp fixtures positioned cleanly below the masthead */}
        {[0.22, 2.08].map((lx) => (
          <group key={lx} position={[lx, 0.99, WALL_Z + 0.07]}>
            <mesh>
              <boxGeometry args={[0.12, 0.036, 0.022]} />
              <meshStandardMaterial color="#B89046" roughness={0.32} metalness={0.88} />
            </mesh>
            <mesh position={[0, 0.008, 0.11]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.007, 0.007, 0.20, 10]} />
              <meshStandardMaterial color="#B89046" roughness={0.32} metalness={0.88} />
            </mesh>
            <mesh position={[0, 0.008, 0.22]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.019, 0.019, 0.48, 14]} />
              <meshStandardMaterial
                color="#C99E4E"
                roughness={0.28}
                metalness={0.88}
                emissive={lampMode === 'off' ? '#000000' : '#FFBA5E'}
                emissiveIntensity={lampMode === 'warm' ? 0.52 : lampMode === 'dim' ? 0.2 : 0}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* Diagonal volumetric window light shafts slanting FROM the window INTO the room */}
      <WindowLightShafts weather={weather} blinds={blinds} reduced={reduced} />

      {/* === 3. SCROLL-EXTENDING WALNUT & BRASS BOOKSHELF === */}
      <group position={[0, -0.048, -0.10]}>
        {/* Dynamically telescoping walnut plank + brushed brass inlay */}
        <group ref={shelfPlankRef} position={[shelfLeftEdge + baseShelfSpan / 2, 0, 0]} scale={[baseShelfSpan, 1, 1]}>
          <mesh receiveShadow castShadow>
            <boxGeometry args={[1, 0.088, 0.68]} />
            <meshStandardMaterial map={walnutTex} roughness={0.36} metalness={0.05} />
          </mesh>
          <mesh position={[0, 0.028, 0.343]}>
            <boxGeometry args={[1, 0.009, 0.008]} />
            <meshStandardMaterial color="#C8A054" roughness={0.28} metalness={0.88} />
          </mesh>
          <mesh position={[0, -0.068, -0.14]} receiveShadow>
            <boxGeometry args={[1, 0.052, 0.36]} />
            <meshStandardMaterial color="#1A100B" roughness={0.82} />
          </mesh>
        </group>

        {/* Architectural wrought-brass under-shelf wall brackets spaced cleanly along the extendable wall */}
        {[-0.65, 0.55, 1.75, 2.95, 4.15].map((bx) => (
          <mesh key={bx} position={[bx, -0.13, -0.22]} castShadow>
            <boxGeometry args={[0.024, 0.16, 0.28]} />
            <meshStandardMaterial color="#9E7938" roughness={0.36} metalness={0.86} />
          </mesh>
        ))}
      </group>

      {/* Grounding ContactShadows across the full extendable shelf span */}
      <ContactShadows
        position={[1.4, 0.001, -0.10]}
        opacity={0.58}
        scale={9.2}
        blur={2.1}
        far={1.1}
        resolution={512}
        color="#0A0604"
      />

      {/* Left & Dynamically Gliding Right Sculpted Brass Bookends */}
      <group position={[booksStartX - 0.055, 0.14, -0.10]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.022, 0.28, 0.34]} />
          <meshStandardMaterial color="#B99148" roughness={0.32} metalness={0.86} />
        </mesh>
        <mesh position={[-0.045, -0.132, 0]} castShadow>
          <boxGeometry args={[0.09, 0.016, 0.34]} />
          <meshStandardMaterial color="#9F7836" roughness={0.36} metalness={0.84} />
        </mesh>
      </group>

      <group ref={rightBookendRef} position={[booksEndX + 0.12, 0.14, -0.10]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.022, 0.28, 0.34]} />
          <meshStandardMaterial color="#B99148" roughness={0.32} metalness={0.86} />
        </mesh>
        <mesh position={[0.045, -0.132, 0]} castShadow>
          <boxGeometry args={[0.09, 0.016, 0.34]} />
          <meshStandardMaterial color="#9F7836" roughness={0.36} metalness={0.84} />
        </mesh>
      </group>

      {/* Sculpted Collector Alcove Plinths & Brass Taper Candle revealed when you extend the shelf with mouse scroll! */}
      <group
        ref={extraBayRef}
        position={[booksEndX + 0.48, 0.0, -0.10]}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHover('__store_bay__');
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          onHover(null);
          document.body.style.cursor = '';
        }}
        onClick={(e) => {
          e.stopPropagation();
          onScrollToStore();
        }}
      >
        {/* Horizontal stack of 2 archival cloth collector volumes awaiting future editions */}
        <mesh position={[0.24, 0.036, 0]} rotation={[0, 0.08, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.42, 0.068, 0.30]} />
          <meshStandardMaterial color="#2C1D18" roughness={0.68} />
        </mesh>
        <mesh position={[0.26, 0.100, 0.01]} rotation={[0, -0.05, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.38, 0.060, 0.27]} />
          <meshStandardMaterial color="#1F3229" roughness={0.68} />
        </mesh>
        {/* Brass library candlestick + warm wax taper resting atop the stack */}
        <group position={[0.28, 0.13, 0.01]}>
          <mesh position={[0, 0.012, 0]} castShadow>
            <cylinderGeometry args={[0.062, 0.072, 0.024, 20]} />
            <meshStandardMaterial color="#C89E4A" roughness={0.28} metalness={0.88} />
          </mesh>
          <mesh position={[0, 0.085, 0]} castShadow>
            <cylinderGeometry args={[0.014, 0.024, 0.13, 16]} />
            <meshStandardMaterial color="#C89E4A" roughness={0.28} metalness={0.88} />
          </mesh>
          <mesh position={[0, 0.22, 0]} castShadow>
            <cylinderGeometry args={[0.018, 0.019, 0.16, 16]} />
            <meshStandardMaterial color="#F2E6CC" roughness={0.78} />
          </mesh>
          <mesh position={[0, 0.325, 0]}>
            <sphereGeometry args={[0.014, 10, 10]} />
            <meshBasicMaterial color="#FFD87D" toneMapped={false} />
          </mesh>
        </group>

        {/* Sculpted smoked-glass studio vessel + brass plaque inviting Bookshop browsing */}
        <group position={[0.92, 0.0, -0.02]}>
          <mesh position={[0, 0.16, 0]} castShadow>
            <cylinderGeometry args={[0.068, 0.095, 0.32, 24]} />
            <meshPhysicalMaterial
              color="#D8E4F0"
              roughness={0.08}
              metalness={0.05}
              transmission={0.78}
              thickness={0.18}
              transparent
              opacity={0.72}
            />
          </mesh>
          <mesh position={[0, 0.008, 0]}>
            <cylinderGeometry args={[0.10, 0.105, 0.016, 24]} />
            <meshStandardMaterial color="#B89044" roughness={0.32} metalness={0.88} />
          </mesh>
        </group>

        {/* Low brass collector reserve rails marking open shelf space for newly bought books */}
        {[1.42, 1.82].map((ox, idx) => (
          <mesh key={idx} position={[ox, 0.006, 0]}>
            <boxGeometry args={[0.24, 0.012, 0.36]} />
            <meshStandardMaterial color="#C89E4A" roughness={0.34} metalness={0.84} transparent opacity={0.42} />
          </mesh>
        ))}
      </group>

      {/* === 4. ALL PHYSICAL 3D BOOKS + EMBOSSED READER'S JOURNAL === */}
      <group>
        {volumes.map((vol) => (
          <SculptedHardcover
            key={vol.id}
            vol={vol}
            selected={selectedId === vol.id}
            hovered={hoveredId === vol.id}
            anySelected={selectedId !== null}
            reduced={reduced}
            cameraTargetX={cameraTargetX}
            dragRot={dragRot}
            onHover={onHover}
            onSelect={(id) => onSelect(selectedId === id ? null : id)}
          />
        ))}
      </group>

      {/* Gentle indoor dust motes floating in the window sunbeam */}
      {!reduced && blinds < 0.85 && (
        <Sparkles
          count={22}
          scale={[2.6, 1.5, 1.2]}
          position={[-0.35, 0.72, 0.12]}
          size={1.25}
          speed={0.18}
          opacity={0.36 * (1 - blinds)}
          color={spec.shaftColor}
        />
      )}
    </>
  );
}

export function StudioShelfHeroCanvas({
  entries,
  selectedId,
  hoveredId,
  weather,
  lampMode,
  blinds,
  shelfExtend,
  reduced,
  dragRot,
  onHover,
  onSelect,
  onScrollToStore,
}: {
  entries: StudioShelfEntry[];
  selectedId: string | null;
  hoveredId: string | null;
  weather: WindowWeather;
  lampMode: IndoorLampMode;
  blinds: number;
  shelfExtend: number;
  reduced: boolean;
  dragRot: React.MutableRefObject<{ x: number; y: number }>;
  onHover: (id: string | null) => void;
  onSelect: (id: string | null) => void;
  onScrollToStore: () => void;
}) {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ fov: 34, near: 0.1, far: 30, position: [-0.18, 0.68, 3.48] }}
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.08,
      }}
    >
      <ArchitecturalStudyRoom
        entries={entries}
        selectedId={selectedId}
        hoveredId={hoveredId}
        weather={weather}
        lampMode={lampMode}
        blinds={blinds}
        shelfExtend={shelfExtend}
        reduced={reduced}
        dragRot={dragRot}
        onHover={onHover}
        onSelect={onSelect}
        onScrollToStore={onScrollToStore}
      />
    </Canvas>
  );
}
