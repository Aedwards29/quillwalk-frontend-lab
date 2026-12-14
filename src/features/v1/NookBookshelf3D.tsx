import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { WorkSummary } from '../../adapters/contracts';
import { GENRE_COLOUR } from '../book/series';
import { getFillerSpineTexture, getPagesTexture, getWorkTextures } from '../v3/proceduralBooks';
import { PORTAL_ALCOVES } from './PortalBookNooks';

const FILLERS = [
  '#5A1A26', // Oxblood morocco
  '#1C4231', // Forest green
  '#1A3352', // Prussian navy
  '#7A4A1F', // Ochre calfskin
  '#42224F', // Royal plum
  '#6E2E1E', // Burnt terracotta
  '#2F464B', // Slate teal
  '#5E3C24', // Chestnut walnut
  '#4E1624', // Deep claret
  '#2E3B26', // Moss cloth
];

interface BookSlot {
  id: string;
  kind: 'work' | 'filler';
  work?: WorkSummary;
  z: number;
  yBase: number;
  width: number; // spine thickness along Z
  height: number;
  depth: number; // along X
  cloth: string;
  variant: number;
}

let sharedPagesMat: THREE.MeshStandardMaterial | null = null;
const fillerMatCache = new Map<string, THREE.MeshStandardMaterial[]>();

function getSharedPagesMat() {
  if (!sharedPagesMat) {
    sharedPagesMat = new THREE.MeshStandardMaterial({ map: getPagesTexture(), roughness: 0.85 });
  }
  return sharedPagesMat;
}

function getFillerMaterials(cloth: string, variant: number) {
  const key = `${cloth}:${variant % 5}`;
  const hit = fillerMatCache.get(key);
  if (hit) return hit;
  const pagesMat = getSharedPagesMat();
  const fSpine = getFillerSpineTexture(cloth, '#C9A258', variant);
  const clothMat = new THREE.MeshStandardMaterial({ color: cloth, roughness: 0.78 });
  const spineMat = new THREE.MeshStandardMaterial({ map: fSpine, roughness: 0.72, metalness: 0.08 });
  const mats = [spineMat, pagesMat, pagesMat, pagesMat, clothMat, clothMat];
  fillerMatCache.set(key, mats);
  return mats;
}

function ShelfVolume({
  slot,
  frontX,
  pulled,
  highlighted,
  reduced,
  onHover,
  onPick,
}: {
  slot: BookSlot;
  frontX: number;
  pulled: boolean;
  highlighted: boolean;
  reduced: boolean;
  onHover: (label: string | null) => void;
  onPick: (id: string) => void;
}) {
  const ref = useRef<THREE.Group>(null);
  const hoverState = useRef(false);
  const anim = useRef(0);

  const materials = useMemo(() => {
    if (slot.work) {
      const pagesMat = getSharedPagesMat();
      const tex = getWorkTextures(slot.work);
      const spineMat = new THREE.MeshStandardMaterial({ map: tex.spine, roughness: 0.66, metalness: 0.14 });
      const frontMat = new THREE.MeshStandardMaterial({ map: tex.front, roughness: 0.65, metalness: 0.12 });
      const backMat = new THREE.MeshStandardMaterial({ map: tex.back, roughness: 0.68, metalness: 0.08 });
      // Shelf faces +X! BoxGeometry: +x (spine), -x (fore-edge), +y (top), -y (bottom), +z (front cover), -z (back cover)
      return [spineMat, pagesMat, pagesMat, pagesMat, frontMat, backMat];
    }
    return getFillerMaterials(slot.cloth, slot.variant);
  }, [slot]);

  useFrame((_, dt) => {
    const g = ref.current;
    if (!g) return;
    const want = pulled ? 1 : (hoverState.current || highlighted) ? 0.35 : 0;
    const k = 1 - Math.exp(-dt * (reduced ? 25 : 8));
    anim.current += (want - anim.current) * k;
    const a = anim.current;
    const baseX = frontX - slot.depth / 2 + 0.015;
    const baseY = slot.yBase + slot.height / 2 + 0.002;
    g.position.set(baseX + a * 0.24, baseY + a * 0.015, slot.z);
    g.rotation.set(0, a * (pulled ? 0.92 : 0.08), -a * 0.06);
  });

  return (
    <group
      ref={ref}
      position={[frontX - slot.depth / 2 + 0.015, slot.yBase + slot.height / 2 + 0.002, slot.z]}
      onPointerOver={(e) => {
        if (slot.kind !== 'work') return;
        e.stopPropagation();
        hoverState.current = true;
        onHover(`${slot.work!.title} — ${slot.work!.author}`);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        if (slot.kind !== 'work') return;
        hoverState.current = false;
        onHover(null);
        document.body.style.cursor = '';
      }}
      onClick={(e) => {
        if (slot.kind !== 'work') return;
        e.stopPropagation();
        onPick(slot.id);
      }}
    >
      <mesh material={materials} castShadow receiveShadow>
        <boxGeometry args={[slot.depth, slot.height, slot.width]} />
      </mesh>
    </group>
  );
}

