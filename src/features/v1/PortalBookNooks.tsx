import { useFrame, useLoader } from '@react-three/fiber';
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
  artUrl: string;
  moteColor: string;
}

/**
 * Five recessed, luminous miniature book-nook worlds tucked physically inside the
 * 0.30m-deep walnut bookcase bays. Each combines bespoke high-detail diorama artwork
 * on the deep recessed plane with 3D velvet shadow-box walls, carved walnut/brass
 * framing, and floating animated 3D light motes in front of the scene for real parallax.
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
    accent: '#78B0FF',
    artUrl: '/art/variations/portals/galaxy.webp',
    moteColor: '#FFE8A6',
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
    accent: '#4BE0A0',
    artUrl: '/art/variations/portals/garden.webp',
    moteColor: '#FFE885',
  },
  {
    id: 'portal-library',
    workId: 'wonderland',
    title: "Alice's Adventures in Wonderland",
    subtitle: 'Infinite Candlelit Library · Fantasy',
    bayIndex: 1,
    rowIndex: 1,
    zCenter: -0.45,
    width: 0.44,
    kind: 'library',
    accent: '#F6C260',
    artUrl: '/art/variations/portals/library.webp',
    moteColor: '#FFD980',
  },
  {
    id: 'portal-sea',
    workId: 'treasure-island',
    title: 'Treasure Island',
    subtitle: 'Bioluminescent Sunken Galleon · Adventure',
    bayIndex: 2,
    rowIndex: 2,
    zCenter: 0.95,
    width: 0.38,
    kind: 'sea',
    accent: '#40DCE8',
    artUrl: '/art/variations/portals/sea.webp',
    moteColor: '#A6F7FF',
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
    accent: '#E07288',
    artUrl: '/art/variations/portals/castle.webp',
    moteColor: '#FFBA7A',
  },
];

const NOOK_DEPTH = 0.25;

function LuminousAlcove({
  alcove,
  yCenter,
  frontX,
  height,
  reduced,
  onHover,
  onPick,
}: {
  alcove: PortalAlcoveSpec;
  yCenter: number;
  frontX: number;
  height: number;
  reduced: boolean;
  onHover: (label: string | null) => void;
  onPick: (workId: string) => void;
}) {
  const tex = useLoader(THREE.TextureLoader, alcove.artUrl);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const motesRef = useRef<THREE.Group>(null);
  const shimmerRef = useRef<THREE.MeshBasicMaterial>(null);

  const motes = useMemo(() => {
    const out: [number, number, number, number, number][] = [];
    for (let i = 0; i < 12; i++) {
      out.push([
        (((i * 37) % 100) / 100 - 0.5) * (alcove.width * 0.72),
        (((i * 59) % 100) / 100 - 0.5) * (height * 0.72),
        -0.05 - ((i * 23) % 100) / 100 * 0.16,
        0.0045 + (i % 3) * 0.0022,
        i * 0.9,
      ]);
    }
    return out;
  }, [alcove.width, height]);

  useFrame(({ clock }) => {
    if (reduced) return;
    const t = clock.elapsedTime;
    if (motesRef.current) {
      motesRef.current.children.forEach((child, idx) => {
        const spec = motes[idx];
        if (!spec) return;
        const speed = alcove.kind === 'sea' ? 0.9 : 0.65;
        child.position.y = spec[1] + Math.sin(t * speed + spec[4]) * 0.022;
        child.position.x = spec[0] + Math.cos(t * 0.5 + spec[4]) * 0.012;
      });
    }
    if (shimmerRef.current) {
      shimmerRef.current.opacity = 0.14 + Math.sin(t * 1.4 + alcove.zCenter) * 0.05;
    }
  });

  const w = alcove.width;
  const h = height - 0.015;

  return (
    <group
      position={[frontX + 0.012, yCenter, alcove.zCenter]}
      rotation={[0, Math.PI / 2, 0]}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHover(`Step into ${alcove.title} · ${alcove.subtitle}`);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        onHover(null);
        document.body.style.cursor = '';
      }}
      onClick={(e) => {
        e.stopPropagation();
        onPick(alcove.workId);
      }}
    >
      {/* Carved dark walnut outer proscenium frame */}
      <mesh position={[-w / 2 - 0.016, 0, -0.012]}>
        <boxGeometry args={[0.032, h + 0.02, 0.06]} />
        <meshStandardMaterial color="#3A2212" roughness={0.46} />
      </mesh>
      <mesh position={[w / 2 + 0.016, 0, -0.012]}>
        <boxGeometry args={[0.032, h + 0.02, 0.06]} />
        <meshStandardMaterial color="#3A2212" roughness={0.46} />
      </mesh>
      <mesh position={[0, h / 2 + 0.014, -0.012]}>
        <boxGeometry args={[w + 0.064, 0.034, 0.072]} />
        <meshStandardMaterial color="#4A2D18" roughness={0.42} />
      </mesh>
      {/* Antique brass trim inlay along top & bottom */}
      <mesh position={[0, h / 2 - 0.004, 0.022]}>
        <boxGeometry args={[w + 0.012, 0.008, 0.008]} />
        <meshStandardMaterial color="#DFB459" metalness={0.86} roughness={0.28} />
      </mesh>
      <mesh position={[0, -h / 2 + 0.004, 0.022]}>
        <boxGeometry args={[w + 0.012, 0.006, 0.008]} />
        <meshStandardMaterial color="#C89B42" metalness={0.86} roughness={0.32} />
      </mesh>

      {/* Recessed 3D shadow-box side walls & floor/ceiling */}
      <mesh position={[-w / 2, 0, -NOOK_DEPTH / 2]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[NOOK_DEPTH, h]} />
        <meshStandardMaterial color="#18100C" roughness={0.88} />
      </mesh>
      <mesh position={[w / 2, 0, -NOOK_DEPTH / 2]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[NOOK_DEPTH, h]} />
        <meshStandardMaterial color="#18100C" roughness={0.88} />
      </mesh>
      <mesh position={[0, h / 2, -NOOK_DEPTH / 2]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w, NOOK_DEPTH]} />
        <meshStandardMaterial color="#140D0A" roughness={0.88} />
      </mesh>
      <mesh position={[0, -h / 2, -NOOK_DEPTH / 2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w, NOOK_DEPTH]} />
        <meshStandardMaterial color="#241710" roughness={0.82} />
      </mesh>

      {/* Deep illuminated miniature book-nook artwork plane (self-lit for magical shelf glow!) */}
      <mesh position={[0, 0, -NOOK_DEPTH + 0.01]}>
        <planeGeometry args={[w * 1.04, h * 1.02]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>

      {/* Soft atmospheric colour-spill veil floating at mid-depth */}
      <mesh position={[0, 0, -0.09]}>
        <planeGeometry args={[w * 0.96, h * 0.96]} />
        <meshBasicMaterial
          ref={shimmerRef}
          color={alcove.accent}
          transparent
          opacity={0.14}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Floating 3D foreground light motes (fireflies / stars / embers / bubbles) for real parallax */}
      <group ref={motesRef}>
        {motes.map((m, idx) => (
          <mesh key={idx} position={[m[0], m[1], m[2]]}>
            <sphereGeometry args={[m[3], 8, 8]} />
            <meshBasicMaterial color={alcove.moteColor} toneMapped={false} />
          </mesh>
        ))}
      </group>

      {/* Invisible front click-catcher */}
      <mesh position={[0, 0, 0.01]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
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
        const h = rowHeight - 0.055;
        const yCenter = yBase + h / 2 + 0.01;
        return (
          <LuminousAlcove
            key={al.id}
            alcove={al}
            yCenter={yCenter}
            frontX={frontX}
            height={h}
            reduced={reduced}
            onHover={onHover}
            onPick={onPick}
          />
        );
      })}
    </group>
  );
}
