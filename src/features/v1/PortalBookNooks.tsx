import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';

export interface PortalAlcoveSpec {
  id: string;
  workId: string;
  title: string;
  subtitle: string;
  bayIndex: number; // 0 = left, 1 = center, 2 = right
  rowIndex: number; // 0 = bottom, 1 = eye-low, 2 = eye-high, 3 = top
  zCenter: number;
  width: number;
  kind: 'galaxy' | 'castle' | 'library' | 'sea' | 'garden';
  accent: string;
}

/**
 * Five miniature 3D book-nook shadow-boxes recessed directly into the 0.30m-deep
 * walnut bookcase bays. Because they occupy real physical depth inside the shelf
 * (rather than expensive off-screen FBO passes), they exhibit genuine 3D parallax
 * from every camera angle at full 60fps across desktop and mobile.
 */
export const PORTAL_ALCOVES: PortalAlcoveSpec[] = [
  {
    id: 'portal-galaxy',
    workId: 'time-machine',
    title: 'The Time Machine',
    subtitle: 'Starry Nebula Observatory · Science Fiction',
    bayIndex: 0,
    rowIndex: 2,
    zCenter: -1.85,
    width: 0.38,
    kind: 'galaxy',
    accent: '#4F8BFF',
  },
  {
    id: 'portal-garden',
    workId: 'oz',
    title: 'The Wonderful Wizard of Oz',
    subtitle: 'Emerald Lantern Glade · Fantasy',
    bayIndex: 0,
    rowIndex: 1,
    zCenter: -1.62,
    width: 0.36,
    kind: 'garden',
    accent: '#3BD292',
  },
  {
    id: 'portal-library',
    workId: 'wonderland',
    title: "Alice's Adventures in Wonderland",
    subtitle: 'Arched Library Corridor · Fantasy',
    bayIndex: 1,
    rowIndex: 1,
    zCenter: -0.45,
    width: 0.44,
    kind: 'library',
    accent: '#F5B84B',
  },
  {
    id: 'portal-sea',
    workId: 'treasure-island',
    title: 'Treasure Island',
    subtitle: 'Deep-Sea Bioluminescent Reef · Adventure',
    bayIndex: 2,
    rowIndex: 2,
    zCenter: 0.95,
    width: 0.38,
    kind: 'sea',
    accent: '#28C4D4',
  },
  {
    id: 'portal-castle',
    workId: 'dracula',
    title: 'Dracula',
    subtitle: 'Moonlit Carpathian Crag · Gothic',
    bayIndex: 2,
    rowIndex: 0,
    zCenter: 0.88,
    width: 0.36,
    kind: 'castle',
    accent: '#D4576B',
  },
];

const NOOK_DEPTH = 0.27;

/** Recessed dark velvet box shell that hides the room back wall and frames the miniature world. */
function ShadowBoxShell({
  w,
  h,
  bg,
  glow,
}: {
  w: number;
  h: number;
  bg: string;
  glow: string;
}) {
  return (
    <group>
      {/* Back sky/backdrop panel */}
      <mesh position={[0, 0, -NOOK_DEPTH]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial color={bg} />
      </mesh>
      {/* Soft luminous horizon band on back wall */}
      <mesh position={[0, -h * 0.14, -NOOK_DEPTH + 0.004]}>
        <planeGeometry args={[w * 0.94, h * 0.42]} />
        <meshBasicMaterial color={glow} transparent opacity={0.28} />
      </mesh>
      {/* Left interior wall */}
      <mesh position={[-w / 2, 0, -NOOK_DEPTH / 2]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[NOOK_DEPTH, h]} />
        <meshStandardMaterial color="#120C0A" roughness={0.9} />
      </mesh>
      {/* Right interior wall */}
      <mesh position={[w / 2, 0, -NOOK_DEPTH / 2]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[NOOK_DEPTH, h]} />
        <meshStandardMaterial color="#120C0A" roughness={0.9} />
      </mesh>
      {/* Top interior ceiling */}
      <mesh position={[0, h / 2, -NOOK_DEPTH / 2]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w, NOOK_DEPTH]} />
        <meshStandardMaterial color="#100A08" roughness={0.9} />
      </mesh>
      {/* Floor */}
      <mesh position={[0, -h / 2, -NOOK_DEPTH / 2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w, NOOK_DEPTH]} />
        <meshStandardMaterial color="#1A120E" roughness={0.85} />
      </mesh>
    </group>
  );
}

