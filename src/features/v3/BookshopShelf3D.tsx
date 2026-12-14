import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, Sparkles } from '@react-three/drei';
import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { WorkSummary } from '../../adapters/contracts';
import { GENRE_COLOUR } from '../book/series';
import { getFillerSpineTexture, getPagesTexture, getWorkTextures } from './proceduralBooks';

const FILLER_COLOURS = ['#3B2318', '#223328', '#1F2C3D', '#4A1F28', '#33243B', '#54351C'];

interface PlacedVolume {
  kind: 'work' | 'filler';
  id: string;
  work?: WorkSummary;
  x: number;
  width: number;
  height: number;
  depth: number;
  tiltZ: number;
  cloth: string;
  variant: number;
}

/**
 * Single physical hardcover book mesh: slightly overhanging cloth boards,
 * recessed cream page block, and crisp procedural front/back/spine typography.
 */
function HardcoverMesh({
  vol,
  selected,
  hovered,
  dimmed,
  reduced,
  dragRot,
  onHover,
  onSelect,
}: {
  vol: PlacedVolume;
  selected: boolean;
  hovered: boolean;
  dimmed: boolean;
  reduced: boolean;
  dragRot: React.MutableRefObject<{ x: number; y: number }>;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
}) {
  const group = useRef<THREE.Group>(null);
  const progress = useRef(0);
  const peek = useRef(0);

  const mats = useMemo(() => {
    const pagesTex = getPagesTexture();
    const pageMat = new THREE.MeshStandardMaterial({ map: pagesTex, roughness: 0.82, metalness: 0.02 });
    if (vol.work) {
      const tex = getWorkTextures(vol.work);
      const clothMat = new THREE.MeshStandardMaterial({ color: GENRE_COLOUR[vol.work.genre], roughness: 0.72, metalness: 0.06 });
      const spineMat = new THREE.MeshStandardMaterial({ map: tex.spine, roughness: 0.65, metalness: 0.14 });
      const frontMat = new THREE.MeshStandardMaterial({ map: tex.front, roughness: 0.64, metalness: 0.12 });
      const backMat = new THREE.MeshStandardMaterial({ map: tex.back, roughness: 0.68, metalness: 0.08 });
      // BoxGeometry faces: +x (right cover), -x (left cover), +y (top), -y (bottom), +z (spine facing shelf front), -z (fore-edge)
      return [backMat, frontMat, pageMat, pageMat, spineMat, pageMat, clothMat] as const;
    }
    const fSpine = getFillerSpineTexture(vol.cloth, '#C9A258', vol.variant);
    const clothMat = new THREE.MeshStandardMaterial({ color: vol.cloth, roughness: 0.78, metalness: 0.04 });
    const spineMat = new THREE.MeshStandardMaterial({ map: fSpine, roughness: 0.72, metalness: 0.1 });
    return [clothMat, clothMat, pageMat, pageMat, spineMat, pageMat, clothMat] as const;
  }, [vol]);

  const boxMaterials = useMemo(() => [mats[0], mats[1], mats[2], mats[3], mats[4], mats[5]], [mats]);

  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    const speed = reduced ? 24 : 5.5;
    const targetSel = selected ? 1 : 0;
    const targetPeek = hovered && !selected ? 1 : 0;
    progress.current += (targetSel - progress.current) * (1 - Math.exp(-dt * speed));
    peek.current += (targetPeek - peek.current) * (1 - Math.exp(-dt * (speed * 1.4)));

    const p = progress.current;
    const e = p * p * (3 - 2 * p);
    const k = peek.current;

    // Shelf resting pose vs center-stage inspection pose
    const restX = vol.x;
    const restY = vol.height / 2 + 0.002;
    const restZ = dimmed ? -0.10 : 0.0;

    // Center-stage inspect position (slightly left of center on desktop so inspector card sits cleanly on right)
    const inspX = -0.35;
    const inspY = 0.56 + (reduced ? 0 : Math.sin(state.clock.elapsedTime * 1.4) * 0.014);
    const inspZ = 1.65;

    g.position.set(
      THREE.MathUtils.lerp(restX, inspX, e),
      THREE.MathUtils.lerp(restY + k * 0.025, inspY, e),
      THREE.MathUtils.lerp(restZ + k * 0.24, inspZ, e),
    );

    // Rotate from spine-out (rotY = 0) to front-cover-facing-camera (rotY = +PI/2 - 0.18 + user drag)
    const targetRotY = e * (Math.PI / 2 - 0.18 + dragRot.current.y);
    const targetRotX = e * (0.04 + dragRot.current.x) - k * 0.07;
    const targetRotZ = vol.tiltZ * (1 - e);
    g.rotation.set(targetRotX, targetRotY, targetRotZ);

    const sc = THREE.MathUtils.lerp(1, 1.32, e);
    g.scale.setScalar(sc);
  });

  return (
    <group
      ref={group}
      onPointerOver={(e) => {
        if (vol.kind !== 'work') return;
        e.stopPropagation();
        onHover(vol.id);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        if (vol.kind !== 'work') return;
        onHover(null);
        document.body.style.cursor = '';
      }}
      onClick={(e) => {
        if (vol.kind !== 'work') return;
        e.stopPropagation();
        onSelect(vol.id);
      }}
    >
      {/* Main hardcover block */}
      <mesh material={boxMaterials} castShadow receiveShadow>
        <boxGeometry args={[vol.width, vol.height, vol.depth]} />
      </mesh>
      {/* Subtle rounded spine rib cap on +Z */}
      <mesh position={[0, 0, vol.depth / 2]} scale={[vol.width * 0.5, 1, 0.25]} material={mats[4]} castShadow>
        <cylinderGeometry args={[1, 1, vol.height, 14, 1, false, -Math.PI / 2, Math.PI]} />
      </mesh>
    </group>
  );
}

