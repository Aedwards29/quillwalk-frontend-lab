import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, RoundedBox, Sparkles } from '@react-three/drei';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import type { StoreEdition } from '../../fixtures/storeCatalogue';
import type { UploadedBook } from '../../state/shelf';
import {
  getEditionTextures,
  getFillerSpineTexture,
  getJournalTextures,
  getPagesTexture,
} from './proceduralBooks';
import { getBookClothNormalMap, getPageDeckleNormalMap, getPhotographicPBR } from './pbrMaps';

// Initialize LTC lookup tables for physically accurate RectAreaLight studio softboxes (ThreeUI technique)
let rectAreaReady = false;
function ensureRectAreaLights() {
  if (!rectAreaReady) {
    RectAreaLightUniformsLib.init();
    rectAreaReady = true;
  }
}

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
  slotIndex: number;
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
  portalColor: string;
  portalIntensity: number;
  goboColor: string;
  goboIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  hazeColor: string;
  hazeOpacity: number;
  envIntensity: number;
  exposure: number;
  windowPhoto: string;
  dapple: boolean;
}

const WEATHER_SPECS: Record<WindowWeather, WeatherLightSpec> = {
  sunlit: {
    wallTint: '#CFC0AC',
    windowKeyColor: '#FFF3DA',
    windowKeyIntensity: 1.55,
    portalColor: '#FFF0CE',
    portalIntensity: 7.4,
    goboColor: '#FFE8B8',
    goboIntensity: 28,
    hemiSky: '#F8EFE0',
    hemiGround: '#543E2D',
    hemiIntensity: 0.72,
    hazeColor: '#FFF0CC',
    hazeOpacity: 0.11,
    envIntensity: 0.74,
    exposure: 1.0,
    windowPhoto: '/art/variations/windows/sunlit.webp',
    dapple: true,
  },
  golden: {
    wallTint: '#B9987A',
    windowKeyColor: '#FFB660',
    windowKeyIntensity: 1.7,
    portalColor: '#FFA94D',
    portalIntensity: 8.2,
    goboColor: '#FFA446',
    goboIntensity: 34,
    hemiSky: '#F0C498',
    hemiGround: '#4A3120',
    hemiIntensity: 0.58,
    hazeColor: '#FFBA66',
    hazeOpacity: 0.14,
    envIntensity: 0.66,
    exposure: 0.98,
    windowPhoto: '/art/variations/windows/golden.webp',
    dapple: true,
  },
  rain: {
    wallTint: '#7E8894',
    windowKeyColor: '#98B4D4',
    windowKeyIntensity: 0.85,
    portalColor: '#8EAAC8',
    portalIntensity: 4.4,
    goboColor: '#9AB8D8',
    goboIntensity: 8,
    hemiSky: '#A6B9CE',
    hemiGround: '#32363C',
    hemiIntensity: 0.52,
    hazeColor: '#A8C2DE',
    hazeOpacity: 0.04,
    envIntensity: 0.54,
    exposure: 0.98,
    windowPhoto: '/art/variations/windows/rain.webp',
    dapple: false,
  },
  snow: {
    wallTint: '#A4AEBA',
    windowKeyColor: '#D4E6FC',
    windowKeyIntensity: 1.25,
    portalColor: '#D6E8FF',
    portalIntensity: 6.2,
    goboColor: '#DCEBFF',
    goboIntensity: 16,
    hemiSky: '#DAE6F5',
    hemiGround: '#454C56',
    hemiIntensity: 0.68,
    hazeColor: '#E2EEFF',
    hazeOpacity: 0.07,
    envIntensity: 0.66,
    exposure: 1.0,
    windowPhoto: '/art/variations/windows/snow.webp',
    dapple: false,
  },
  moon: {
    wallTint: '#515D76',
    windowKeyColor: '#8FB4F0',
    windowKeyIntensity: 1.05,
    portalColor: '#7BA2E6',
    portalIntensity: 4.8,
    goboColor: '#9AC0FF',
    goboIntensity: 20,
    hemiSky: '#7A92C4',
    hemiGround: '#242228',
    hemiIntensity: 0.4,
    hazeColor: '#A8C8FF',
    hazeOpacity: 0.09,
    envIntensity: 0.46,
    exposure: 0.96,
    windowPhoto: '/art/variations/windows/moon.webp',
    dapple: false,
  },
};

const LAMP_INTENSITY: Record<IndoorLampMode, number> = {
  warm: 3.4,
  dim: 1.35,
  off: 0.0,
};

const FILLER_COLOURS = ['#3C241B', '#24352B', '#1F2C3E', '#4C2029', '#31233A', '#54381E'];

// Architectural recessed window opening constants
const WIN_X = -1.68;
const WIN_Y = 0.68;
const WIN_W = 1.24;
const WIN_H = 1.66;
const WALL_Z = -0.56;

// Continuous endless bookshelf layout constants
const SHELF_LEFT_BOUND = -0.78;
const SHELF_RIGHT_BOUND = 2.48;
const SHELF_CENTER_X = 0.72;
const BOOK_PITCH = 0.172;