function GalaxyMiniature({ w, h, reduced }: { w: number; h: number; reduced: boolean }) {
  const rings = useRef<THREE.Group>(null);
  const stars = useMemo(() => {
    const out: [number, number, number, number][] = [];
    for (let i = 0; i < 24; i++) {
      const a = (i * 2.39996) % (Math.PI * 2);
      const r = 0.03 + ((i * 37) % 100) / 100 * (w * 0.36);
      out.push([
        Math.cos(a) * r,
        (((i * 53) % 100) / 100 - 0.5) * (h * 0.78),
        -0.06 - ((i * 29) % 100) / 100 * 0.18,
        0.004 + (i % 3) * 0.0025,
      ]);
    }
    return out;
  }, [w, h]);

  useFrame((_, dt) => {
    if (!reduced && rings.current) {
      rings.current.rotation.y += dt * 0.55;
      rings.current.rotation.x += dt * 0.18;
    }
  });

  return (
    <group>
      <ShadowBoxShell w={w} h={h} bg="#0A102B" glow="#3F67E8" />
      <group ref={rings} position={[0, 0.02, -0.15]}>
        <mesh>
          <sphereGeometry args={[0.042, 16, 16]} />
          <meshBasicMaterial color="#91BEFF" />
        </mesh>
        <mesh rotation={[0.5, 0.2, 0]}>
          <torusGeometry args={[0.088, 0.005, 8, 32]} />
          <meshBasicMaterial color="#F2C864" />
        </mesh>
        <mesh rotation={[-0.6, 0.9, 0.3]}>
          <torusGeometry args={[0.118, 0.0035, 8, 32]} />
          <meshBasicMaterial color="#7AAEFF" />
        </mesh>
      </group>
      {stars.map((s, i) => (
        <mesh key={i} position={[s[0], s[1], s[2]]}>
          <sphereGeometry args={[s[3], 6, 6]} />
          <meshBasicMaterial color={i % 3 === 0 ? '#FFE6A8' : '#CFE2FF'} />
        </mesh>
      ))}
    </group>
  );
}

function CastleMiniature({ w, h, reduced }: { w: number; h: number; reduced: boolean }) {
  const mist = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!reduced && mist.current) {
      mist.current.position.x = Math.sin(clock.elapsedTime * 0.6) * 0.025;
    }
  });

  return (
    <group>
      <ShadowBoxShell w={w} h={h} bg="#160B18" glow="#8B2D48" />
      {/* Luminous full harvest moon */}
      <mesh position={[0.06, h * 0.2, -NOOK_DEPTH + 0.012]}>
        <circleGeometry args={[0.068, 24]} />
        <meshBasicMaterial color="#FFF0C8" />
      </mesh>
      {/* Jagged crag base */}
      <mesh position={[0, -h * 0.34, -0.17]}>
        <coneGeometry args={[0.14, 0.16, 6]} />
        <meshBasicMaterial color="#18121B" />
      </mesh>
      {/* Main Gothic keep & spires */}
      <mesh position={[-0.02, -h * 0.1, -0.16]}>
        <boxGeometry args={[0.09, 0.18, 0.05]} />
        <meshBasicMaterial color="#120E16" />
      </mesh>
      <mesh position={[-0.06, 0.02, -0.15]}>
        <cylinderGeometry args={[0.018, 0.024, 0.16, 8]} />
        <meshBasicMaterial color="#140F1A" />
      </mesh>
      <mesh position={[-0.06, 0.13, -0.15]}>
        <coneGeometry args={[0.026, 0.075, 8]} />
        <meshBasicMaterial color="#1E1426" />
      </mesh>
      <mesh position={[0.04, 0.0, -0.15]}>
        <cylinderGeometry args={[0.016, 0.02, 0.13, 8]} />
        <meshBasicMaterial color="#140F1A" />
      </mesh>
      <mesh position={[0.04, 0.095, -0.15]}>
        <coneGeometry args={[0.024, 0.065, 8]} />
        <meshBasicMaterial color="#1E1426" />
      </mesh>
      {/* Glowing crimson-amber tower windows */}
      <mesh position={[-0.06, 0.03, -0.12]}>
        <planeGeometry args={[0.014, 0.026]} />
        <meshBasicMaterial color="#FF9E44" />
      </mesh>
      <mesh position={[-0.02, -0.04, -0.125]}>
        <planeGeometry args={[0.016, 0.028]} />
        <meshBasicMaterial color="#FFB85C" />
      </mesh>
      {/* Drifting valley mist */}
      <mesh ref={mist} position={[0, -h * 0.28, -0.09]}>
        <planeGeometry args={[w * 0.88, 0.08]} />
        <meshBasicMaterial color="#B57BA6" transparent opacity={0.18} />
      </mesh>
    </group>
  );
}

