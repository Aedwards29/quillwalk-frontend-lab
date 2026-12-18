import { msg } from '../../i18n';
/**
 * Data-driven room manifests. A new room is added through assets + config, not new scene code.
 */
/** 'journal' and 'settings' are panels without a place of their own in the room menu. */
export type HotspotId = 'bookshelf' | 'desk' | 'mantel' | 'window' | 'gramophone' | 'journal' | 'settings';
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
  displayName: msg('The Timeless Reading Nook'),
  summary: msg('A warm, lamplit study seen from a worn leather armchair: tall shelves, a fire beneath the mantel, and a window onto changing weather.'),
  seated: { position: [0, 1.18, 1.6], target: [0.1, 1.15, -2], fov: 58 },
  lookLimits: { yaw: 180, pitch: [-14, 16], mobileYaw: 180 },   // the armchair swivels a full turn
  hotspots: [
    { id: 'bookshelf', label: msg('Bookshelf'), description: msg('Tall oak shelves holding the literary worlds you can enter.'), availableFrom: 3,
      pose: { position: [-0.8, 1.4, 0.6], target: [-2.7, 1.35, -1.1], fov: 50 }, anchor: [-2.7, 1.45, -1.1] },
    { id: 'desk', label: msg('Desk'), description: msg('Your current book rests here, ready to resume.'), availableFrom: 4,
      pose: { position: [0, 1.45, 1.15], target: [0, 0.8, 0.0], fov: 50 }, anchor: [0, 0.92, 0.05] },
    { id: 'mantel', label: msg('Mantelpiece'), description: msg('Heirlooms of the nook. Your own keepsakes will gather here one day.'), availableFrom: 1,
      pose: { position: [1.1, 1.55, -0.3], target: [2.9, 1.6, -1.0], fov: 55 }, anchor: [2.7, 1.4, -1.0] },
    { id: 'window', label: msg('Window'), description: msg('Look out at the hour and the weather.'), availableFrom: 2,
      pose: { position: [0.45, 1.5, 0.5], target: [0.7, 1.75, -3], fov: 55 }, anchor: [0.7, 1.75, -2.95] },
    { id: 'gramophone', label: msg('Gramophone'), description: msg('Music and the sounds of the room. Off until you choose.'), availableFrom: 2,
      pose: { position: [-0.45, 1.3, -1.0], target: [-0.8, 1.0, -2.75], fov: 50 }, anchor: [-0.8, 1.15, -2.7] },
    { id: 'settings', label: msg('Comfort settings'), description: msg('Motion, sound and reading comfort.'), availableFrom: 1 },
  ],
  trophyAnchors: [[2.72, 1.28, -1.7], [2.72, 1.28, -1.4], [2.72, 1.28, -0.6], [2.72, 1.28, -0.3]],
};

/**
 * The rooms a reader can choose. Launch decision (owner, 2026-12-12): the Timeless Reading Nook ships alone and
 * is mastered first; the other scenes are listed as "Coming soon" and cannot be chosen.
 */
export interface RoomChoice { id: string; displayName: string; blurb: string; available: boolean; /** The little door's picture, shown while travelling through the shelves. */ door: string }
export const ROOM_CHOICES: RoomChoice[] = [
  { id: TIMELESS_NOOK.id, displayName: TIMELESS_NOOK.displayName, blurb: msg('Lamplit shelves, a fire and a window onto changing weather.'), available: true, door: '/art/portal/door-nook.webp' },
  { id: 'celestial-observatory', displayName: msg('The Celestial Observatory'), blurb: msg('A library under a dome of stars.'), available: false, door: '/art/portal/win-space.webp' },
  { id: 'wisteria-hollow', displayName: msg('Wisteria Hollow'), blurb: msg('A treehouse reading room in a flowering forest.'), available: false, door: '/art/portal/win-garden.webp' },
];