/**
 * Photorealistic outdoor window view strictly OUTSIDE the recessed window (z = -1.32).
 * Loads genuine architectural photography per weather mode and layers subtle optical depth,
 * drifting atmosphere, falling outdoor rain streaks, or soft winter snow.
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
    const initCtx = c.getContext('2d');
    if (initCtx) {
      const g = initCtx.createLinearGradient(0, 0, 0, c.height);
      g.addColorStop(0, '#CFE2EC');
      g.addColorStop(0.55, '#9DB38C');
      g.addColorStop(1, '#5D6E4E');
      initCtx.fillStyle = g;
      initCtx.fillRect(0, 0, c.width, c.height);
    }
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
      Array.from({ length: 110 }, (_, i) => ({
        x: (i * 67) % 512,
        y: (i * 113) % 682,
        depth: 0.45 + ((i * 17) % 10) * 0.06,
        speed: 440 + (i % 5) * 95,
        len: 20 + (i % 4) * 13,
        r: 1.15 + (i % 3) * 1.0,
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

    // 1. Subtle natural parallax/breathing of the real architectural photograph outside
    const driftX = Math.sin(t * 0.16) * 5;
    const driftY = Math.cos(t * 0.13) * 2.5;
    ctx.drawImage(imgRef.current, -10 + driftX, -6 + driftY, W + 20, H + 12);

    // 2. Weather-specific outdoor atmosphere strictly outside the window
    if (weather === 'sunlit' || weather === 'golden') {
      const gx = weather === 'sunlit' ? W * 0.72 + Math.sin(t * 0.25) * 14 : W * 0.64;
      const gy = weather === 'sunlit' ? H * 0.2 : H * 0.36;
      const glow = ctx.createRadialGradient(gx, gy, 12, gx, gy, 260);
      glow.addColorStop(
        0,
        weather === 'sunlit' ? 'rgba(255, 250, 232, 0.32)' : 'rgba(255, 192, 112, 0.38)',
      );
      glow.addColorStop(1, 'rgba(255, 240, 200, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);
    } else if (weather === 'rain') {
      ctx.fillStyle = 'rgba(20, 30, 44, 0.20)';
      ctx.fillRect(0, 0, W, H);
      ctx.lineWidth = 1.15;
      ctx.strokeStyle = 'rgba(218, 232, 248, 0.42)';
      ctx.beginPath();
      for (const p of particles) {
        const spd = p.speed * p.depth;
        const ry = ((p.y + t * spd) % (H + 44)) - 22;
        const rx = (p.x - t * (spd * 0.24) + W * 24) % W;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 6 * p.depth, ry + p.len * p.depth);
      }
      ctx.stroke();
    } else if (weather === 'snow') {
      for (const p of particles) {
        const sy = ((p.y + t * (p.speed * 0.12 * p.depth)) % (H + 20)) - 10;
        const sx = (p.x + Math.sin(t * 0.75 + p.phase) * 26 * p.depth + W) % W;
        ctx.fillStyle = `rgba(246, 251, 255, ${(0.45 + 0.45 * p.depth).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, p.r * p.depth, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (weather === 'moon') {
      for (let i = 0; i < 28; i++) {
        const p = particles[i]!;
        if (p.y > H * 0.42) continue;
        const a = 0.2 + 0.7 * Math.abs(Math.sin(t * 1.05 + p.phase));
        ctx.fillStyle = `rgba(226, 238, 255, ${a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.15, 0, Math.PI * 2);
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

interface GlassDrop {
  x: number;
  y: number;
  r: number;
  rMax: number;
  grow: number;
  running: boolean;
  vy: number;
}

interface GlassTrail {
  x: number;
  y: number;
  r: number;
  alpha: number;
}

/**
 * Physical 3D Window Glass Pane (z = -0.71) driven by ThreeUI's condensation droplet physics:
 * growing beads that coalesce, slide down with gravity leaving glistening wet trails in rain,
 * delicate perimeter frost in snow, and crisp diagonal architectural glass reflection otherwise.
 */