function LibraryCorridorMiniature({ w, h, reduced }: { w: number; h: number; reduced: boolean }) {
  const keyRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!reduced && keyRef.current) {
      keyRef.current.position.y = -0.02 + Math.sin(clock.elapsedTime * 1.4) * 0.016;
      keyRef.current.rotation.y = clock.elapsedTime * 0.8;
    }
  });

  const depths = [-0.05, -0.11, -0.17, -0.22];
  return (
    <group>
      <ShadowBoxShell w={w} h={h} bg="#23140A" glow="#F4AE48" />
      {/* Warm golden vanishing portal glow at back */}
      <mesh position={[0, -0.02, -NOOK_DEPTH + 0.01]}>
        <circleGeometry args={[0.085, 24]} />
        <meshBasicMaterial color="#FFD57E" />
      </mesh>
      {/* Recessed gothic perspective arches */}
      {depths.map((z, idx) => {
        const s = 1 - idx * 0.14;
        return (
          <group key={z} position={[0, 0, z]} scale={[s, s, 1]}>
            <mesh position={[-w * 0.38, -0.02, 0]}>
              <boxGeometry args={[0.032, h * 0.88, 0.018]} />
              <meshBasicMaterial color={idx % 2 === 0 ? '#3E2311' : '#2C180B'} />
            </mesh>
            <mesh position={[w * 0.38, -0.02, 0]}>
              <boxGeometry args={[0.032, h * 0.88, 0.018]} />
              <meshBasicMaterial color={idx % 2 === 0 ? '#3E2311' : '#2C180B'} />
            </mesh>
            <mesh position={[0, h * 0.34, 0]}>
              <torusGeometry args={[w * 0.38, 0.016, 6, 16, Math.PI]} />
              <meshBasicMaterial color="#58341B" />
            </mesh>
          </group>
        );
      })}
      {/* Floating golden lantern / key orb */}
      <group ref={keyRef} position={[0, -0.02, -0.14]}>
        <mesh>
          <octahedronGeometry args={[0.026, 0]} />
          <meshBasicMaterial color="#FFE291" />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.044, 0.004, 6, 20]} />
          <meshBasicMaterial color="#F2B84B" />
        </mesh>
      </group>
    </group>
  );
}

function SeaMiniature({ w, h, reduced }: { w: number; h: number; reduced: boolean }) {
  const bubbles = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!reduced && bubbles.current) {
      bubbles.current.position.y = Math.sin(clock.elapsedTime * 1.1) * 0.022;
    }
  });

  return (
    <group>
      <ShadowBoxShell w={w} h={h} bg="#062230" glow="#24B8CC" />
      {/* Sunbeams piercing water from top */}
      <mesh position={[-0.04, 0.08, -0.22]} rotation={[0, 0, -0.22]}>
        <planeGeometry args={[0.08, h * 0.85]} />
        <meshBasicMaterial color="#5CE4F2" transparent opacity={0.16} />
      </mesh>
      <mesh position={[0.07, 0.06, -0.20]} rotation={[0, 0, -0.15]}>
        <planeGeometry args={[0.05, h * 0.8]} />
        <meshBasicMaterial color="#7CF2FF" transparent opacity={0.14} />
      </mesh>
      {/* Layered coral pillars */}
      <mesh position={[-0.09, -h * 0.22, -0.14]}>
        <coneGeometry args={[0.045, 0.16, 7]} />
        <meshBasicMaterial color="#0D4F5C" />
      </mesh>
      <mesh position={[0.09, -h * 0.2, -0.16]}>
        <coneGeometry args={[0.05, 0.18, 7]} />
        <meshBasicMaterial color="#126370" />
      </mesh>
      {/* Sunken brass treasure glint */}
      <mesh position={[0, -h * 0.34, -0.13]}>
        <boxGeometry args={[0.075, 0.048, 0.05]} />
        <meshBasicMaterial color="#6D4722" />
      </mesh>
      <mesh position={[0, -h * 0.31, -0.102]}>
        <boxGeometry args={[0.078, 0.01, 0.008]} />
        <meshBasicMaterial color="#F5CB67" />
      </mesh>
      {/* Glowing jellyfish / rising bubbles */}
      <group ref={bubbles}>
        {([
          [-0.05, 0.06, -0.12, 0.016],
          [0.04, 0.11, -0.14, 0.012],
          [0.01, -0.02, -0.1, 0.009],
          [-0.02, 0.16, -0.16, 0.008],
        ] as [number, number, number, number][]).map((b, i) => (
          <mesh key={i} position={[b[0], b[1], b[2]]}>
            <sphereGeometry args={[b[3], 10, 10]} />
            <meshBasicMaterial color="#8FF6FF" transparent opacity={0.78} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function GardenMiniature({ w, h, reduced }: { w: number; h: number; reduced: boolean }) {
  const fireflies = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!reduced && fireflies.current) {
      fireflies.current.position.y = Math.sin(clock.elapsedTime * 1.3) * 0.018;
    }
  });

  return (
    <group>
      <ShadowBoxShell w={w} h={h} bg="#0A241B" glow="#30C886" />
      {/* Distant Emerald City spires */}
      <mesh position={[0, 0.02, -0.22]}>
        <coneGeometry args={[0.042, 0.2, 6]} />
        <meshBasicMaterial color="#2CE695" />
      </mesh>
      <mesh position={[-0.055, -0.03, -0.21]}>
        <coneGeometry args={[0.028, 0.14, 6]} />
        <meshBasicMaterial color="#1FB878" />
      </mesh>
      <mesh position={[0.055, -0.04, -0.21]}>
        <coneGeometry args={[0.028, 0.13, 6]} />
        <meshBasicMaterial color="#1FB878" />
      </mesh>
      {/* Winding yellow brick path */}
      <mesh position={[0, -h * 0.42, -0.14]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.065, 0.22]} />
        <meshBasicMaterial color="#F2C957" />
      </mesh>
      {/* Forest canopy framing left & right */}
      <mesh position={[-w * 0.34, 0.04, -0.1]}>
        <cylinderGeometry args={[0.018, 0.028, h * 0.85, 6]} />
        <meshBasicMaterial color="#1B3022" />
      </mesh>
      <mesh position={[w * 0.34, 0.04, -0.1]}>
        <cylinderGeometry args={[0.018, 0.028, h * 0.85, 6]} />
        <meshBasicMaterial color="#1B3022" />
      </mesh>
      {/* Floating golden fireflies */}
      <group ref={fireflies}>
        {([
          [-0.05, 0.04, -0.1],
          [0.06, -0.02, -0.11],
          [0.01, 0.12, -0.13],
          [-0.04, -0.08, -0.09],
        ] as [number, number, number][]).map((p, i) => (
          <mesh key={i} position={p}>
            <sphereGeometry args={[0.008, 8, 8]} />
            <meshBasicMaterial color="#FFE88A" />
          </mesh>
        ))}
      </group>
    </group>
  );
}