function ShelfStage({
  works,
  selectedId,
  hoveredId,
  activeGenre,
  reduced,
  dragRot,
  onHover,
  onSelect,
}: {
  works: WorkSummary[];
  selectedId: string | null;
  hoveredId: string | null;
  activeGenre: string;
  reduced: boolean;
  dragRot: React.MutableRefObject<{ x: number; y: number }>;
  onHover: (id: string | null) => void;
  onSelect: (id: string | null) => void;
}) {
  const volumes = useMemo<PlacedVolume[]>(() => {
    const out: PlacedVolume[] = [];
    // Interleave quiet clothbound bookends on outer flanks + all real editions center-stage
    const leftFillers = 3;
    const rightFillers = 3;
    let cursor = -1.78;
    for (let i = 0; i < leftFillers; i++) {
      const w = 0.088 + (i % 2) * 0.022;
      const h = 0.62 + ((i * 7) % 3) * 0.045;
      out.push({
        kind: 'filler',
        id: `filler-l-${i}`,
        x: cursor + w / 2,
        width: w,
        height: h,
        depth: 0.44,
        tiltZ: i === 0 ? 0.04 : 0,
        cloth: FILLER_COLOURS[i % FILLER_COLOURS.length]!,
        variant: i,
      });
      cursor += w + 0.012;
    }
    cursor += 0.08;
    works.forEach((w, idx) => {
      const width = 0.112 + (idx % 3) * 0.016;
      const height = 0.72 + ((idx * 5) % 4) * 0.032;
      out.push({
        kind: 'work',
        id: w.id,
        work: w,
        x: cursor + width / 2,
        width,
        height,
        depth: 0.50,
        tiltZ: 0,
        cloth: GENRE_COLOUR[w.genre],
        variant: idx,
      });
      cursor += width + 0.026;
    });
    cursor += 0.08;
    for (let i = 0; i < rightFillers; i++) {
      const w = 0.09 + ((i + 1) % 2) * 0.02;
      const h = 0.64 + ((i * 3) % 3) * 0.04;
      out.push({
        kind: 'filler',
        id: `filler-r-${i}`,
        x: cursor + w / 2,
        width: w,
        height: h,
        depth: 0.44,
        tiltZ: i === rightFillers - 1 ? -0.05 : 0,
        cloth: FILLER_COLOURS[(i + 3) % FILLER_COLOURS.length]!,
        variant: i + 4,
      });
      cursor += w + 0.012;
    }
    // Center the whole row cleanly around x = 0
    const mid = (out[0]!.x + out.at(-1)!.x) / 2;
    for (const v of out) v.x -= mid;
    return out;
  }, [works]);

  // Subtle camera breath + gentle lean toward hovered/selected book
  useFrame(({ camera }, dt) => {
    const cam = camera as THREE.PerspectiveCamera;
    const focusVol = volumes.find((v) => v.id === (selectedId ?? hoveredId));
    const tx = selectedId ? -0.08 : focusVol ? focusVol.x * 0.22 : 0;
    const ty = selectedId ? 0.64 : 0.62;
    const tz = selectedId ? 3.25 : 3.55;
    const k = 1 - Math.exp(-dt * (reduced ? 20 : 3.4));
    cam.position.x += (tx - cam.position.x) * k;
    cam.position.y += (ty - cam.position.y) * k;
    cam.position.z += (tz - cam.position.z) * k;
    cam.lookAt(selectedId ? -0.08 : tx * 0.4, 0.44, 0);
  });

  return (
    <>
      <color attach="background" args={['#15100C']} />
      <fog attach="fog" args={['#15100C', 6.5, 14]} />
      <Environment resolution={128} frames={1} environmentIntensity={0.68}>
        <Lightformer form="rect" intensity={3.0} color="#FFE4B8" position={[0, 3.2, 2.4]} rotation={[Math.PI / 3, 0, 0]} scale={[6.0, 2.0, 1]} />
        <Lightformer form="rect" intensity={2.2} color="#FFC278" position={[-3.4, 1.4, 2.2]} rotation={[0, Math.PI / 3, 0]} scale={[2.6, 2.2, 1]} />
        <Lightformer form="rect" intensity={1.8} color="#FFE8C2" position={[0, 1.1, 3.8]} scale={[4.5, 1.4, 1]} />
        <Lightformer form="rect" intensity={1.4} color="#9BB6E6" position={[3.6, 1.2, 1.8]} rotation={[0, -Math.PI / 3, 0]} scale={[2.4, 2.0, 1]} />
      </Environment>

      {/* Warm museum gallery lighting */}
      <ambientLight intensity={0.82} color="#FFF0D6" />
      <directionalLight position={[0.6, 2.6, 3.8]} intensity={1.65} color="#FFE4BC" />
      <spotLight position={[0.4, 3.4, 3.4]} angle={0.68} penumbra={0.85} intensity={4.8} color="#FFE2B5" castShadow />
      <pointLight position={[-2.4, 1.5, 2.2]} intensity={2.0} color="#FFBE73" />
      <pointLight position={[2.6, 1.3, 2.0]} intensity={1.5} color="#B4C8EE" />

      {/* Architectural Dark Walnut Gallery Shelf & Back Panelling */}
      <group onClick={() => onSelect(null)}>
        {/* Main walnut shelf plank */}
        <mesh position={[0, -0.045, 0.04]} receiveShadow castShadow>
          <boxGeometry args={[6.8, 0.09, 0.92]} />
          <meshStandardMaterial color="#452A18" roughness={0.42} metalness={0.06} />
        </mesh>
        {/* Brushed antique-brass front edge inlay */}
        <mesh position={[0, -0.045, 0.502]}>
          <boxGeometry args={[6.8, 0.016, 0.01]} />
          <meshStandardMaterial color="#DFB459" roughness={0.28} metalness={0.86} />
        </mesh>
        {/* Recessed walnut wall behind shelf */}
        <mesh position={[0, 1.2, -0.44]} receiveShadow>
          <planeGeometry args={[12, 6]} />
          <meshStandardMaterial color="#251811" roughness={0.78} />
        </mesh>
        {/* Warm recessed gallery wainscot mouldings behind shelf */}
        <mesh position={[0, 1.48, -0.02]}>
          <boxGeometry args={[6.8, 0.08, 0.84]} />
          <meshStandardMaterial color="#382113" roughness={0.48} />
        </mesh>
        <mesh position={[0, 1.44, 0.402]}>
          <boxGeometry args={[6.8, 0.012, 0.008]} />
          <meshStandardMaterial color="#C89D48" roughness={0.35} metalness={0.8} />
        </mesh>
      </group>

      {/* Soft contact shadows right onto the walnut plank */}
      <ContactShadows position={[0, 0.001, 0.05]} frames={1} resolution={256} opacity={0.56} scale={6.5} blur={1.8} far={1.5} color="#060403" />

      {/* All hardcover volumes */}
      {volumes.map((v) => {
        const dimmed = activeGenre !== 'all' && v.kind === 'work' && v.work?.genre !== activeGenre;
        return (
          <HardcoverMesh
            key={v.id}
            vol={v}
            selected={selectedId === v.id}
            hovered={hoveredId === v.id}
            dimmed={dimmed}
            reduced={reduced}
            dragRot={dragRot}
            onHover={onHover}
            onSelect={(id) => onSelect(selectedId === id ? null : id)}
          />
        );
      })}

      {/* Floating warm golden dust motes */}
      {!reduced && <Sparkles count={36} scale={[5.2, 2.2, 2.4]} size={1.4} speed={0.22} opacity={0.38} color="#F2CE84" />}
    </>
  );
}

