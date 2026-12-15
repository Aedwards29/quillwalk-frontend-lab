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

export type StudioAmbience = 'sunlit' | 'golden' | 'rain' | 'candle' | 'moon';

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

interface AmbiencePalette {
  bg: string;
  wall: string;
  fog: string;
  keyColor: string;
  keyIntensity: number;
  fillColor: string;
  fillIntensity: number;
  rimColor: string;
  rimIntensity: number;
  shaftColor: string;
  shaftStrength: number;
  sparkleColor: string;
  sparkleSpeed: number;
  envIntensity: number;
  exposure: number;
}

const AMBIENCE_PALETTES: Record<StudioAmbience, AmbiencePalette> = {
  sunlit: {
    bg: '#1E1A16',
    wall: '#2C251F',
    fog: '#1E1A16',
    keyColor: '#FFF0D6',
    keyIntensity: 2.35,
    fillColor: '#D6E2F0',
    fillIntensity: 0.72,
    rimColor: '#FFE0A8',
    rimIntensity: 0.9,
    shaftColor: '#FFE8BA',
    shaftStrength: 0.42,
    sparkleColor: '#FFF1CE',
    sparkleSpeed: 0.22,
    envIntensity: 0.78,
    exposure: 1.08,
  },
  golden: {
    bg: '#1A120D',
    wall: '#281B13',
    fog: '#1A120D',
    keyColor: '#FFB662',
    keyIntensity: 2.65,
    fillColor: '#A86E48',
    fillIntensity: 0.58,
    rimColor: '#FFD088',
    rimIntensity: 1.15,
    shaftColor: '#FFB85C',
    shaftStrength: 0.54,
    sparkleColor: '#FFD184',
    sparkleSpeed: 0.26,
    envIntensity: 0.72,
    exposure: 1.06,
  },
  rain: {
    bg: '#121820',
    wall: '#1B232E',
    fog: '#121820',
    keyColor: '#98B8DC',
    keyIntensity: 1.55,
    fillColor: '#FFBA70',
    fillIntensity: 0.88,
    rimColor: '#7EA5D6',
    rimIntensity: 0.95,
    shaftColor: '#9AC0E8',
    shaftStrength: 0.28,
    sparkleColor: '#B8D4F5',
    sparkleSpeed: 0.18,
    envIntensity: 0.62,
    exposure: 1.02,
  },
  candle: {
    bg: '#110C09',
    wall: '#1C130E',
    fog: '#110C09',
    keyColor: '#FF9E44',
    keyIntensity: 2.15,
    fillColor: '#5B3420',
    fillIntensity: 0.52,
    rimColor: '#FFBC68',
    rimIntensity: 0.92,
    shaftColor: '#FFA44A',
    shaftStrength: 0.32,
    sparkleColor: '#FFBB62',
    sparkleSpeed: 0.42,
    envIntensity: 0.54,
    exposure: 1.0,
  },
  moon: {
    bg: '#0E121C',
    wall: '#161C2B',
    fog: '#0E121C',
    keyColor: '#A6C2F0',
    keyIntensity: 1.85,
    fillColor: '#485A82',
    fillIntensity: 0.56,
    rimColor: '#CFE0FF',
    rimIntensity: 1.15,
    shaftColor: '#B4CEFF',
    shaftStrength: 0.44,
    sparkleColor: '#DCE8FF',
    sparkleSpeed: 0.16,
    envIntensity: 0.58,
    exposure: 1.02,
  },
};

const FILLER_COLOURS = ['#38221A', '#223329', '#1E2A3B', '#471E26', '#2D2136', '#4E341D'];

/** Rich procedural walnut wood grain texture for the architectural shelf plank. */
function useWalnutTexture(): THREE.CanvasTexture {
  return useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#3A2316';
    ctx.fillRect(0, 0, 512, 128);
    for (let y = 0; y < 128; y++) {
      const wave = Math.sin(y * 0.19) * 0.5 + Math.sin(y * 0.53) * 0.25;
      ctx.fillStyle = wave > 0 ? `rgba(92, 56, 34, ${(0.12 + wave * 0.14).toFixed(3)})` : `rgba(22, 11, 6, ${(0.14 - wave * 0.12).toFixed(3)})`;
      ctx.fillRect(0, y, 512, 1);
    }
    for (let i = 0; i < 42; i++) {
      const y = (i * 19) % 128;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(128, 82, 48, 0.16)' : 'rgba(18, 9, 5, 0.22)';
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
    tex.repeat.set(2.2, 1);
    return tex;
  }, []);
}