export function PortalBookNooks({
  shelvesY,
  frontX,
  rowHeight,
  reduced,
  onHover,
  onPick,
}: {
  shelvesY: number[];
  frontX: number;
  rowHeight: number;
  reduced: boolean;
  onHover: (label: string | null) => void;
  onPick: (workId: string) => void;
}) {
  return (
    <group>
      {PORTAL_ALCOVES.map((al) => {
        const yBase = shelvesY[al.rowIndex]!;
        const h = rowHeight - 0.06;
        const yCenter = yBase + h / 2 + 0.01;
        return (
          <group
            key={al.id}
            position={[frontX + 0.01, yCenter, al.zCenter]}
            rotation={[0, Math.PI / 2, 0]}
            onPointerOver={(e) => {
              e.stopPropagation();
              onHover(`Step into ${al.title} · ${al.subtitle}`);
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
              onHover(null);
              document.body.style.cursor = '';
            }}
            onClick={(e) => {
              e.stopPropagation();
              onPick(al.workId);
            }}
          >
            {/* Carved walnut portal surround */}
            <mesh position={[-al.width / 2 - 0.015, 0, -0.02]}>
              <boxGeometry args={[0.032, h, 0.07]} />
              <meshStandardMaterial color="#3A2212" roughness={0.48} />
            </mesh>
            <mesh position={[al.width / 2 + 0.015, 0, -0.02]}>
              <boxGeometry args={[0.032, h, 0.07]} />
              <meshStandardMaterial color="#3A2212" roughness={0.48} />
            </mesh>
            <mesh position={[0, h / 2 + 0.012, -0.02]}>
              <boxGeometry args={[al.width + 0.064, 0.034, 0.08]} />
              <meshStandardMaterial color="#4A2D18" roughness={0.45} />
            </mesh>
            {/* Brass trim inlay */}
            <mesh position={[0, h / 2 - 0.008, 0.018]}>
              <boxGeometry args={[al.width + 0.01, 0.008, 0.008]} />
              <meshStandardMaterial color="#D4A84B" metalness={0.85} roughness={0.3} />
            </mesh>

            {/* Physical recessed 3D miniature book-nook diorama */}
            {al.kind === 'galaxy' && <GalaxyMiniature w={al.width} h={h - 0.02} reduced={reduced} />}
            {al.kind === 'castle' && <CastleMiniature w={al.width} h={h - 0.02} reduced={reduced} />}
            {al.kind === 'library' && <LibraryCorridorMiniature w={al.width} h={h - 0.02} reduced={reduced} />}
            {al.kind === 'sea' && <SeaMiniature w={al.width} h={h - 0.02} reduced={reduced} />}
            {al.kind === 'garden' && <GardenMiniature w={al.width} h={h - 0.02} reduced={reduced} />}

            {/* Invisible click-catcher glass pane at opening */}
            <mesh position={[0, 0, 0.008]}>
              <planeGeometry args={[al.width, h - 0.02]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
