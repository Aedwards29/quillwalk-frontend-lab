import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, RoundedBox, Sparkles } from '@react-three/drei';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { StoreEdition } from '../../fixtures/storeCatalogue';
import type { UploadedBook } from '../../state/shelf';
import {
  getEditionTextures,
  getFillerSpineTexture,
  getJournalTextures,
  getPagesTexture,
} from './proceduralBooks';
import { getBookClothNormalMap, getPageDeckleNormalMap, getPhotographicPBR } from './pbrMaps';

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
  zJitter: number;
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
  windowPhoto: string;
}

const WEATHER_SPECS: Record<WindowWeather, WeatherLightSpec> = {
  sunlit: {
    wallTint: '#C8B8A4',
    windowKeyColor: '#FFF2D6',
    windowKeyIntensity: 2.55,
    ambientColor: '#F5EAD8',
    ambientIntensity: 0.58,
    shaftColor: '#FFECC2',
    shaftStrength: 0.36,
    envIntensity: 0.72,
    exposure: 1.04,
    windowPhoto: '/art/variations/windows/sunlit.webp',
  },
  golden: {
    wallTint: '#B29276',
    windowKeyColor: '#FFB662',
    windowKeyIntensity: 2.7,
    ambientColor: '#E8BFA0',
    ambientIntensity: 0.48,
    shaftColor: '#FFB85E',
    shaftStrength: 0.44,
    envIntensity: 0.66,
    exposure: 1.02,
    windowPhoto: '/art/variations/windows/golden.webp',
  },
  rain: {
    wallTint: '#7A838E',
    windowKeyColor: '#98B4D4',
    windowKeyIntensity: 1.32,
    ambientColor: '#9DB0C4',
    ambientIntensity: 0.4,
    shaftColor: '#A4C0E0',
    shaftStrength: 0.14,
    envIntensity: 0.52,
    exposure: 1.0,
    windowPhoto: '/art/variations/windows/rain.webp',
  },
  snow: {
    wallTint: '#9BA5B2',
    windowKeyColor: '#CFE2FA',
    windowKeyIntensity: 1.85,
    ambientColor: '#D0DFEE',
    ambientIntensity: 0.52,
    shaftColor: '#DDEBFF',
    shaftStrength: 0.22,
    envIntensity: 0.62,
    exposure: 1.03,
    windowPhoto: '/art/variations/windows/snow.webp',
  },
  moon: {
    wallTint: '#4F5A72',
    windowKeyColor: '#8FB2EE',
    windowKeyIntensity: 1.48,
    ambientColor: '#768BB8',
    ambientIntensity: 0.32,
    shaftColor: '#AAC8FF',
    shaftStrength: 0.3,
    envIntensity: 0.45,
    exposure: 0.98,
    windowPhoto: '/art/variations/windows/moon.webp',
  },
};

const LAMP_INTENSITY: Record<IndoorLampMode, number> = {
  warm: 3.6,
  dim: 1.4,
  off: 0.0,
};

const FILLER_COLOURS = ['#3C241B', '#24352B', '#1F2C3E', '#4C2029', '#31233A', '#54381E'];

// Architectural recessed window opening constants
const WIN_X = -1.68;
const WIN_Y = 0.68;
const WIN_W = 1.24;
const WIN_H = 1.66;
const WALL_Z = -0.56;

/**
 * Photorealistic outdoor window view strictly OUTSIDE the recessed window (z = -1.32).
 * Loads genuine architectural photography per weather mode and layers subtle optical depth,
 * drifting atmosphere, falling outdoor rain streaks, or soft winter snow — ZERO cartoon polygons!
 */
