/**
 * Data-driven room manifests. A new room is added through assets + config, not new scene code.
 */
export type HotspotId = 'bookshelf' | 'desk' | 'mantel' | 'window' | 'gramophone' | 'settings';
export type Vec3 = [number, number, number];

export interface CameraPose {
  position: Vec3;
  target: Vec3;
  fov: number;
}

export interface Hotspot {
  id: HotspotId;
  label: string;
  description: string;
  /** Milestone in which the interaction's full panel becomes available. */
  availableFrom: 1 | 2 | 3 | 4;
  /** Camera framing when this hotspot is focused. Absent = panel only (no camera move). */
  pose?: CameraPose;
  /** Point the on-canvas hover highlight is anchored to. */
  anchor?: Vec3;
}

export interface RoomManifest {
  id: string;
  displayName: string;
  summary: string;
  seated: CameraPose;
  /** Seated look-around limits in degrees around the seated view direction. */
  lookLimits: { yaw: number; pitch: [number, number]; mobileYaw: number };
  hotspots: Hotspot[];
  /** Anchors reserved for future earned keepsakes. Empty in the prototype. */
  trophyAnchors: Vec3[];
}

export const TIMELESS_NOOK: RoomManifest = {
  id: 'timeless-nook',
  displayName: 'The Timeless Reading Nook',
  summary: 'A warm, lamplit study seen from a worn leather armchair: tall shelves, a fire beneath the mantel, and a window onto changing weather.',
  seated: { position: [0, 1.15, 1.6], target: [0, 1.1, -2], fov: 55 },
  lookLimits: { yaw: 35, pitch: [-12, 14], mobileYaw: 25 },
  hotspots: [
    { id: 'bookshelf', label: 'Bookshelf', description: 'Tall oak shelves holding the literary worlds you can enter.', availableFrom: 3,
      pose: { position: [-0.9, 1.35, 0.2], target: [-2.6, 1.3, -0.9], fov: 50 }, anchor: [-2.75, 1.4, -0.9] },
    { id: 'desk', label: 'Desk', description: 'Your current book rests here, ready to resume.', availableFrom: 4,
      pose: { position: [0.3, 1.3, 1.0], target: [0.35, 0.55, -0.1], fov: 50 }, anchor: [0.35, 0.6, -0.1] },
    { id: 'mantel', label: 'Mantelpiece', description: 'Heirlooms of the nook. Your own keepsakes will gather here one day.', availableFrom: 1,
      pose: { position: [0, 1.45, -0.6], target: [0, 1.35, -2.8], fov: 50 }, anchor: [0, 1.32, -2.75] },
    { id: 'window', label: 'Window', description: 'Look out at the hour and the weather.', availableFrom: 2,
      pose: { position: [0.9, 1.45, 0.3], target: [2.9, 1.55, -0.6], fov: 50 }, anchor: [2.95, 1.6, -0.6] },
    { id: 'gramophone', label: 'Gramophone', description: 'Music and the sounds of the room. Off until you choose.', availableFrom: 2,
      pose: { position: [1.0, 1.1, 0.9], target: [2.1, 0.85, 0.6], fov: 50 }, anchor: [2.15, 0.95, 0.6] },
    { id: 'settings', label: 'Comfort settings', description: 'Motion, sound and reading comfort.', availableFrom: 1 },
  ],
  trophyAnchors: [[-0.7, 1.33, -2.7], [-0.35, 1.33, -2.7], [0.35, 1.33, -2.7], [0.7, 1.33, -2.7]],
};