export function NookBookshelf3D({
  works,
  bays,
  shelvesY,
  frontX,
  pulledId,
  highlightId,
  reduced,
  onHover,
  onPick,
}: {
  works: WorkSummary[];
  bays: { id: string; zMin: number; zMax: number }[];
  shelvesY: number[];
  frontX: number;
  pulledId: string | null;
  highlightId: string | null;
  reduced: boolean;
  onHover: (label: string | null) => void;
  onPick: (id: string) => void;
}) {
  const slots = useMemo<BookSlot[]>(() => {
    const out: BookSlot[] = [];
    const queue = [...works];
    let seed = 42;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    // Place books neatly across all 3 bays x 4 rows, cleanly leaving gaps for the 5 Portal Alcoves
    for (let row = 0; row < shelvesY.length; row++) {
      const yBase = shelvesY[row]!;
      for (let bi = 0; bi < bays.length; bi++) {
        const bay = bays[bi]!;
        const portal = PORTAL_ALCOVES.find((p) => p.bayIndex === bi && p.rowIndex === row);
        const ranges: [number, number][] = portal
          ? [
              [bay.zMin + 0.03, portal.zCenter - portal.width / 2 - 0.04],
              [portal.zCenter + portal.width / 2 + 0.04, bay.zMax - 0.03],
            ]
          : [[bay.zMin + 0.03, bay.zMax - 0.03]];

        for (const [zStart, zEnd] of ranges) {
          let z = zStart;
          let countInSeg = 0;
          while (z < zEnd - 0.045) {
            // Place real classic volumes mostly in the eye-level rows (rows 1 & 2) so they are immediately reachable
            const putReal = queue.length > 0 && (row === 1 || row === 2) && countInSeg % 3 === 1;
            const w = putReal ? 0.048 + rand() * 0.01 : 0.032 + rand() * 0.022;
            if (z + w > zEnd) break;
            const h = putReal ? 0.34 + rand() * 0.05 : 0.25 + rand() * 0.12;
            const d = putReal ? 0.24 : 0.20 + rand() * 0.04;
            if (putReal) {
              const work = queue.shift()!;
              out.push({
                id: work.id,
                kind: 'work',
                work,
                z: z + w / 2,
                yBase,
                width: w,
                height: h,
                depth: d,
                cloth: GENRE_COLOUR[work.genre],
                variant: out.length,
              });
            } else {
              out.push({
                id: `f-${row}-${bi}-${out.length}`,
                kind: 'filler',
                z: z + w / 2,
                yBase,
                width: w,
                height: h,
                depth: d,
                cloth: FILLERS[Math.floor(rand() * FILLERS.length)]!,
                variant: out.length,
              });
            }
            z += w + 0.005;
            countInSeg++;
          }
        }
      }
    }
    return out;
  }, [works, bays, shelvesY]);

  return (
    <group>
      {slots.map((slot) => (
        <ShelfVolume
          key={slot.id}
          slot={slot}
          frontX={frontX}
          pulled={pulledId === slot.id}
          highlighted={highlightId === slot.id}
          reduced={reduced}
          onHover={onHover}
          onPick={onPick}
        />
      ))}
    </group>
  );
}