function WindowExteriorWorld({
  weather,
  reduced,
}: {
  weather: WindowWeather;
  reduced: boolean;
}) {
  const photoUrl = WEATHER_SPECS[weather].windowPhoto;
  const imgRef = useRef<HTMLImageElement | null>(null);
  const imgReady = useRef(false);

  const { canvas, tex } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 682;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return { canvas: c, tex: t };
  }, []);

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
    img.src = photoUrl;
    return () => {
      alive = false;
    };
  }, [photoUrl, canvas, tex]);

  const particles = useMemo(
    () =>
      Array.from({ length: 92 }, (_, i) => ({
        x: (i * 67) % 512,
        y: (i * 113) % 682,
        speed: 420 + (i % 5) * 90,
        len: 20 + (i % 4) * 12,
        r: 1.3 + (i % 3) * 1.05,
        phase: i * 0.85,
      })),
    [],
  );

  const accum = useRef(0);

  useFrame((state, dt) => {
    if (!imgReady.current || !imgRef.current) return;
    accum.current += dt;
    if (accum.current < 1 / 24) return;
    accum.current = 0;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const W = canvas.width;
    const H = canvas.height;
    const t = reduced ? 0 : state.clock.elapsedTime;

    // 1. Subtle natural breathing sway of the real architectural photograph outside the window
    const driftX = Math.sin(t * 0.18) * 6;
    const driftY = Math.cos(t * 0.14) * 3;
    ctx.drawImage(imgRef.current, -10 + driftX, -6 + driftY, W + 20, H + 12);

    // 2. Subtle atmospheric sunlight bloom / drifting mist strictly outdoors
    if (weather === 'sunlit' || weather === 'golden') {
      const gx = weather === 'sunlit' ? W * 0.72 + Math.sin(t * 0.3) * 16 : W * 0.65;
      const gy = weather === 'sunlit' ? H * 0.22 : H * 0.38;
      const glow = ctx.createRadialGradient(gx, gy, 10, gx, gy, 240);
      glow.addColorStop(
        0,
        weather === 'sunlit' ? 'rgba(255, 250, 230, 0.28)' : 'rgba(255, 198, 120, 0.32)',
      );
      glow.addColorStop(1, 'rgba(255, 240, 200, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);
    } else if (weather === 'rain') {
      // Soft overcast mist veil + realistic fine slanted falling rain outside the courtyard
      ctx.fillStyle = 'rgba(22, 32, 46, 0.16)';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(214, 228, 246, 0.36)';
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      for (const p of particles) {
        const ry = ((p.y + t * p.speed) % (H + 40)) - 20;
        const rx = (p.x - t * (p.speed * 0.22) + W * 24) % W;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 6, ry + p.len);
      }
      ctx.stroke();
    } else if (weather === 'snow') {
      ctx.fillStyle = 'rgba(246, 250, 255, 0.82)';
      for (const p of particles) {
        const sy = ((p.y + t * (p.speed * 0.14)) % (H + 20)) - 10;
        const sx = (p.x + Math.sin(t * 0.8 + p.phase) * 24 + W) % W;
        ctx.beginPath();
        ctx.arc(sx, sy, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (weather === 'moon') {
      // Subtle twinkling stars in upper third of the moonlit Oxford courtyard sky
      for (let i = 0; i < 24; i++) {
        const p = particles[i]!;
        if (p.y > H * 0.38) continue;
        const a = 0.2 + 0.65 * Math.abs(Math.sin(t * 1.1 + p.phase));
        ctx.fillStyle = `rgba(226, 238, 255, ${a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.1, 0, Math.PI * 2);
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
 * Renders subtle optical glass reflection + glistening raindrops ONLY on the glass when raining!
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
            float sheen = exp(-pow((vUv.x * 0.9 + vUv.y * 0.55 - 0.72) * 5.6, 2.0)) * 0.08;
            float edgeCondense = (1.0 - smoothstep(0.0, 0.14, min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y))));

            vec3 col = vec3(0.86, 0.91, 0.98);
            float alpha = sheen + edgeCondense * 0.04;

            // Fine photorealistic water droplets & condensation trails strictly on the window glass
            if (uRain > 0.01) {
              vec2 grid = vec2(28.0, 15.0);
              vec2 st = vUv * grid;
              vec2 id = floor(st);
              float n = hash(id);
              float dropY = fract(st.y + uTime * (0.22 + n * 0.28) + n * 6.28);
              float dropX = fract(st.x) - 0.5 - sin(dropY * 6.28 + n * 9.0) * 0.07;
              float bead = smoothstep(0.14, 0.03, length(vec2(dropX * 1.45, (dropY - 0.24) * 1.9)));
              float trail = smoothstep(0.05, 0.0, abs(dropX)) * smoothstep(0.24, 0.86, dropY) * (1.0 - dropY) * 0.36;
              float mask = step(0.46, n);
              alpha += (bead * 0.32 + trail * 0.18) * mask * uRain + edgeCondense * 0.12 * uRain;
              col = mix(col, vec3(0.95, 0.98, 1.0), bead * uRain);
            }

            if (uFrost > 0.01) {
              alpha += edgeCondense * 0.24 * uFrost;
              col = mix(col, vec3(0.93, 0.97, 1.0), edgeCondense * uFrost);
            }

            gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.48));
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
 * Physical 3D Hand-Rubbed Walnut Venetian Blinds seated inside the recessed architectural window!
 * Uses real photographic walnut PBR albedo + normal + roughness maps.
 */
function VenetianBlinds3D({
  blinds,
  reduced,
}: {
  blinds: number;
  reduced: boolean;
}) {
  const walnutPBR = useMemo(() => getPhotographicPBR('/art/variations/walnut-matte.jpg', 1.6, 0.3, 1.4, 0.62), []);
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

    const dropFrac = Math.min(1, 0.07 + b * 0.93);
    const currentDrop = fullDrop * dropFrac;
    const slatPitch = currentDrop / slatCount;
    const tiltX = THREE.MathUtils.lerp(0.16, Math.PI * 0.45, Math.min(1, Math.max(0, (b - 0.12) / 0.88)));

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
      {/* Architectural dark walnut valance box */}
      <mesh position={[0, topY + 0.02, 0.01]} castShadow>
        <boxGeometry args={[WIN_W - 0.02, 0.055, 0.07]} />
        <meshStandardMaterial
          map={walnutPBR.map}
          normalMap={walnutPBR.normalMap}
          roughnessMap={walnutPBR.roughnessMap}
          color="#6E5442"
          roughness={0.65}
        />
      </mesh>

      {/* Woven linen lift cords */}
      <mesh ref={cordL} position={[-WIN_W * 0.34, topY - fullDrop / 2, 0.005]}>
        <boxGeometry args={[0.005, fullDrop, 0.004]} />
        <meshStandardMaterial color="#9E8C76" roughness={0.9} />
      </mesh>
      <mesh ref={cordR} position={[WIN_W * 0.34, topY - fullDrop / 2, 0.005]}>
        <boxGeometry args={[0.005, fullDrop, 0.004]} />
        <meshStandardMaterial color="#9E8C76" roughness={0.9} />
      </mesh>

      {/* 18 real 3D photographic walnut blind slats */}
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
          <meshStandardMaterial
            map={walnutPBR.map}
            normalMap={walnutPBR.normalMap}
            roughnessMap={walnutPBR.roughnessMap}
            color="#886C56"
            roughness={0.62}
            metalness={0.04}
          />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Natural Architectural Window Mullion Sunlight & Volumetric Rays slanting onto the Venetian plaster wall.
 * Replicates the warm dappled sunlit wall shadow patches of real interior photography!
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
          uColor: { value: new THREE.Color('#FFECC2') },
          uStrength: { value: 0.36 },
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
            // Slanted mullion window light patches projected diagonally onto the plaster wall
            float shearY = vUv.y + vUv.x * 0.30;
            float paneX = smoothstep(0.04, 0.08, abs(fract(vUv.x * 2.4) - 0.5));
            float paneY = smoothstep(0.03, 0.07, abs(fract(shearY * 2.8) - 0.5));
            float patchMask = paneX * paneY;

            // Gentle sunlit foliage dapple sway
            float dapple = 0.88 + 0.12 * sin(vUv.x * 11.0 + uTime * 0.55) * cos(vUv.y * 9.0 - uTime * 0.35);

            // Slatted blind shadow modulation as user closes 3D Venetian blinds
            float slats = smoothstep(0.18, 0.82, sin((shearY * 20.0) * 3.14159));
            float blindSlice = mix(1.0, 0.16 + 0.72 * slats, smoothstep(0.04, 0.65, uBlinds));
            float openFactor = pow(max(0.0, 1.0 - uBlinds * 1.04), 1.35);

            float horizFade = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.14, vUv.x);
            float vertFade = smoothstep(0.0, 0.15, vUv.y) * smoothstep(1.0, 0.80, vUv.y);

            float alpha = patchMask * dapple * blindSlice * openFactor * horizFade * vertFade * uStrength;
            gl_FragColor = vec4(uColor, clamp(alpha, 0.0, 0.42));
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
    <group>
      {/* Projected sunlit mullion pattern grazing the Venetian plaster back wall */}
      <mesh position={[0.18, 0.62, WALL_Z + 0.068]} material={mat}>
        <planeGeometry args={[2.9, 1.9]} />
      </mesh>
      {/* Subtle airborne volumetric light veil slanting across the front of the room */}
      <mesh position={[-0.28, 0.56, 0.05]} rotation={[0, -0.10, 0]} material={mat}>
        <planeGeometry args={[2.6, 1.65]} />
      </mesh>
    </group>
  );
}

/**
 * Photorealistic Sculpted 3D Hardcover Book using MeshPhysicalMaterial with tactile linen/leather
 * normal maps, striated deckle paper-leaf normal maps, subtle cloth sheen, overhanging boards,
 * curved raised-hub spine, and woven head/tailbands.
 */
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
    const clothNormal = getBookClothNormalMap();
    const pageNormal = getPageDeckleNormalMap();

    const pageMat = new THREE.MeshStandardMaterial({
      map: pagesTex,
      normalMap: pageNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.88,
      metalness: 0.01,
      color: '#F6EBD4',
    });

    const clothScale = new THREE.Vector2(0.32, 0.32);

    if (vol.kind === 'journal') {
      const tex = getJournalTextures();
      return {
        front: new THREE.MeshPhysicalMaterial({
          map: tex.front,
          normalMap: clothNormal,
          normalScale: new THREE.Vector2(0.45, 0.45),
          roughness: 0.62,
          metalness: 0.1,
          sheen: 0.32,
          sheenRoughness: 0.68,
          sheenColor: new THREE.Color('#8A5638'),
        }),
        back: new THREE.MeshPhysicalMaterial({
          map: tex.back,
          normalMap: clothNormal,
          normalScale: new THREE.Vector2(0.45, 0.45),
          roughness: 0.68,
          metalness: 0.08,
        }),
        spine: new THREE.MeshPhysicalMaterial({
          map: tex.spine,
          normalMap: clothNormal,
          normalScale: new THREE.Vector2(0.48, 0.48),
          roughness: 0.58,
          metalness: 0.14,
          sheen: 0.36,
          sheenRoughness: 0.65,
          sheenColor: new THREE.Color('#9A6442'),
        }),
        edge: new THREE.MeshStandardMaterial({ color: '#441E14', roughness: 0.7, metalness: 0.06 }),
        pages: pageMat,
      };
    }

    if (vol.kind === 'edition' && vol.entry?.edition) {
      const tex = getEditionTextures(vol.entry.edition);
      return {
        front: new THREE.MeshPhysicalMaterial({
          map: tex.front,
          normalMap: clothNormal,
          normalScale: clothScale,
          roughness: 0.62,
          metalness: 0.1,
          sheen: 0.25,
          sheenRoughness: 0.78,
          sheenColor: new THREE.Color('#EFE2CC'),
        }),
        back: new THREE.MeshPhysicalMaterial({
          map: tex.back,
          normalMap: clothNormal,
          normalScale: clothScale,
          roughness: 0.68,
          metalness: 0.08,
        }),
        spine: new THREE.MeshPhysicalMaterial({
          map: tex.spine,
          normalMap: clothNormal,
          normalScale: new THREE.Vector2(0.42, 0.42),
          roughness: 0.6,
          metalness: 0.14,
          sheen: 0.3,
          sheenRoughness: 0.72,
          sheenColor: new THREE.Color('#F2E0BE'),
        }),
        edge: new THREE.MeshStandardMaterial({ color: vol.cloth, roughness: 0.74, metalness: 0.06 }),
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
        front: new THREE.MeshPhysicalMaterial({ map: tex.front, normalMap: clothNormal, normalScale: clothScale, roughness: 0.68, metalness: 0.08 }),
        back: new THREE.MeshPhysicalMaterial({ map: tex.back, normalMap: clothNormal, normalScale: clothScale, roughness: 0.72, metalness: 0.06 }),
        spine: new THREE.MeshPhysicalMaterial({ map: tex.spine, normalMap: clothNormal, normalScale: clothScale, roughness: 0.66, metalness: 0.1 }),
        edge: new THREE.MeshStandardMaterial({ color: u.cloth, roughness: 0.76, metalness: 0.04 }),
        pages: pageMat,
      };
    }

    const fSpine = getFillerSpineTexture(vol.cloth, '#C9A258', vol.variant);
    const clothMat = new THREE.MeshPhysicalMaterial({
      color: vol.cloth,
      normalMap: clothNormal,
      normalScale: clothScale,
      roughness: 0.8,
      metalness: 0.04,
      sheen: 0.2,
      sheenRoughness: 0.82,
    });
    return {
      front: clothMat,
      back: clothMat,
      spine: new THREE.MeshPhysicalMaterial({
        map: fSpine,
        normalMap: clothNormal,
        normalScale: new THREE.Vector2(0.4, 0.4),
        roughness: 0.72,
        metalness: 0.1,
      }),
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
    const restZ = (anySelected && !selected ? -0.18 : -0.10) + vol.zJitter * (1 - e);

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
  const boardT = 0.009;
  const pageW = Math.max(0.02, vol.width - boardT * 2.15);
  const pageH = vol.height - 0.024;
  const pageD = vol.depth - 0.02;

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
      {/* Recessed striated cream deckle page block */}
      <mesh position={[0, 0, -0.005]} material={mats.pages} castShadow receiveShadow>
        <boxGeometry args={[pageW, pageH, pageD]} />
      </mesh>
      {/* Subtle woven silk headband at top & tail of spine */}
      <mesh position={[0, pageH / 2 - 0.002, vol.depth / 2 - 0.018]}>
        <boxGeometry args={[pageW * 0.92, 0.008, 0.014]} />
        <meshStandardMaterial color="#C89E4A" roughness={0.7} />
      </mesh>
      {/* Overhanging Front & Back Boards */}
      <mesh position={[-vol.width / 2 + boardT / 2, 0, 0]} material={frontBoardMats} castShadow receiveShadow>
        <boxGeometry args={[boardT, vol.height, vol.depth]} />
      </mesh>
      <mesh position={[vol.width / 2 - boardT / 2, 0, 0]} material={backBoardMats} castShadow receiveShadow>
        <boxGeometry args={[boardT, vol.height, vol.depth]} />
      </mesh>
      {/* Curved tactile leather/cloth spine */}
      <mesh
        position={[0, 0, vol.depth / 2 - 0.004]}
        scale={[vol.width * 0.51, 1, 0.026]}
        material={mats.spine}
        castShadow
        receiveShadow
      >
        <cylinderGeometry args={[1, 1, vol.height, 18, 1, false, -Math.PI / 2, Math.PI]} />
      </mesh>

      {vol.kind === 'journal' && (
        <group>
          <mesh position={[0, -vol.height / 2 + 0.01, vol.depth / 2 + 0.024]} rotation={[0.18, 0, 0]}>
            <boxGeometry args={[0.022, 0.14, 0.003]} />
            <meshPhysicalMaterial color="#8F1D28" roughness={0.66} sheen={0.5} sheenColor="#D45B64" />
          </mesh>
          <mesh position={[-vol.width / 2 - 0.002, 0, -vol.depth / 2 + 0.04]}>
            <boxGeometry args={[0.012, 0.068, 0.048]} />
            <meshStandardMaterial color="#D9B15E" roughness={0.28} metalness={0.88} />
          </mesh>
        </group>
      )}
    </group>
  );
}

/**
 * Photorealistic Architectural Reading Study Room:
 * - Real photographic Venetian limewash plaster walls with derived normal & roughness maps
 * - Real dark hand-rubbed English walnut shelf, sill, moldings & 3D Venetian blinds
 * - Real photographic exterior views strictly outside the window (+ glass rain droplets only on pane)
 * - Tactile PBR hardcovers + mouse-scroll extending walnut shelf!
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
  shelfExtend: number;
  reduced: boolean;
  dragRot: React.MutableRefObject<{ x: number; y: number }>;
  onHover: (id: string | null) => void;
  onSelect: (id: string | null) => void;
  onScrollToStore: () => void;
}) {
  const plasterPBR = useMemo(() => getPhotographicPBR('/art/variations/limewash-plaster.jpg', 3.2, 1.8, 1.5, 0.88), []);
  const walnutPBR = useMemo(() => getPhotographicPBR('/art/variations/walnut-matte.jpg', 2.4, 1.0, 1.8, 0.56), []);
  const floorPBR = useMemo(() => getPhotographicPBR('/art/variations/walnut-matte.jpg', 5.0, 2.5, 1.6, 0.52), []);

  const windowLight = useRef<THREE.DirectionalLight>(null);
  const lampLight1 = useRef<THREE.PointLight>(null);
  const lampLight2 = useRef<THREE.PointLight>(null);
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const wallMat = useRef<THREE.MeshStandardMaterial>(null);
  const shelfPlankRef = useRef<THREE.Group>(null);
  const rightBookendRef = useRef<THREE.Group>(null);
  const extraBayRef = useRef<THREE.Group>(null);
  const cameraTargetX = useRef(-0.18);
  const smoothExtend = useRef(shelfExtend);

  const { volumes, booksStartX, booksEndX } = useMemo(() => {
    const out: PlacedBook[] = [];
    const startX = -0.78;
    let cursor = startX;

    const lw = 0.088;
    out.push({
      kind: 'filler',
      id: 'filler-l-0',
      x: cursor + lw / 2,
      width: lw,
      height: 0.64,
      depth: 0.44,
      tiltZ: 0.025,
      zJitter: -0.015,
      cloth: FILLER_COLOURS[0]!,
      variant: 0,
    });
    cursor += lw + 0.022;

    entries.forEach((entry, idx) => {
      const width = entry.kind === 'journal' ? 0.128 : Math.min(0.132, 0.104 * entry.thickness + (idx % 2) * 0.008);
      const height = entry.kind === 'journal' ? 0.76 : Math.min(0.80, 0.72 * entry.heightFactor + ((idx * 3) % 3) * 0.015);
      // Organic hand-shelved z-stagger of ±12mm so books look genuinely placed by hand, not cloned in a grid
      const zJitter = entry.kind === 'journal' ? 0.018 : ((idx * 7) % 5 - 2) * 0.007;
      out.push({
        kind: entry.kind,
        id: entry.id,
        entry,
        x: cursor + width / 2,
        width,
        height,
        depth: entry.kind === 'journal' ? 0.49 : 0.47,
        tiltZ: 0,
        zJitter,
        cloth: entry.cloth,
        variant: idx,
      });
      cursor += width + (entry.kind === 'journal' ? 0.044 : 0.018);
    });

    cursor += 0.022;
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
        tiltZ: i === 1 ? -0.038 : 0,
        zJitter: -0.012,
        cloth: FILLER_COLOURS[(i + 2) % FILLER_COLOURS.length]!,
        variant: i + 2,
      });
      cursor += w + 0.014;
    }

    return { volumes: out, booksStartX: startX, booksEndX: cursor };
  }, [entries]);

  const baseShelfSpan = Math.max(2.15, booksEndX - booksStartX + 0.45);
  const maxExtraSpan = 2.45;
  const tmpColor = useMemo(() => new THREE.Color(), []);

  useFrame(({ camera, gl, clock }, dt) => {
    const spec = WEATHER_SPECS[weather];
    const k = reduced ? 1 : 1 - Math.exp(-dt * 4.2);

    smoothExtend.current += (shelfExtend - smoothExtend.current) * (reduced ? 1 : 1 - Math.exp(-dt * 6.5));
    const ext = smoothExtend.current;
    const activeShelfLen = baseShelfSpan + ext * maxExtraSpan;
    const shelfLeftEdge = booksStartX - 0.16;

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
      ambientRef.current.intensity +=
        (spec.ambientIntensity * (0.46 + 0.54 * blindsOpen) + lampBoost - ambientRef.current.intensity) * k;
    }

    const lampGoal = LAMP_INTENSITY[lampMode];
    const gentleFlicker = lampMode === 'warm' && !reduced ? 0.97 + Math.sin(clock.elapsedTime * 3.1) * 0.03 : 1;
    if (lampLight1.current) {
      lampLight1.current.intensity += (lampGoal * gentleFlicker - lampLight1.current.intensity) * k;
    }
    if (lampLight2.current) {
      lampLight2.current.intensity += (lampGoal * (0.55 + ext * 0.55) * gentleFlicker - lampLight2.current.intensity) * k;
    }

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

  // Shared photorealistic Venetian limewash plaster wall material
  const sharedWallProps = {
    map: plasterPBR.map,
    normalMap: plasterPBR.normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: plasterPBR.roughnessMap,
    roughness: 0.9,
    metalness: 0.01,
  };

  return (
    <>
      <color attach="background" args={['#14110F']} />

      <Environment resolution={128} frames={1} environmentIntensity={spec.envIntensity}>
        <Lightformer form="rect" intensity={2.6} color="#FFE9C6" position={[-3.2, 2.2, 1.4]} rotation={[0, Math.PI / 3, 0]} scale={[3.4, 2.4, 1]} />
        <Lightformer form="rect" intensity={1.7} color="#FFD292" position={[1.2, 2.4, 2.6]} rotation={[Math.PI / 4, 0, 0]} scale={[4.8, 1.5, 1]} />
        <Lightformer form="rect" intensity={1.1} color="#8BAAD6" position={[-2.0, 1.4, -1.6]} scale={[2.0, 2.4, 1]} />
      </Environment>

      <ambientLight ref={ambientRef} intensity={spec.ambientIntensity} color={spec.ambientColor} />

      {/* Crisp soft-shadow key light streaming through the left architectural window */}
      <directionalLight
        ref={windowLight}
        position={[-3.8, 2.5, 1.3]}
        intensity={spec.windowKeyIntensity}
        color={spec.windowKeyColor}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0003}
        shadow-radius={4}
      />

      {/* Independent Indoor Architectural Brass Picture Lamps */}
      <pointLight ref={lampLight1} position={[0.22, 0.96, 0.16]} intensity={LAMP_INTENSITY[lampMode]} distance={5.8} decay={1.55} color="#FFCE8A" />
      <pointLight ref={lampLight2} position={[2.08, 0.96, 0.16]} intensity={LAMP_INTENSITY[lampMode] * 0.72} distance={6.0} decay={1.55} color="#FFCE8A" />

      {/* === 1. PHOTOREALISTIC EXTERIOR PHOTOGRAPHY & WEATHER STRICTLY OUTSIDE WINDOW === */}
      <WindowExteriorWorld weather={weather} reduced={reduced} />
      <WindowGlassPane weather={weather} reduced={reduced} />
      <VenetianBlinds3D blinds={blinds} reduced={reduced} />

      {/* === 2. PHOTOREALISTIC VENETIAN LIMEWASH PLASTER & WALNUT STUDY ROOM === */}
      <group onClick={() => onSelect(null)}>
        {/* 4 architectural plaster wall segments framing the real open window */}
        <mesh position={[-3.42, 0.9, WALL_Z]} receiveShadow>
          <boxGeometry args={[2.24, 4.4, 0.12]} />
          <meshStandardMaterial ref={wallMat} color={spec.wallTint} {...sharedWallProps} />
        </mesh>
        <mesh position={[3.94, 0.9, WALL_Z]} receiveShadow>
          <boxGeometry args={[10.0, 4.4, 0.12]} />
          <meshStandardMaterial color={spec.wallTint} {...sharedWallProps} />
        </mesh>
        <mesh position={[WIN_X, -0.74, WALL_Z]} receiveShadow>
          <boxGeometry args={[WIN_W, 1.18, 0.12]} />
          <meshStandardMaterial color={spec.wallTint} {...sharedWallProps} />
        </mesh>
        <mesh position={[WIN_X, 2.31, WALL_Z]} receiveShadow>
          <boxGeometry args={[WIN_W, 1.6, 0.12]} />
          <meshStandardMaterial color={spec.wallTint} {...sharedWallProps} />
        </mesh>

        {/* Left return plaster corner wall & hand-rubbed walnut oak floor */}
        <mesh position={[-2.72, 0.9, 1.6]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
          <planeGeometry args={[5.0, 4.4]} />
          <meshStandardMaterial color="#6C6054" {...sharedWallProps} />
        </mesh>
        <mesh position={[1.8, -0.96, 1.4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[14, 5.2]} />
          <meshStandardMaterial
            map={floorPBR.map}
            normalMap={floorPBR.normalMap}
            roughnessMap={floorPBR.roughnessMap}
            color="#6A503E"
            roughness={0.56}
          />
        </mesh>

        {/* Subtle wall wainscot dado rail & crown cornice */}
        <mesh position={[3.9, -0.34, WALL_Z + 0.075]} receiveShadow>
          <boxGeometry args={[10.0, 0.045, 0.032]} />
          <meshStandardMaterial map={walnutPBR.map} normalMap={walnutPBR.normalMap} color="#5B4434" roughness={0.58} />
        </mesh>
        <mesh position={[1.8, 1.82, WALL_Z + 0.085]}>
          <boxGeometry args={[14.0, 0.08, 0.08]} />
          <meshStandardMaterial map={walnutPBR.map} color="#4A3526" roughness={0.62} />
        </mesh>

        {/* Deep Beveled Hand-Rubbed Walnut Window Frame, Mullions & Protruding Sill */}
        <group position={[WIN_X, WIN_Y, WALL_Z - 0.10]}>
          <mesh position={[-WIN_W / 2 - 0.025, 0, 0]} receiveShadow castShadow>
            <boxGeometry args={[0.06, WIN_H + 0.08, 0.28]} />
            <meshStandardMaterial map={walnutPBR.map} normalMap={walnutPBR.normalMap} roughnessMap={walnutPBR.roughnessMap} color="#684E3B" roughness={0.58} />
          </mesh>
          <mesh position={[WIN_W / 2 + 0.025, 0, 0]} receiveShadow castShadow>
            <boxGeometry args={[0.06, WIN_H + 0.08, 0.28]} />
            <meshStandardMaterial map={walnutPBR.map} normalMap={walnutPBR.normalMap} roughnessMap={walnutPBR.roughnessMap} color="#684E3B" roughness={0.58} />
          </mesh>
          <mesh position={[0, WIN_H / 2 + 0.025, 0]} receiveShadow castShadow>
            <boxGeometry args={[WIN_W + 0.12, 0.06, 0.28]} />
            <meshStandardMaterial map={walnutPBR.map} normalMap={walnutPBR.normalMap} roughnessMap={walnutPBR.roughnessMap} color="#684E3B" roughness={0.58} />
          </mesh>
          <RoundedBox args={[WIN_W + 0.18, 0.056, 0.36]} radius={0.008} smoothness={3} position={[0, -WIN_H / 2 - 0.026, 0.05]} receiveShadow castShadow>
            <meshStandardMaterial map={walnutPBR.map} normalMap={walnutPBR.normalMap} roughnessMap={walnutPBR.roughnessMap} color="#765842" roughness={0.48} />
          </RoundedBox>
          {/* Slim bronze architectural mullions */}
          <mesh position={[0, 0, -0.05]}>
            <boxGeometry args={[0.024, WIN_H, 0.032]} />
            <meshStandardMaterial color="#2A2018" roughness={0.48} metalness={0.32} />
          </mesh>
          {[-0.26, 0.28].map((my) => (
            <mesh key={my} position={[0, my, -0.05]}>
              <boxGeometry args={[WIN_W, 0.022, 0.032]} />
              <meshStandardMaterial color="#2A2018" roughness={0.48} metalness={0.32} />
            </mesh>
          ))}
        </group>

        {/* Sleek Low-Profile Museum Brass Picture Lamps mounted cleanly below masthead */}
        {[0.22, 2.08].map((lx) => (
          <group key={lx} position={[lx, 0.98, WALL_Z + 0.07]}>
            <mesh>
              <boxGeometry args={[0.10, 0.032, 0.02]} />
              <meshStandardMaterial color="#AD8742" roughness={0.34} metalness={0.86} />
            </mesh>
            <mesh position={[0, 0.006, 0.10]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.006, 0.006, 0.19, 10]} />
              <meshStandardMaterial color="#AD8742" roughness={0.34} metalness={0.86} />
            </mesh>
            <mesh position={[0, 0.006, 0.20]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.015, 0.015, 0.44, 14]} />
              <meshStandardMaterial
                color="#BF964B"
                roughness={0.3}
                metalness={0.88}
                emissive={lampMode === 'off' ? '#000000' : '#FFBA5E'}
                emissiveIntensity={lampMode === 'warm' ? 0.46 : lampMode === 'dim' ? 0.18 : 0}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* Projected sunlit mullion patches & airborne window rays */}
      <WindowLightShafts weather={weather} blinds={blinds} reduced={reduced} />

      {/* === 3. PHOTOREALISTIC SCROLL-EXTENDING ENGLISH WALNUT & BRASS BOOKSHELF === */}
      <group position={[0, -0.048, -0.10]}>
        <group ref={shelfPlankRef} position={[shelfLeftEdge + baseShelfSpan / 2, 0, 0]} scale={[baseShelfSpan, 1, 1]}>
          <mesh receiveShadow castShadow>
            <boxGeometry args={[1, 0.088, 0.68]} />
            <meshPhysicalMaterial
              map={walnutPBR.map}
              normalMap={walnutPBR.normalMap}
              normalScale={new THREE.Vector2(0.85, 0.85)}
              roughnessMap={walnutPBR.roughnessMap}
              color="#85654D"
              roughness={0.44}
              clearcoat={0.16}
              clearcoatRoughness={0.42}
            />
          </mesh>
          {/* Brushed aged brass inlay bead */}
          <mesh position={[0, 0.028, 0.343]}>
            <boxGeometry args={[1, 0.008, 0.008]} />
            <meshStandardMaterial color="#BF984D" roughness={0.32} metalness={0.88} />
          </mesh>
          <mesh position={[0, -0.068, -0.14]} receiveShadow>
            <boxGeometry args={[1, 0.052, 0.36]} />
            <meshStandardMaterial color="#1D120C" roughness={0.86} />
          </mesh>
        </group>

        {/* Architectural wrought-brass under-shelf wall brackets */}
        {[-0.65, 0.55, 1.75, 2.95, 4.15].map((bx) => (
          <mesh key={bx} position={[bx, -0.13, -0.22]} castShadow>
            <boxGeometry args={[0.022, 0.16, 0.28]} />
            <meshStandardMaterial color="#9A7638" roughness={0.38} metalness={0.84} />
          </mesh>
        ))}
      </group>

      {/* Soft natural ContactShadows grounding every book onto the walnut plank */}
      <ContactShadows
        position={[1.4, 0.001, -0.10]}
        opacity={0.64}
        scale={9.2}
        blur={2.2}
        far={1.1}
        resolution={512}
        color="#0A0604"
      />

      {/* Sculpted Beveled Brass Bookends */}
      <group position={[booksStartX - 0.055, 0.14, -0.10]}>
        <RoundedBox args={[0.022, 0.28, 0.34]} radius={0.003} smoothness={2} castShadow receiveShadow>
          <meshStandardMaterial color="#B48C46" roughness={0.34} metalness={0.86} />
        </RoundedBox>
        <mesh position={[-0.045, -0.132, 0]} castShadow>
          <boxGeometry args={[0.09, 0.016, 0.34]} />
          <meshStandardMaterial color="#9A7436" roughness={0.38} metalness={0.84} />
        </mesh>
      </group>

      <group ref={rightBookendRef} position={[booksEndX + 0.12, 0.14, -0.10]}>
        <RoundedBox args={[0.022, 0.28, 0.34]} radius={0.003} smoothness={2} castShadow receiveShadow>
          <meshStandardMaterial color="#B48C46" roughness={0.34} metalness={0.86} />
        </RoundedBox>
        <mesh position={[0.045, -0.132, 0]} castShadow>
          <boxGeometry args={[0.09, 0.016, 0.34]} />
          <meshStandardMaterial color="#9A7436" roughness={0.38} metalness={0.84} />
        </mesh>
      </group>

      {/* Sculpted Extended Shelf Decor revealed as you scroll the mouse wheel */}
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
        <RoundedBox args={[0.42, 0.068, 0.30]} radius={0.006} position={[0.24, 0.036, 0]} rotation={[0, 0.08, 0]} castShadow receiveShadow>
          <meshPhysicalMaterial color="#301E19" normalMap={getBookClothNormalMap()} roughness={0.74} />
        </RoundedBox>
        <RoundedBox args={[0.38, 0.060, 0.27]} radius={0.006} position={[0.26, 0.100, 0.01]} rotation={[0, -0.05, 0]} castShadow receiveShadow>
          <meshPhysicalMaterial color="#21352B" normalMap={getBookClothNormalMap()} roughness={0.74} />
        </RoundedBox>
        <group position={[0.28, 0.13, 0.01]}>
          <mesh position={[0, 0.012, 0]} castShadow>
            <cylinderGeometry args={[0.062, 0.072, 0.024, 24]} />
            <meshStandardMaterial color="#C2994A" roughness={0.3} metalness={0.88} />
          </mesh>
          <mesh position={[0, 0.085, 0]} castShadow>
            <cylinderGeometry args={[0.014, 0.024, 0.13, 18]} />
            <meshStandardMaterial color="#C2994A" roughness={0.3} metalness={0.88} />
          </mesh>
          <mesh position={[0, 0.22, 0]} castShadow>
            <cylinderGeometry args={[0.018, 0.019, 0.16, 18]} />
            <meshStandardMaterial color="#F2E6CC" roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.325, 0]}>
            <sphereGeometry args={[0.013, 10, 10]} />
            <meshBasicMaterial color="#FFD87D" toneMapped={false} />
          </mesh>
        </group>

        {/* Refractive smoked-glass studio tumbler */}
        <group position={[0.92, 0.0, -0.02]}>
          <mesh position={[0, 0.16, 0]} castShadow>
            <cylinderGeometry args={[0.068, 0.095, 0.32, 28]} />
            <meshPhysicalMaterial
              color="#DDE8F4"
              roughness={0.06}
              metalness={0.02}
              transmission={0.82}
              ior={1.52}
              thickness={0.22}
              transparent
              opacity={0.76}
            />
          </mesh>
          <mesh position={[0, 0.008, 0]}>
            <cylinderGeometry args={[0.10, 0.105, 0.016, 28]} />
            <meshStandardMaterial color="#B48C44" roughness={0.34} metalness={0.86} />
          </mesh>
        </group>

        {[1.42, 1.82].map((ox, idx) => (
          <mesh key={idx} position={[ox, 0.006, 0]}>
            <boxGeometry args={[0.24, 0.012, 0.36]} />
            <meshStandardMaterial color="#C29A4A" roughness={0.36} metalness={0.84} transparent opacity={0.42} />
          </mesh>
        ))}
      </group>

      {/* === 4. ALL PHOTOREALISTIC 3D BOOKS + EMBOSSED READER'S JOURNAL === */}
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

      {/* Subtle floating dust motes catching the window sunbeam */}
      {!reduced && blinds < 0.85 && (
        <Sparkles
          count={20}
          scale={[2.6, 1.5, 1.2]}
          position={[-0.35, 0.72, 0.12]}
          size={1.15}
          speed={0.16}
          opacity={0.32 * (1 - blinds)}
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
        toneMappingExposure: 1.04,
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