export function BookshopShelf3D({
  works,
  selectedId,
  hoveredId,
  activeGenre,
  reduced,
  onHover,
  onSelect,
}: {
  works: WorkSummary[];
  selectedId: string | null;
  hoveredId: string | null;
  activeGenre: string;
  reduced: boolean;
  onHover: (id: string | null) => void;
  onSelect: (id: string | null) => void;
}) {
  const dragRot = useRef({ x: 0, y: 0 });
  const dragging = useRef(false);
  const lastPt = useRef({ x: 0, y: 0 });
  const [ready, setReady] = useState(false);

  // Reset drag rotation when selecting a different book
  const lastSelected = useRef<string | null>(null);
  if (lastSelected.current !== selectedId) {
    lastSelected.current = selectedId;
    dragRot.current = { x: 0, y: 0 };
  }

  return (
    <div
      className="qw-v3__canvas-wrap"
      data-ready={ready}
      onPointerDown={(e) => {
        if (!selectedId) return;
        dragging.current = true;
        lastPt.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerMove={(e) => {
        if (!dragging.current || !selectedId) return;
        const dx = e.clientX - lastPt.current.x;
        const dy = e.clientY - lastPt.current.y;
        lastPt.current = { x: e.clientX, y: e.clientY };
        dragRot.current.y = THREE.MathUtils.clamp(dragRot.current.y + dx * 0.0085, -2.5, 2.5);
        dragRot.current.x = THREE.MathUtils.clamp(dragRot.current.x + dy * 0.006, -0.45, 0.45);
      }}
      onPointerUp={() => { dragging.current = false; }}
      onPointerLeave={() => { dragging.current = false; }}
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ fov: 36, near: 0.1, far: 30, position: [0, 0.62, 3.55] }}
        onCreated={() => setReady(true)}
      >
        <ShelfStage
          works={works}
          selectedId={selectedId}
          hoveredId={hoveredId}
          activeGenre={activeGenre}
          reduced={reduced}
          dragRot={dragRot}
          onHover={onHover}
          onSelect={onSelect}
        />
      </Canvas>
      {selectedId && (
        <p className="qw-v3__drag-hint" aria-hidden="true">
          Drag to turn the volume in 3D · Click shelf to return
        </p>
      )}
    </div>
  );
}