function WindowGlassPane({
  weather,
  reduced,
}: {
  weather: WindowWeather;
  reduced: boolean;
}) {
  const { canvas, tex } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 320;
    c.height = 430;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return { canvas: c, tex: t };
  }, []);

  const dropsRef = useRef<GlassDrop[]>([]);
  const trailsRef = useRef<GlassTrail[]>([]);
  const releaseClock = useRef(0);
  const accum = useRef(0);
  const rainMix = useRef(weather === 'rain' ? 1 : 0);
  const frostMix = useRef(weather === 'snow' ? 1 : 0);

  // Seed initial droplets once (adapted from @designcodeio/threeui condensationRenderer)
  useEffect(() => {
    const W = canvas.width;
    const H = canvas.height;
    const initial: GlassDrop[] = [];
    for (let i = 0; i < 84; i++) {
      initial.push({
        x: 12 + Math.random() * (W - 24),
        y: 12 + Math.random() * (H - 24),
        r: 1.0 + Math.random() * 2.8,
        rMax: 3.1 + Math.random() * 2.8,
        grow: 0.005 + Math.random() * 0.009,
        running: i % 9 === 0,
        vy: i % 9 === 0 ? 0.6 + Math.random() * 1.1 : 0,
      });
    }
    dropsRef.current = initial;
  }, [canvas]);

  useFrame((_, dt) => {
    const wantRain = weather === 'rain' ? 1 : 0;
    const wantFrost = weather === 'snow' ? 1 : 0;
    rainMix.current += (wantRain - rainMix.current) * Math.min(1, dt * 4);
    frostMix.current += (wantFrost - frostMix.current) * Math.min(1, dt * 4);

    accum.current += dt;
    if (accum.current < 1 / 24) return;
    const step = reduced ? 0 : Math.min(2.2, accum.current * 42);
    accum.current = 0;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    // 1. Subtle architectural diagonal glass sheen
    const sheen = ctx.createLinearGradient(0, 0, W, H * 0.85);
    sheen.addColorStop(0.0, 'rgba(225, 236, 250, 0.03)');
    sheen.addColorStop(0.32, 'rgba(240, 247, 255, 0.11)');
    sheen.addColorStop(0.46, 'rgba(240, 247, 255, 0.02)');
    sheen.addColorStop(1.0, 'rgba(210, 224, 242, 0.05)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, W, H);

    // 2. ThreeUI condensation physics droplets & wet trails when raining
    if (rainMix.current > 0.02) {
      const rA = rainMix.current;
      const drops = dropsRef.current;
      const trails = trailsRef.current;

      // Soft moisture condensation around the outer frame edge
      const edgeGrad = ctx.createRadialGradient(W * 0.5, H * 0.5, W * 0.34, W * 0.5, H * 0.5, W * 0.78);
      edgeGrad.addColorStop(0, 'rgba(180, 204, 232, 0)');
      edgeGrad.addColorStop(1, `rgba(198, 218, 240, ${(0.22 * rA).toFixed(3)})`);
      ctx.fillStyle = edgeGrad;
      ctx.fillRect(0, 0, W, H);

      if (step > 0) {
        if (drops.length < 110 && Math.random() < 0.32) {
          drops.push({
            x: 10 + Math.random() * (W - 20),
            y: 10 + Math.random() * (H - 30),
            r: 0.9 + Math.random() * 1.4,
            rMax: 3.0 + Math.random() * 2.8,
            grow: 0.006 + Math.random() * 0.01,
            running: false,
            vy: 0,
          });
        }

        releaseClock.current += dt;
        if (releaseClock.current > 1.8) {
          releaseClock.current = 0;
          const biggest = drops.filter((d) => !d.running).sort((a, b) => b.r - a.r).slice(0, 2);
          for (const d of biggest) {
            d.running = true;
            d.vy = 0.55;
          }
        }

        for (let i = drops.length - 1; i >= 0; i--) {
          const d = drops[i]!;
          if (!d.running) {
            d.r += d.grow * step;
            if (d.r >= d.rMax) {
              d.running = true;
              d.vy = 0.45;
            }
            continue;
          }
          d.vy = Math.min(d.vy + 0.08 * step, 4.6);
          d.y += d.vy * step;
          d.x += Math.sin(d.y * 0.06) * 0.25;

          if (Math.random() < 0.55) {
            trails.push({ x: d.x, y: d.y - d.r * 0.8, r: Math.max(0.7, d.r * 0.36), alpha: 0.42 });
          }

          // Coalesce smaller stationary beads in the runner's path
          for (let j = drops.length - 1; j >= 0; j--) {
            if (j === i) continue;
            const o = drops[j]!;
            if (o.running) continue;
            if (Math.abs(o.x - d.x) < d.r + o.r + 1.5 && Math.abs(o.y - d.y) < d.r + o.r + d.vy) {
              d.r = Math.min(6.4, Math.sqrt(d.r * d.r + o.r * o.r));
              drops.splice(j, 1);
              if (j < i) i -= 1;
            }
          }

          if (d.y > H - 4) {
            drops.splice(i, 1);
          }
        }

        for (let i = trails.length - 1; i >= 0; i--) {
          trails[i]!.alpha -= 0.008 * step;
          if (trails[i]!.alpha <= 0.02) trails.splice(i, 1);
        }
      }

      // Draw wet micro-trails
      for (const tr of trails) {
        ctx.fillStyle = `rgba(210, 228, 248, ${(tr.alpha * 0.45 * rA).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, tr.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw glistening refractive beads (ThreeUI specular-highlight style)
      for (const d of drops) {
        const bodyA = (0.22 + Math.min(0.28, d.r * 0.045)) * rA;
        ctx.fillStyle = `rgba(148, 178, 214, ${bodyA.toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(d.x, d.y, d.r, d.running ? d.r * 1.28 : d.r * 1.05, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = `rgba(74, 102, 144, ${(0.38 * rA).toFixed(3)})`;
        ctx.lineWidth = 0.8;
        ctx.stroke();

        // Crisp upper-left skylight specular pinpoint inside droplet
        ctx.fillStyle = `rgba(255, 255, 255, ${(0.62 * rA).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(d.x - d.r * 0.3, d.y - d.r * 0.34, Math.max(0.55, d.r * 0.26), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3. Delicate crystalline edge frost when snowing
    if (frostMix.current > 0.02) {
      const fA = frostMix.current;
      const frost = ctx.createRadialGradient(W * 0.5, H * 0.5, W * 0.30, W * 0.5, H * 0.5, W * 0.72);
      frost.addColorStop(0, 'rgba(235, 246, 255, 0)');
      frost.addColorStop(0.7, `rgba(230, 242, 255, ${(0.14 * fA).toFixed(3)})`);
      frost.addColorStop(1, `rgba(242, 250, 255, ${(0.42 * fA).toFixed(3)})`);
      ctx.fillStyle = frost;
      ctx.fillRect(0, 0, W, H);
    }

    tex.needsUpdate = true;
  });

  return (
    <mesh position={[WIN_X, WIN_Y, -0.71]}>
      <planeGeometry args={[WIN_W - 0.04, WIN_H - 0.04]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/**
 * Physical 3D Hand-Rubbed Walnut Venetian Blinds seated inside the recessed architectural window.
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
    const tiltX = THREE.MathUtils.lerp(0.16, Math.PI * 0.46, Math.min(1, Math.max(0, (b - 0.12) / 0.88)));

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

      <mesh ref={cordL} position={[-WIN_W * 0.34, topY - fullDrop / 2, 0.005]}>
        <boxGeometry args={[0.005, fullDrop, 0.004]} />
        <meshStandardMaterial color="#9E8C76" roughness={0.9} />
      </mesh>
      <mesh ref={cordR} position={[WIN_W * 0.34, topY - fullDrop / 2, 0.005]}>
        <boxGeometry args={[0.005, fullDrop, 0.004]} />
        <meshStandardMaterial color="#9E8C76" roughness={0.9} />
      </mesh>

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
 * Physically Projected Window Mullion + Venetian Blind Gobo SpotLight & Soft Portal RectAreaLight.
 * Projects genuine perspective-correct sunlit/moonlit mullion panes and blind shadow stripes
 * directly onto the 3D limewash plaster wall, walnut bookshelf, and book spines.
 */
function WindowProjectedLighting({
  weather,
  blinds,
  reduced,
}: {
  weather: WindowWeather;
  blinds: number;
  reduced: boolean;
}) {
  const spotRef = useRef<THREE.SpotLight>(null);
  const spotTarget = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(0.55, 0.38, -0.32);
    return o;
  }, []);
  const portalRef = useRef<THREE.RectAreaLight>(null);
  const hazeMatRef = useRef<THREE.ShaderMaterial>(null);

  const { goboCanvas, goboTex } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return { goboCanvas: c, goboTex: t };
  }, []);

  // Redraw the window mullion + Venetian blind cookie texture whenever blinds or weather change
  useEffect(() => {
    const ctx = goboCanvas.getContext('2d');
    if (!ctx) return;
    const S = goboCanvas.width;
    ctx.clearRect(0, 0, S, S);
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, S, S);

    ctx.save();
    ctx.filter = 'blur(3.5px)';

    // Window aperture rectangle inside the circular spotlight cone
    const padX = S * 0.16;
    const padY = S * 0.14;
    const w = S - padX * 2;
    const h = S - padY * 2;

    // Bright daylight / moonlight opening
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(padX, padY, w, h);

    // Architectural 2x3 bronze mullion crossbars matching our 3D window frame
    ctx.fillStyle = '#000000';
    ctx.fillRect(padX + w * 0.5 - 5, padY, 10, h);
    ctx.fillRect(padX, padY + h * 0.33 - 4, w, 8);
    ctx.fillRect(padX, padY + h * 0.67 - 4, w, 8);

    // Physical Venetian blind slat shadow bands that narrow as blinds close
    const slatCount = 14;
    const dropH = h * Math.min(1, 0.08 + blinds * 0.92);
    const pitch = dropH / slatCount;
    const slatBlock = pitch * THREE.MathUtils.lerp(0.14, 0.94, Math.min(1, Math.max(0, (blinds - 0.06) / 0.9)));
    for (let i = 0; i < slatCount; i++) {
      const sy = padY + i * pitch;
      ctx.fillRect(padX, sy, w, slatBlock);
    }

    // Soft organic foliage dapple cutouts in sunlit & sunset modes
    if (WEATHER_SPECS[weather].dapple) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
      const leaves = [
        [0.28, 0.24, 24, 14, 0.4],
        [0.64, 0.28, 30, 16, -0.3],
        [0.42, 0.52, 26, 15, 0.2],
        [0.72, 0.60, 22, 13, -0.5],
        [0.34, 0.76, 28, 15, 0.35],
      ];
      for (const [lx, ly, rx, ry, rot] of leaves) {
        ctx.beginPath();
        ctx.ellipse(padX + w * lx!, padY + h * ly!, rx!, ry!, rot!, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
    goboTex.needsUpdate = true;
  }, [blinds, weather, goboCanvas, goboTex]);

  const hazeMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uColor: { value: new THREE.Color('#FFF0CC') },
          uOpacity: { value: 0.1 },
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
          uniform vec3 uColor;
          uniform float uOpacity;
          uniform float uBlinds;
          void main() {
            // Soft diagonal air-beam fading naturally away from the window opening
            float along = smoothstep(0.0, 0.14, vUv.x) * pow(max(0.0, 1.0 - vUv.x), 1.65);
            float across = smoothstep(0.0, 0.26, vUv.y) * smoothstep(1.0, 0.22, vUv.y);
            float openFactor = pow(max(0.0, 1.0 - uBlinds * 1.05), 1.4);
            float alpha = along * across * openFactor * uOpacity;
            gl_FragColor = vec4(uColor, clamp(alpha, 0.0, 0.16));
          }
        `,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const tmpCol = useMemo(() => new THREE.Color(), []);

  useEffect(() => {
    if (portalRef.current) {
      portalRef.current.lookAt(0.42, 0.36, -0.14);
    }
  }, []);

  useFrame((_, dt) => {
    const spec = WEATHER_SPECS[weather];
    const k = reduced ? 1 : 1 - Math.exp(-dt * 4.2);
    const blindsOpen = Math.max(0.04, 1 - blinds * 0.92);

    if (spotRef.current) {
      tmpCol.set(spec.goboColor);
      spotRef.current.color.lerp(tmpCol, k);
      const wantIntensity = spec.goboIntensity * blindsOpen;
      spotRef.current.intensity += (wantIntensity - spotRef.current.intensity) * k;
    }

    if (portalRef.current) {
      tmpCol.set(spec.portalColor);
      portalRef.current.color.lerp(tmpCol, k);
      const wantPortal = spec.portalIntensity * blindsOpen;
      portalRef.current.intensity += (wantPortal - portalRef.current.intensity) * k;
    }

    if (hazeMatRef.current) {
      tmpCol.set(spec.hazeColor);
      hazeMatRef.current.uniforms.uColor!.value.lerp(tmpCol, k);
      hazeMatRef.current.uniforms.uOpacity!.value +=
        (spec.hazeOpacity - hazeMatRef.current.uniforms.uOpacity!.value) * k;
      hazeMatRef.current.uniforms.uBlinds!.value +=
        (blinds - hazeMatRef.current.uniforms.uBlinds!.value) * Math.min(1, dt * 7);
    }
  });

  return (
    <>
      <primitive object={spotTarget} />
      {/* Real projected window-mullion & Venetian-blind gobo SpotLight */}
      <spotLight
        ref={spotRef}
        position={[-3.35, 1.56, -1.15]}
        target={spotTarget}
        angle={0.78}
        penumbra={0.52}
        decay={1.45}
        distance={11}
        intensity={WEATHER_SPECS[weather].goboIntensity}
        color={WEATHER_SPECS[weather].goboColor}
        map={goboTex}
      />

      {/* Physical Window Portal RectAreaLight — casts true rectangular reflections onto walnut & book foil */}
      <rectAreaLight
        ref={portalRef}
        position={[WIN_X + 0.14, WIN_Y, WALL_Z + 0.14]}
        width={WIN_W}
        height={WIN_H}
        intensity={WEATHER_SPECS[weather].portalIntensity}
        color={WEATHER_SPECS[weather].portalColor}
      />

      {/* Ultra-subtle atmospheric air haze emerging strictly from the window opening */}
      <mesh position={[-0.65, 0.56, -0.18]} rotation={[0, -0.18, -0.14]}>
        <planeGeometry args={[2.1, 1.48]} />
        <primitive object={hazeMat} ref={hazeMatRef} attach="material" />
      </mesh>
    </>
  );
}

/**
 * Photorealistic Sculpted 3D Hardcover Book on an endless continuous belt (ThreeUI continuous-shelf-stage).
 * Smoothly wraps infinitely around the shelf as the user scrolls, tucks cleanly behind the window-side
 * walnut pillar on the left, and pulls forward for tactile foil inspection when clicked.
 */
function SculptedHardcover({
  vol,
  totalSlots,
  smoothScrollRef,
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
  totalSlots: number;
  smoothScrollRef: React.MutableRefObject<number>;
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

    const speed = reduced ? 24 : 5.8;
    const wantSel = selected ? 1 : 0;
    const wantPeek = hovered && !selected ? 1 : 0;
    selProg.current += (wantSel - selProg.current) * (1 - Math.exp(-dt * speed));
    peekProg.current += (wantPeek - peekProg.current) * (1 - Math.exp(-dt * (speed * 1.4)));

    const p = selProg.current;
    const e = p * p * (3 - 2 * p);
    const k = peekProg.current;

    // Endless circular belt wrapping (ThreeUI continuous-shelf-stage math)
    let rel = vol.slotIndex - smoothScrollRef.current;
    rel -= Math.round(rel / totalSlots) * totalSlots;
    const restX = SHELF_CENTER_X + rel * BOOK_PITCH;

    // Smoothly tuck books at the left window edge & far right edge so they never collide with the window
    const leftEdgeFade = THREE.MathUtils.smoothstep(restX, SHELF_LEFT_BOUND - 0.12, SHELF_LEFT_BOUND + 0.24);
    const rightEdgeFade = 1 - THREE.MathUtils.smoothstep(restX, SHELF_RIGHT_BOUND - 0.22, SHELF_RIGHT_BOUND + 0.22);
    const edgeVis = selected ? 1 : Math.min(leftEdgeFade, rightEdgeFade);

    g.visible = edgeVis > 0.02 || e > 0.02;
    if (!g.visible) return;

    const restY = vol.height / 2 + 0.002;
    const restZ = (anySelected && !selected ? -0.18 : -0.10) + vol.zJitter * (1 - e) - (1 - edgeVis) * 0.16;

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

    const beltScale = THREE.MathUtils.lerp(0.84, 1.0, edgeVis);
    g.scale.setScalar(THREE.MathUtils.lerp(beltScale, 1.06, e));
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
      <mesh position={[0, 0, -0.005]} material={mats.pages} castShadow receiveShadow>
        <boxGeometry args={[pageW, pageH, pageD]} />
      </mesh>
      <mesh position={[0, pageH / 2 - 0.002, vol.depth / 2 - 0.018]}>
        <boxGeometry args={[pageW * 0.92, 0.008, 0.014]} />
        <meshStandardMaterial color="#C89E4A" roughness={0.7} />
      </mesh>
      <mesh position={[-vol.width / 2 + boardT / 2, 0, 0]} material={frontBoardMats} castShadow receiveShadow>
        <boxGeometry args={[boardT, vol.height, vol.depth]} />
      </mesh>
      <mesh position={[vol.width / 2 - boardT / 2, 0, 0]} material={backBoardMats} castShadow receiveShadow>
        <boxGeometry args={[boardT, vol.height, vol.depth]} />
      </mesh>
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
 * - ThreeUI RectAreaLight studio softbox & foil-rake lighting + real SpotLight Venetian-blind gobo
 * - ThreeUI physical condensation droplet simulation strictly on the window glass
 * - Continuous endless walnut bookshelf belt that scales smoothly as more books are added
 */
function ArchitecturalStudyRoom({
  entries,
  selectedId,
  hoveredId,
  weather,
  lampMode,
  blinds,
  scrollTargetRef,
  reduced,
  dragRot,
  onHover,
  onSelect,
}: {
  entries: StudioShelfEntry[];
  selectedId: string | null;
  hoveredId: string | null;
  weather: WindowWeather;
  lampMode: IndoorLampMode;
  blinds: number;
  scrollTargetRef: React.MutableRefObject<number>;
  reduced: boolean;
  dragRot: React.MutableRefObject<{ x: number; y: number }>;
  onHover: (id: string | null) => void;
  onSelect: (id: string | null) => void;
}) {
  ensureRectAreaLights();

  const plasterPBR = useMemo(() => getPhotographicPBR('/art/variations/limewash-plaster.jpg', 3.2, 1.8, 1.5, 0.88), []);
  const walnutPBR = useMemo(() => getPhotographicPBR('/art/variations/walnut-matte.jpg', 2.4, 1.0, 1.8, 0.56), []);
  const floorPBR = useMemo(() => getPhotographicPBR('/art/variations/walnut-matte.jpg', 5.0, 2.5, 1.6, 0.52), []);

  // Single shared Venetian limewash plaster material so all 4 wall segments shift smoothly with weather
  const wallMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: WEATHER_SPECS[weather].wallTint,
        map: plasterPBR.map,
        normalMap: plasterPBR.normalMap,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughnessMap: plasterPBR.roughnessMap,
        roughness: 0.9,
        metalness: 0.01,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [plasterPBR],
  );

  const windowKeyLight = useRef<THREE.DirectionalLight>(null);
  const hemiLight = useRef<THREE.HemisphereLight>(null);
  const foilRakeRef = useRef<THREE.RectAreaLight>(null);
  const pageRakeRef = useRef<THREE.RectAreaLight>(null);
  const lampLight1 = useRef<THREE.PointLight>(null);
  const lampLight2 = useRef<THREE.PointLight>(null);
  const cameraTargetX = useRef(-0.16);
  const smoothScroll = useRef(scrollTargetRef.current);

  useEffect(() => {
    foilRakeRef.current?.lookAt(0.65, 0.35, -0.1);
    pageRakeRef.current?.lookAt(0.55, 0.36, -0.1);
  }, []);

  // Build endless circular book belt (pad with tasteful archival cloth fillers only if fewer than 12 volumes)
  const volumes = useMemo<PlacedBook[]>(() => {
    const out: PlacedBook[] = [];

    entries.forEach((entry, idx) => {
      const width = entry.kind === 'journal' ? 0.128 : Math.min(0.132, 0.104 * entry.thickness + (idx % 2) * 0.008);
      const height = entry.kind === 'journal' ? 0.76 : Math.min(0.80, 0.72 * entry.heightFactor + ((idx * 3) % 3) * 0.015);
      const zJitter = entry.kind === 'journal' ? 0.018 : (((idx * 7) % 5) - 2) * 0.007;
      out.push({
        kind: entry.kind,
        id: entry.id,
        entry,
        slotIndex: out.length,
        width,
        height,
        depth: entry.kind === 'journal' ? 0.49 : 0.47,
        tiltZ: 0,
        zJitter,
        cloth: entry.cloth,
        variant: idx,
      });
    });

    // Ensure at least 14 slots so the continuous shelf always looks lush across the full viewport
    const minSlots = Math.max(14, entries.length + 2);
    let fillerIdx = 0;
    while (out.length < minSlots) {
      const w = 0.094 + (fillerIdx % 3) * 0.014;
      const h = 0.63 + ((fillerIdx * 5) % 4) * 0.032;
      out.push({
        kind: 'filler',
        id: `filler-archival-${fillerIdx}`,
        slotIndex: out.length,
        width: w,
        height: h,
        depth: 0.44,
        tiltZ: fillerIdx % 5 === 2 ? -0.022 : 0,
        zJitter: ((fillerIdx % 3) - 1) * 0.008,
        cloth: FILLER_COLOURS[fillerIdx % FILLER_COLOURS.length]!,
        variant: fillerIdx,
      });
      fillerIdx += 1;
    }

    return out;
  }, [entries]);

  const tmpColor = useMemo(() => new THREE.Color(), []);

  useFrame(({ camera, gl, clock }, dt) => {
    const spec = WEATHER_SPECS[weather];
    const k = reduced ? 1 : 1 - Math.exp(-dt * 4.2);

    // Smoothly damp continuous endless bookshelf scroll
    smoothScroll.current += (scrollTargetRef.current - smoothScroll.current) * (reduced ? 1 : 1 - Math.exp(-dt * 8.5));

    const blindsOpen = 1 - blinds * 0.84;

    tmpColor.set(spec.wallTint);
    wallMaterial.color.lerp(tmpColor, k);
    gl.toneMappingExposure += (spec.exposure - gl.toneMappingExposure) * k;

    if (windowKeyLight.current) {
      tmpColor.set(spec.windowKeyColor);
      windowKeyLight.current.color.lerp(tmpColTarget(tmpColor, spec.windowKeyColor), k);
      windowKeyLight.current.intensity += (spec.windowKeyIntensity * blindsOpen - windowKeyLight.current.intensity) * k;
    }
    if (hemiLight.current) {
      tmpColor.set(spec.hemiSky);
      hemiLight.current.color.lerp(tmpColor, k);
      tmpColor.set(spec.hemiGround);
      hemiLight.current.groundColor.lerp(tmpColor, k);
      const lampBoost = lampMode === 'warm' ? 0.14 : lampMode === 'dim' ? 0.07 : 0;
      hemiLight.current.intensity +=
        (spec.hemiIntensity * (0.45 + 0.55 * blindsOpen) + lampBoost - hemiLight.current.intensity) * k;
    }

    const lampGoal = LAMP_INTENSITY[lampMode];
    const gentleFlicker = lampMode === 'warm' && !reduced ? 0.97 + Math.sin(clock.elapsedTime * 3.1) * 0.03 : 1;
    if (lampLight1.current) {
      lampLight1.current.intensity += (lampGoal * gentleFlicker - lampLight1.current.intensity) * k;
    }
    if (lampLight2.current) {
      lampLight2.current.intensity += (lampGoal * 0.85 * gentleFlicker - lampLight2.current.intensity) * k;
    }

    const cam = camera as THREE.PerspectiveCamera;
    const baseCamX = -0.16;
    const tx = selectedId ? -0.04 : baseCamX;
    const ty = selectedId ? 0.62 : 0.68;
    const tz = selectedId ? 3.22 : 3.46;

    cam.position.x += (tx - cam.position.x) * k;
    cam.position.y += (ty - cam.position.y) * k;
    cam.position.z += (tz - cam.position.z) * k;
    cameraTargetX.current = cam.position.x;
    cam.lookAt(cam.position.x - 0.04, selectedId ? 0.48 : 0.54, -0.2);
  });

  const spec = WEATHER_SPECS[weather];

  return (
    <>
      <color attach="background" args={['#14110F']} />

      <Environment resolution={128} frames={1} environmentIntensity={spec.envIntensity}>
        <Lightformer form="rect" intensity={2.6} color="#FFE9C6" position={[-3.2, 2.2, 1.4]} rotation={[0, Math.PI / 3, 0]} scale={[3.4, 2.4, 1]} />
        <Lightformer form="rect" intensity={1.7} color="#FFD292" position={[1.2, 2.4, 2.6]} rotation={[Math.PI / 4, 0, 0]} scale={[4.8, 1.5, 1]} />
        <Lightformer form="rect" intensity={1.1} color="#8BAAD6" position={[-2.0, 1.4, -1.6]} scale={[2.0, 2.4, 1]} />
      </Environment>

      {/* Sky/Ground Hemisphere bounce for grounded walnut & book shadows (ThreeUI studio rig) */}
      <hemisphereLight ref={hemiLight} args={[spec.hemiSky, spec.hemiGround, spec.hemiIntensity]} />

      {/* Crisp soft-shadow key light streaming through the left architectural window */}
      <directionalLight
        ref={windowKeyLight}
        position={[-3.8, 2.5, 1.3]}
        intensity={spec.windowKeyIntensity}
        color={spec.windowKeyColor}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.00022}
        shadow-normalBias={0.018}
        shadow-radius={3.5}
      />

      {/* ThreeUI Studio RectAreaLight Foil-Rake & Page-Edge-Rake softboxes */}
      <rectAreaLight ref={foilRakeRef} position={[2.6, 1.5, 1.4]} width={1.4} height={2.4} intensity={2.1} color="#F2D7A8" />
      <rectAreaLight ref={pageRakeRef} position={[-0.6, 1.85, 2.1]} width={1.8} height={2.2} intensity={1.5} color="#FFF3DC" />

      {/* Independent Indoor Architectural Brass Picture Lamps */}
      <pointLight ref={lampLight1} position={[0.22, 0.96, 0.16]} intensity={LAMP_INTENSITY[lampMode]} distance={5.8} decay={1.55} color="#FFCE8A" />
      <pointLight ref={lampLight2} position={[1.88, 0.96, 0.16]} intensity={LAMP_INTENSITY[lampMode] * 0.85} distance={6.0} decay={1.55} color="#FFCE8A" />

      {/* === 1. PHOTOREALISTIC EXTERIOR, THREEUI CONDENSATION GLASS & 3D VENETIAN BLINDS === */}
      <WindowExteriorWorld weather={weather} reduced={reduced} />
      <WindowGlassPane weather={weather} reduced={reduced} />
      <VenetianBlinds3D blinds={blinds} reduced={reduced} />
      <WindowProjectedLighting weather={weather} blinds={blinds} reduced={reduced} />

      {/* === 2. PHOTOREALISTIC VENETIAN LIMEWASH PLASTER & WALNUT STUDY ROOM === */}
      <group onClick={() => onSelect(null)}>
        {/* 4 architectural plaster wall segments framing the real open window — sharing one reactive material */}
        <mesh position={[-3.42, 0.9, WALL_Z]} material={wallMaterial} receiveShadow>
          <boxGeometry args={[2.24, 4.4, 0.12]} />
        </mesh>
        <mesh position={[3.94, 0.9, WALL_Z]} material={wallMaterial} receiveShadow>
          <boxGeometry args={[10.0, 4.4, 0.12]} />
        </mesh>
        <mesh position={[WIN_X, -0.74, WALL_Z]} material={wallMaterial} receiveShadow>
          <boxGeometry args={[WIN_W, 1.18, 0.12]} />
        </mesh>
        <mesh position={[WIN_X, 2.31, WALL_Z]} material={wallMaterial} receiveShadow>
          <boxGeometry args={[WIN_W, 1.6, 0.12]} />
        </mesh>

        {/* Left return plaster corner wall & hand-rubbed walnut oak floor */}
        <mesh position={[-2.72, 0.9, 1.6]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
          <planeGeometry args={[5.0, 4.4]} />
          <meshStandardMaterial
            map={plasterPBR.map}
            normalMap={plasterPBR.normalMap}
            roughnessMap={plasterPBR.roughnessMap}
            color="#6C6054"
            roughness={0.9}
          />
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

        {/* Sleek Low-Profile Museum Brass Picture Lamps */}
        {[0.22, 1.88].map((lx) => (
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

      {/* === 3. CONTINUOUS FULL-SPAN ENGLISH WALNUT & BRASS BOOKSHELF === */}
      <group position={[0, -0.048, -0.10]}>
        <group position={[1.42, 0, 0]}>
          <mesh receiveShadow castShadow>
            <boxGeometry args={[4.76, 0.088, 0.68]} />
            <meshPhysicalMaterial
              map={walnutPBR.map}
              normalMap={walnutPBR.normalMap}
              normalScale={new THREE.Vector2(0.85, 0.85)}
              roughnessMap={walnutPBR.roughnessMap}
              color="#A68265"
              roughness={0.46}
              clearcoat={0.16}
              clearcoatRoughness={0.42}
            />
          </mesh>
          {/* Brushed aged brass inlay bead */}
          <mesh position={[0, 0.028, 0.343]}>
            <boxGeometry args={[4.76, 0.008, 0.008]} />
            <meshStandardMaterial color="#BF984D" roughness={0.32} metalness={0.88} />
          </mesh>
          <mesh position={[0, -0.068, -0.14]} receiveShadow>
            <boxGeometry args={[4.76, 0.052, 0.36]} />
            <meshStandardMaterial color="#1D120C" roughness={0.86} />
          </mesh>
        </group>

        {/* Architectural wrought-brass under-shelf wall brackets */}
        {[-0.65, 0.48, 1.62, 2.75].map((bx) => (
          <mesh key={bx} position={[bx, -0.13, -0.22]} castShadow>
            <boxGeometry args={[0.022, 0.16, 0.28]} />
            <meshStandardMaterial color="#9A7638" roughness={0.38} metalness={0.84} />
          </mesh>
        ))}
      </group>

      {/* Sculpted Beveled Brass Bookend framing the left side beside the window */}
      <group position={[SHELF_LEFT_BOUND - 0.14, 0.14, -0.10]}>
        <RoundedBox args={[0.024, 0.30, 0.36]} radius={0.003} smoothness={2} castShadow receiveShadow>
          <meshStandardMaterial color="#B48C46" roughness={0.34} metalness={0.86} />
        </RoundedBox>
        <mesh position={[-0.045, -0.142, 0]} castShadow>
          <boxGeometry args={[0.09, 0.016, 0.36]} />
          <meshStandardMaterial color="#9A7436" roughness={0.38} metalness={0.84} />
        </mesh>
      </group>

      {/* Soft natural ContactShadows grounding every book onto the walnut plank */}
      <ContactShadows
        position={[0.85, 0.001, -0.10]}
        opacity={0.62}
        scale={6.4}
        blur={2.2}
        far={1.1}
        resolution={512}
        color="#0A0604"
      />

      {/* === 4. ENDLESS CONTINUOUS-SCROLL 3D BOOKS + EMBOSSED READER'S JOURNAL === */}
      <group>
        {volumes.map((vol) => (
          <SculptedHardcover
            key={vol.id}
            vol={vol}
            totalSlots={volumes.length}
            smoothScrollRef={smoothScroll}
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
          count={18}
          scale={[2.4, 1.4, 1.1]}
          position={[-0.35, 0.72, 0.12]}
          size={1.1}
          speed={0.14}
          opacity={0.28 * (1 - blinds)}
          color={spec.hazeColor}
        />
      )}
    </>
  );
}

function tmpColTarget(c: THREE.Color, hex: string) {
  c.set(hex);
  return c;
}

export function StudioShelfHeroCanvas({
  entries,
  selectedId,
  hoveredId,
  weather,
  lampMode,
  blinds,
  scrollTargetRef,
  reduced,
  dragRot,
  onHover,
  onSelect,
}: {
  entries: StudioShelfEntry[];
  selectedId: string | null;
  hoveredId: string | null;
  weather: WindowWeather;
  lampMode: IndoorLampMode;
  blinds: number;
  scrollTargetRef: React.MutableRefObject<number>;
  reduced: boolean;
  dragRot: React.MutableRefObject<{ x: number; y: number }>;
  onHover: (id: string | null) => void;
  onSelect: (id: string | null) => void;
}) {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ fov: 34, near: 0.1, far: 30, position: [-0.16, 0.68, 3.46] }}
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.0,
      }}
    >
      <ArchitecturalStudyRoom
        entries={entries}
        selectedId={selectedId}
        hoveredId={hoveredId}
        weather={weather}
        lampMode={lampMode}
        blinds={blinds}
        scrollTargetRef={scrollTargetRef}
        reduced={reduced}
        dragRot={dragRot}
        onHover={onHover}
        onSelect={onSelect}
      />
    </Canvas>
  );
}