/**
 * Studio Glass Volumetric Window Light Shafts + Interactive Slatted Blinds + Rain-on-Glass backdrop.
 * Inspired by threeui.com/three-js/studio-glass.
 */
function StudioGlassAtmosphere({
  ambience,
  blinds,
  reduced,
}: {
  ambience: StudioAmbience;
  blinds: number; // 0 = open wide, 1 = blinds closed tight
  reduced: boolean;
}) {
  const pal = AMBIENCE_PALETTES[ambience];
  const shaftMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uColor: { value: new THREE.Color(pal.shaftColor) },
          uStrength: { value: pal.shaftStrength },
          uBlinds: { value: blinds },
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
          uniform vec3 uColor;
          uniform float uStrength;
          uniform float uBlinds;
          uniform float uRain;

          float hash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
          }

          void main() {
            // Slanted architectural window light shafts from upper-left to lower-right
            float diag = vUv.x * 1.15 + vUv.y * 0.58;
            float beam1 = exp(-pow((diag - 0.62) * 3.8, 2.0));
            float beam2 = exp(-pow((diag - 0.96) * 4.4, 2.0)) * 0.82;
            float beam3 = exp(-pow((diag - 1.28) * 4.8, 2.0)) * 0.58;
            float beams = (beam1 + beam2 + beam3);

            // Subtle architectural venetian blind slats controlled by uBlinds
            float slatFreq = 16.0;
            float slatWave = smoothstep(0.15, 0.85, sin((vUv.y * slatFreq + vUv.x * 2.2) * 3.14159));
            float blindMask = mix(1.0, 0.16 + 0.55 * slatWave, uBlinds);
            float blindDim = mix(1.0, 0.24, uBlinds * uBlinds);

            // Gentle atmospheric caustic drift
            float shimmer = 0.88 + 0.12 * sin(vUv.x * 9.0 - uTime * 0.45 + vUv.y * 5.0);
            float vertFade = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
            float edgeFade = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.86, vUv.x);

            float alpha = beams * blindMask * blindDim * shimmer * vertFade * edgeFade * uStrength;

            // Rain-on-glass shimmering diagonal streaks when Rainy Study preset is active
            if (uRain > 0.01) {
              vec2 ruv = vec2(vUv.x * 38.0 + vUv.y * 8.0, vUv.y * 14.0 + uTime * 3.4);
              vec2 cell = floor(ruv);
              vec2 f = fract(ruv);
              float id = hash(cell);
              float streak = smoothstep(0.08, 0.0, abs(f.x - 0.5)) * smoothstep(0.0, 0.6, f.y) * smoothstep(1.0, 0.55, f.y);
              float dropMask = step(0.76, id);
              alpha += streak * dropMask * 0.18 * uRain * edgeFade;
            }

            gl_FragColor = vec4(uColor, clamp(alpha, 0.0, 0.72));
          }
        `,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const targetCol = useMemo(() => new THREE.Color(), []);

  useFrame((state, dt) => {
    const p = AMBIENCE_PALETTES[ambience];
    targetCol.set(p.shaftColor);
    shaftMat.uniforms.uColor!.value.lerp(targetCol, Math.min(1, dt * 4));
    shaftMat.uniforms.uStrength!.value += (p.shaftStrength - shaftMat.uniforms.uStrength!.value) * Math.min(1, dt * 4);
    shaftMat.uniforms.uBlinds!.value += (blinds - shaftMat.uniforms.uBlinds!.value) * Math.min(1, dt * 6);
    const wantRain = ambience === 'rain' ? 1 : 0;
    shaftMat.uniforms.uRain!.value += (wantRain - shaftMat.uniforms.uRain!.value) * Math.min(1, dt * 4);
    if (!reduced) {
      shaftMat.uniforms.uTime!.value = state.clock.elapsedTime;
    }
  });

  return (
    <group>
      {/* Back-wall glass caustic & window shaft projection */}
      <mesh position={[0, 0.62, -0.42]} material={shaftMat}>
        <planeGeometry args={[7.8, 3.6]} />
      </mesh>
      {/* Foreground subtle volumetric light veil across the shelf */}
      <mesh position={[-0.2, 0.52, 0.62]} material={shaftMat}>
        <planeGeometry args={[6.4, 2.8]} />
      </mesh>
    </group>
  );
}

/**
 * Physical Sculpted 3D Hardcover Book (with overhanging boards, recessed gilded page block,
 * curved raised-hub spine, and optional crimson silk ribbon bookmark for the Reader's Journal).
 */
function SculptedHardcover({
  vol,
  selected,
  hovered,
  anySelected,
  reduced,
  dragRot,
  onHover,
  onSelect,
}: {
  vol: PlacedBook;
  selected: boolean;
  hovered: boolean;
  anySelected: boolean;
  reduced: boolean;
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
        back: new THREE.MeshStandardMaterial({ map: tex.back, roughness: 0.64, metalness: 0.10 }),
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
    const speed = reduced ? 24 : 5.4;
    const wantSel = selected ? 1 : 0;
    const wantPeek = hovered && !selected ? 1 : 0;
    selProg.current += (wantSel - selProg.current) * (1 - Math.exp(-dt * speed));
    peekProg.current += (wantPeek - peekProg.current) * (1 - Math.exp(-dt * (speed * 1.4)));

    const p = selProg.current;
    const e = p * p * (3 - 2 * p);
    const k = peekProg.current;

    // Shelf resting pose vs center-left studio inspection pose
    const restX = vol.x;
    const restY = vol.height / 2 + 0.002;
    const restZ = anySelected && !selected ? -0.10 : 0.0;

    // Inspection stage sits cleanly uncropped on the left while the Studio Glass card floats on the right!
    const inspX = -0.46;
    const inspY = 0.43 + (reduced ? 0 : Math.sin(state.clock.elapsedTime * 1.35) * 0.009);
    const inspZ = 0.72;

    g.position.set(
      THREE.MathUtils.lerp(restX, inspX, e),
      THREE.MathUtils.lerp(restY + k * 0.022, inspY, e),
      THREE.MathUtils.lerp(restZ + k * 0.22, inspZ, e),
    );

    // Rotate from spine-forward (0) to crisp 3/4 illustrated front cover facing viewer (+PI/2 - 0.28 + gentle drag tilt)
    const targetRotY = e * (Math.PI / 2 - 0.28 + dragRot.current.y);
    const targetRotX = e * (0.04 + dragRot.current.x) - k * 0.06;
    const targetRotZ = vol.tiltZ * (1 - e);
    g.rotation.set(targetRotX, targetRotY, targetRotZ);

    g.scale.setScalar(THREE.MathUtils.lerp(1, 1.06, e));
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
      {/* Recessed cream-gilt page block */}
      <mesh position={[0, 0, -0.004]} material={mats.pages} castShadow receiveShadow>
        <boxGeometry args={[pageW, pageH, pageD]} />
      </mesh>
      {/* Overhanging Front Board (-X face shows front cover artwork!) */}
      <mesh
        position={[-vol.width / 2 + boardT / 2, 0, 0]}
        material={frontBoardMats}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[boardT, vol.height, vol.depth]} />
      </mesh>
      {/* Overhanging Back Board (+X face shows back cover) */}
      <mesh
        position={[vol.width / 2 - boardT / 2, 0, 0]}
        material={backBoardMats}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[boardT, vol.height, vol.depth]} />
      </mesh>
      {/* Sculpted curved leather/cloth spine on +Z */}
      <mesh
        position={[0, 0, vol.depth / 2 - 0.004]}
        scale={[vol.width * 0.51, 1, 0.024]}
        material={mats.spine}
        castShadow
        receiveShadow
      >
        <cylinderGeometry args={[1, 1, vol.height, 16, 1, false, -Math.PI / 2, Math.PI]} />
      </mesh>

      {/* Crimson silk bookmark ribbon & brass clasp exclusively on the Reader's Journal */}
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

/** Architectural walnut shelf, brushed brass trim, fluted studio wall & subtle desk props. */
function ArchitecturalShelfStage({
  entries,
  selectedId,
  hoveredId,
  ambience,
  blinds,
  reduced,
  dragRot,
  onHover,
  onSelect,
}: {
  entries: StudioShelfEntry[];
  selectedId: string | null;
  hoveredId: string | null;
  ambience: StudioAmbience;
  blinds: number;
  reduced: boolean;
  dragRot: React.MutableRefObject<{ x: number; y: number }>;
  onHover: (id: string | null) => void;
  onSelect: (id: string | null) => void;
}) {
  const walnutTex = useWalnutTexture();
  const keyLight = useRef<THREE.DirectionalLight>(null);
  const fillLight = useRef<THREE.PointLight>(null);
  const rimLight = useRef<THREE.DirectionalLight>(null);
  const bgColor = useMemo(() => new THREE.Color(), []);
  const wallMat = useRef<THREE.MeshStandardMaterial>(null);

  const volumes = useMemo<PlacedBook[]>(() => {
    const out: PlacedBook[] = [];
    const leftFillers = entries.length > 9 ? 1 : 2;
    const rightFillers = entries.length > 9 ? 1 : 2;
    let cursor = 0;

    for (let i = 0; i < leftFillers; i++) {
      const w = 0.092 + (i % 2) * 0.018;
      const h = 0.64 + (i % 2) * 0.05;
      out.push({
        kind: 'filler',
        id: `filler-l-${i}`,
        x: cursor + w / 2,
        width: w,
        height: h,
        depth: 0.45,
        tiltZ: i === 0 ? 0.035 : 0,
        cloth: FILLER_COLOURS[i % FILLER_COLOURS.length]!,
        variant: i,
      });
      cursor += w + 0.012;
    }

    cursor += 0.05;

    entries.forEach((entry, idx) => {
      const width = entry.kind === 'journal' ? 0.132 : Math.min(0.138, 0.106 * entry.thickness + (idx % 2) * 0.008);
      const height = entry.kind === 'journal' ? 0.78 : Math.min(0.84, 0.74 * entry.heightFactor + ((idx * 3) % 3) * 0.016);
      out.push({
        kind: entry.kind,
        id: entry.id,
        entry,
        x: cursor + width / 2,
        width,
        height,
        depth: entry.kind === 'journal' ? 0.52 : 0.50,
        tiltZ: 0,
        cloth: entry.cloth,
        variant: idx,
      });
      cursor += width + (entry.kind === 'journal' ? 0.055 : 0.022);
    });

    cursor += 0.05;

    for (let i = 0; i < rightFillers; i++) {
      const w = 0.09 + ((i + 1) % 2) * 0.018;
      const h = 0.63 + ((i + 1) % 2) * 0.05;
      out.push({
        kind: 'filler',
        id: `filler-r-${i}`,
        x: cursor + w / 2,
        width: w,
        height: h,
        depth: 0.45,
        tiltZ: i === rightFillers - 1 ? -0.045 : 0,
        cloth: FILLER_COLOURS[(i + 3) % FILLER_COLOURS.length]!,
        variant: i + 3,
      });
      cursor += w + 0.012;
    }

    const totalW = cursor;
    for (const v of out) v.x -= totalW / 2;
    return out;
  }, [entries]);

  const rowSpan = useMemo(() => {
    if (!volumes.length) return 2.4;
    const minX = volumes[0]!.x - volumes[0]!.width / 2;
    const maxX = volumes.at(-1)!.x + volumes.at(-1)!.width / 2;
    return Math.max(2.4, maxX - minX);
  }, [volumes]);

  useFrame(({ camera, scene, gl, clock }, dt) => {
    const pal = AMBIENCE_PALETTES[ambience];
    const k = 1 - Math.exp(-dt * (reduced ? 20 : 3.6));

    // Smoothly transition ambient studio colours & exposure
    bgColor.set(pal.bg);
    if (scene.background instanceof THREE.Color) {
      scene.background.lerp(bgColor, k);
    }
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.lerp(bgColor, k);
    }
    if (wallMat.current) {
      wallMat.current.color.lerp(new THREE.Color(pal.wall), k);
    }
    gl.toneMappingExposure += (pal.exposure - gl.toneMappingExposure) * k;

    const blindsFactor = 1 - blinds * 0.45;
    const flicker =
      ambience === 'candle' && !reduced
        ? 0.92 + Math.sin(clock.elapsedTime * 6.4) * 0.06 + Math.sin(clock.elapsedTime * 11.7) * 0.03
        : 1;

    if (keyLight.current) {
      keyLight.current.color.lerp(new THREE.Color(pal.keyColor), k);
      keyLight.current.intensity += (pal.keyIntensity * blindsFactor * flicker - keyLight.current.intensity) * k;
    }
    if (fillLight.current) {
      fillLight.current.color.lerp(new THREE.Color(pal.fillColor), k);
      fillLight.current.intensity += (pal.fillIntensity * flicker - fillLight.current.intensity) * k;
    }
    if (rimLight.current) {
      rimLight.current.color.lerp(new THREE.Color(pal.rimColor), k);
      rimLight.current.intensity += (pal.rimIntensity * blindsFactor - rimLight.current.intensity) * k;
    }

    // Dynamic responsive framing: generous headroom for masthead, shelf cleanly above Studio Glass dock
    const cam = camera as THREE.PerspectiveCamera;
    const focusVol = volumes.find((v) => v.id === (selectedId ?? hoveredId));
    const baseZ = Math.max(3.05, rowSpan * 1.12);
    const tx = selectedId ? -0.06 : focusVol ? focusVol.x * 0.14 : 0;
    const ty = selectedId ? 0.58 : 0.64;
    const tz = baseZ;

    cam.position.x += (tx - cam.position.x) * k;
    cam.position.y += (ty - cam.position.y) * k;
    cam.position.z += (tz - cam.position.z) * k;
    cam.lookAt(selectedId ? -0.04 : tx * 0.3, selectedId ? 0.45 : 0.49, 0);
  });

  const pal = AMBIENCE_PALETTES[ambience];

  return (
    <>
      <color attach="background" args={[pal.bg]} />
      <fog attach="fog" args={[pal.fog, 5.8, 12.5]} />

      <Environment resolution={128} frames={1} environmentIntensity={pal.envIntensity}>
        <Lightformer form="rect" intensity={3.0} color="#FFE9C6" position={[-2.2, 2.8, 2.4]} rotation={[Math.PI / 4, Math.PI / 5, 0]} scale={[4.8, 2.2, 1]} />
        <Lightformer form="rect" intensity={1.9} color="#FFCF8C" position={[0, 1.4, 3.8]} scale={[5.2, 1.4, 1]} />
        <Lightformer form="rect" intensity={1.5} color="#A6C4EC" position={[3.6, 1.5, 1.8]} rotation={[0, -Math.PI / 3, 0]} scale={[2.6, 2.2, 1]} />
      </Environment>

      <ambientLight intensity={0.48} color="#FFF3DF" />
      <directionalLight
        ref={keyLight}
        position={[-2.8, 3.2, 2.8]}
        intensity={pal.keyIntensity}
        color={pal.keyColor}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
      />
      <pointLight ref={fillLight} position={[2.2, 1.1, 1.9]} intensity={pal.fillIntensity} distance={8} color={pal.fillColor} />
      <directionalLight ref={rimLight} position={[2.8, 1.8, -1.8]} intensity={pal.rimIntensity} color={pal.rimColor} />

      {/* Studio Glass volumetric window shafts & rain-on-glass atmosphere */}
      <StudioGlassAtmosphere ambience={ambience} blinds={blinds} reduced={reduced} />

      {/* Architectural Studio Wall behind the shelf */}
      <mesh
        position={[0, 0.72, -0.52]}
        receiveShadow
        onClick={() => onSelect(null)}
      >
        <planeGeometry args={[12, 5.5]} />
        <meshStandardMaterial ref={wallMat} color={pal.wall} roughness={0.92} metalness={0.02} />
      </mesh>
      {/* Subtle architectural wainscoted panel moulding lines on back wall */}
      {[-2.4, -1.2, 0, 1.2, 2.4].map((x) => (
        <mesh key={x} position={[x, 0.82, -0.495]} receiveShadow>
          <boxGeometry args={[0.024, 3.4, 0.018]} />
          <meshStandardMaterial color="#19130F" roughness={0.86} />
        </mesh>
      ))}

      {/* Beveled Architectural Walnut Shelf Plank + Brushed Brass Front Inlay */}
      <group position={[0, -0.048, 0.04]}>
        <mesh receiveShadow castShadow>
          <boxGeometry args={[Math.max(4.8, rowSpan + 1.4), 0.095, 0.78]} />
          <meshStandardMaterial map={walnutTex} roughness={0.36} metalness={0.06} />
        </mesh>
        {/* Brushed brass architectural front bead */}
        <mesh position={[0, 0.032, 0.392]}>
          <boxGeometry args={[Math.max(4.8, rowSpan + 1.4), 0.010, 0.008]} />
          <meshStandardMaterial color="#C8A054" roughness={0.28} metalness={0.88} />
        </mesh>
        {/* Under-shelf shadow apron */}
        <mesh position={[0, -0.075, -0.14]} receiveShadow>
          <boxGeometry args={[Math.max(4.4, rowSpan + 1.0), 0.06, 0.42]} />
          <meshStandardMaterial color="#1A100B" roughness={0.8} />
        </mesh>
      </group>

      {/* Soft realistic ambient occlusion contact shadow grounding every book onto the walnut plank */}
      <ContactShadows
        position={[0, 0.001, 0.04]}
        opacity={0.62}
        scale={Math.max(5.5, rowSpan + 1.6)}
        blur={2.1}
        far={1.2}
        resolution={512}
        color="#0A0604"
      />

      {/* Sculpted Brass Bookends flanking the row */}
      <group position={[-(rowSpan / 2 + 0.06), 0.14, 0.02]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.022, 0.28, 0.34]} />
          <meshStandardMaterial color="#B99148" roughness={0.32} metalness={0.86} />
        </mesh>
        <mesh position={[-0.045, -0.132, 0]} castShadow>
          <boxGeometry args={[0.09, 0.016, 0.34]} />
          <meshStandardMaterial color="#9F7836" roughness={0.36} metalness={0.84} />
        </mesh>
      </group>
      <group position={[rowSpan / 2 + 0.06, 0.14, 0.02]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.022, 0.28, 0.34]} />
          <meshStandardMaterial color="#B99148" roughness={0.32} metalness={0.86} />
        </mesh>
        <mesh position={[0.045, -0.132, 0]} castShadow>
          <boxGeometry args={[0.09, 0.016, 0.34]} />
          <meshStandardMaterial color="#9F7836" roughness={0.36} metalness={0.84} />
        </mesh>
      </group>

      {/* All physical 3D books + Reader's Journal */}
      <group>
        {volumes.map((vol) => (
          <SculptedHardcover
            key={vol.id}
            vol={vol}
            selected={selectedId === vol.id}
            hovered={hoveredId === vol.id}
            anySelected={selectedId !== null}
            reduced={reduced}
            dragRot={dragRot}
            onHover={onHover}
            onSelect={(id) => onSelect(selectedId === id ? null : id)}
          />
        ))}
      </group>

      {/* Atmospheric floating sunlit dust motes / candle embers */}
      {!reduced && (
        <Sparkles
          count={ambience === 'candle' ? 38 : 26}
          scale={[Math.max(4.4, rowSpan + 1.0), 1.9, 1.8]}
          position={[0, 0.85, 0.45]}
          size={ambience === 'candle' ? 1.8 : 1.35}
          speed={pal.sparkleSpeed}
          opacity={0.48}
          color={pal.sparkleColor}
        />
      )}
    </>
  );
}

export function StudioShelfHeroCanvas({
  entries,
  selectedId,
  hoveredId,
  ambience,
  blinds,
  reduced,
  dragRot,
  onHover,
  onSelect,
}: {
  entries: StudioShelfEntry[];
  selectedId: string | null;
  hoveredId: string | null;
  ambience: StudioAmbience;
  blinds: number;
  reduced: boolean;
  dragRot: React.MutableRefObject<{ x: number; y: number }>;
  onHover: (id: string | null) => void;
  onSelect: (id: string | null) => void;
}) {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ fov: 32, near: 0.1, far: 30, position: [0, 0.62, 3.35] }}
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.08,
      }}
    >
      <ArchitecturalShelfStage
        entries={entries}
        selectedId={selectedId}
        hoveredId={hoveredId}
        ambience={ambience}
        blinds={blinds}
        reduced={reduced}
        dragRot={dragRot}
        onHover={onHover}
        onSelect={onSelect}
      />
    </Canvas>
  );
}
