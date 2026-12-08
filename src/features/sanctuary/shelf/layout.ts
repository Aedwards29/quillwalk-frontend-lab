import * as THREE from 'three';
import type { CameraPose } from '../rooms';
import type { ScreenRect } from '../../../state/shelf';

/** Geometry of the genre-book shelf (left bookcase, eye-level shelf). World units are metres. */
export const SHELF = {
  x: -2.72,        // centre of a book's depth
  y: 1.14,         // top of the shelf board
  z0: -1.42,       // first slot's near edge
  reserve: [-1.46, -0.92] as [number, number], // z-range the decorative books leave free
};
export const BOOK = { depth: 0.2, height: 0.3, thick: 0.05, gap: 0.008 };

/** Rest transform of a genre book's slot. Local +x is the spine (faces the room), +z the front cover. */
export function slotPosition(slot: number): THREE.Vector3 {
  return new THREE.Vector3(SHELF.x, SHELF.y + BOOK.height / 2, SHELF.z0 + BOOK.thick / 2 + slot * (BOOK.thick + BOOK.gap));
}

/** A camera at a hotspot pose: endpoints are computed from the pose, not the live camera, so the timeline is deterministic. */
export function poseCamera(pose: CameraPose, aspect: number): THREE.PerspectiveCamera {
  const cam = new THREE.PerspectiveCamera(pose.fov, aspect, 0.05, 30);
  cam.position.set(...pose.position);
  cam.lookAt(new THREE.Vector3(...pose.target));
  cam.updateMatrixWorld(true);
  cam.updateProjectionMatrix();
  return cam;
}

/** Where a pulled book is held for inspection: in front of the pose camera, clear of the side card. */
export function inspectTransform(pose: CameraPose, aspect: number): { position: THREE.Vector3; quaternion: THREE.Quaternion } {
  const cam = poseCamera(pose, aspect);
  const forward = new THREE.Vector3(); cam.getWorldDirection(forward);
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
  const right = new THREE.Vector3().crossVectors(forward, up).normalize();
  const narrow = aspect < 1;
  const position = cam.position.clone()
    // Phones: the card is a bottom sheet, so the book sits higher and a little further away.
    .addScaledVector(forward, narrow ? 1.2 : 0.62)
    .addScaledVector(right, narrow ? 0 : -0.13)
    .addScaledVector(up, narrow ? 0.22 : 0);
  const o = new THREE.Object3D(); o.position.copy(position); o.lookAt(cam.position);
  return { position, quaternion: o.quaternion.clone() };
}

/** Screen rectangle (CSS pixels) of a world-space box seen by a camera. */
export function projectBox(box: THREE.Box3, cam: THREE.Camera, viewport: { width: number; height: number }): ScreenRect {
  const pts = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => new THREE.Vector3(
    i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z,
  ).project(cam));
  const xs = pts.map((p) => (p.x + 1) / 2 * viewport.width);
  const ys = pts.map((p) => (1 - p.y) / 2 * viewport.height);
  const left = Math.min(...xs); const top = Math.min(...ys);
  return { left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top };
}

/** The slot's rectangle on screen from the bookshelf pose (target of the reverse morph). */
export function slotRect(slot: number, pose: CameraPose, viewport: { width: number; height: number }): ScreenRect {
  const c = slotPosition(slot);
  const half = new THREE.Vector3(BOOK.depth / 2, BOOK.height / 2, BOOK.thick / 2);
  return projectBox(new THREE.Box3(c.clone().sub(half), c.clone().add(half)), poseCamera(pose, viewport.width / viewport.height), viewport);
}

/** The reader's rectangle: where the morph lands before the book view takes over. */
export function readerRect(viewport: { width: number; height: number }): ScreenRect {
  const width = Math.min(viewport.width * 0.92, 1100);
  const height = viewport.height * 0.82;
  return { left: (viewport.width - width) / 2, top: viewport.height * 0.1, width, height };
}

export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
