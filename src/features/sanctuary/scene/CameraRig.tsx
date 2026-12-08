import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { RoomManifest } from '../rooms';
import type { NookView } from '../../../state/nook';

interface Props {
  room: RoomManifest;
  view: NookView;
  reducedMotion: boolean;
  /** Narrow screens get tighter look-around. */
  compact: boolean;
}

const DEG = Math.PI / 180;

/** The seated look direction, shared with scene parts that react to it (the armchair hides when you face backwards). */
export const seatLook = { yaw: 0 };
const SETTLE = 1e-4;

/**
 * Seated first-person rig. No walking: the reader sits in the armchair.
 * - Seated: drag / arrow keys look around within the manifest's limits, with damping.
 * - Focus: eases to the hotspot's pose. Any new view interrupts the current move from wherever the camera is.
 * - Reduced motion: cuts instantly.
 */
export function CameraRig({ room, view, reducedMotion, compact }: Props) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);

  const look = useRef({ yaw: 0, pitch: 0 });
  /** The look direction actually shown, eased towards `look` along the shorter way round. */
  const shown = useRef({ yaw: 0, pitch: 0 });
  const curTarget = useRef(new THREE.Vector3(...room.seated.target));
  const goalPos = useMemo(() => new THREE.Vector3(), []);
  const goalTarget = useMemo(() => new THREE.Vector3(), []);
  const first = useRef(true);

  const yawLimit = (compact ? room.lookLimits.mobileYaw : room.lookLimits.yaw) * DEG;
  const [pMin, pMax] = room.lookLimits.pitch.map((d) => d * DEG) as [number, number];

  // Pointer drag + keyboard look-around (seated only).
  useEffect(() => {
    const el = gl.domElement;
    let dragging = false; let lx = 0; let ly = 0;
    const clampLook = () => {
      // A limit of 180° means the chair swivels all the way round: wrap instead of clamping.
      look.current.yaw = yawLimit >= Math.PI - 1e-6
        ? THREE.MathUtils.euclideanModulo(look.current.yaw + Math.PI, Math.PI * 2) - Math.PI
        : THREE.MathUtils.clamp(look.current.yaw, -yawLimit, yawLimit);
      look.current.pitch = THREE.MathUtils.clamp(look.current.pitch, pMin, pMax);
      invalidate();
    };
    const down = (e: PointerEvent) => { dragging = true; lx = e.clientX; ly = e.clientY; };
    const move = (e: PointerEvent) => {
      if (!dragging || view.kind !== 'seated') return;
      look.current.yaw += (e.clientX - lx) * 0.0035;
      look.current.pitch -= (e.clientY - ly) * 0.0025;
      lx = e.clientX; ly = e.clientY; clampLook();
    };
    const up = () => { dragging = false; };
    const key = (e: KeyboardEvent) => {
      if (view.kind !== 'seated' || (e.target as HTMLElement)?.closest('input,textarea,select,[role=dialog],dialog')) return;
      const step = 6 * DEG;
      if (e.key === 'ArrowLeft') look.current.yaw += step;
      else if (e.key === 'ArrowRight') look.current.yaw -= step;
      else if (e.key === 'ArrowUp') look.current.pitch += step * 0.6;
      else if (e.key === 'ArrowDown') look.current.pitch -= step * 0.6;
      else return;
      e.preventDefault(); clampLook();
    };
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('keydown', key);
    return () => {
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('keydown', key);
    };
  }, [gl, view.kind, yawLimit, pMin, pMax, invalidate]);

  useEffect(() => { if (view.kind === 'focus') { look.current = { yaw: 0, pitch: 0 }; shown.current = { yaw: 0, pitch: 0 }; } invalidate(); }, [view, invalidate]);

  useFrame((_, delta) => {
    const pose = view.kind === 'focus' ? room.hotspots.find((h) => h.id === (view.hotspot === 'journal' ? 'desk' : view.hotspot))?.pose ?? room.seated : room.seated;
    goalPos.set(...pose.position);
    goalTarget.set(...pose.target);
    if (view.kind === 'seated') {
      // Rotate the seated look direction by yaw/pitch around the eye.
      const dir = goalTarget.clone().sub(goalPos);
      const ka = reducedMotion ? 1 : 1 - Math.exp(-delta * 9);
      const dy = THREE.MathUtils.euclideanModulo(look.current.yaw - shown.current.yaw + Math.PI, Math.PI * 2) - Math.PI;
      shown.current.yaw += dy * ka;
      shown.current.pitch += (look.current.pitch - shown.current.pitch) * ka;
      if (Math.abs(dy) > 1e-4 || Math.abs(look.current.pitch - shown.current.pitch) > 1e-4) invalidate();
      dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), shown.current.yaw);
      const right = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
      dir.applyAxisAngle(right, shown.current.pitch);
      goalTarget.copy(goalPos).add(dir);
    }
    seatLook.yaw = view.kind === 'seated' ? shown.current.yaw : 0;
    const snap = reducedMotion || first.current;
    first.current = false;
    // Critically damped approach (~0.35 s); frame-rate independent.
    const k = snap ? 1 : 1 - Math.exp(-delta * 7);
    camera.position.lerp(goalPos, k);
    curTarget.current.lerp(goalTarget, k);
    camera.fov += (pose.fov - camera.fov) * k;
    camera.updateProjectionMatrix();
    camera.lookAt(curTarget.current);
    if (camera.position.distanceToSquared(goalPos) > SETTLE || curTarget.current.distanceToSquared(goalTarget) > SETTLE) invalidate();
  });

  return null;
}
