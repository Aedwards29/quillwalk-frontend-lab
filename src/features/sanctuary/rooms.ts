/**
 * Data-driven room manifests. A new room should be added through assets + config, not code.
 * Milestone 1 uses only ids, labels, descriptions and availability; camera poses and assets arrive in Milestone 2.
 */
export type HotspotId = 'bookshelf' | 'desk' | 'mantel' | 'window' | 'gramophone' | 'settings';

export interface Hotspot {
  id: HotspotId;
  label: string;
  description: string;
  /** Milestone in which the interaction becomes available. */
  availableFrom: 1 | 2 | 3 | 4;
}

export interface RoomManifest {
  id: string;
  displayName: string;
  summary: string;
  hotspots: Hotspot[];
  /** Future: camera poses, look limits, assets, lighting, weather, audio, trophy anchors. */
}

export const TIMELESS_NOOK: RoomManifest = {
  id: 'timeless-nook',
  displayName: 'The Timeless Reading Nook',
  summary: 'A warm, lamplit study seen from a worn leather armchair: tall shelves, a fire beneath the mantel, and a window onto changing weather.',
  hotspots: [
    { id: 'bookshelf', label: 'Bookshelf', description: 'Tall oak shelves holding the literary worlds you can enter.', availableFrom: 3 },
    { id: 'desk', label: 'Desk', description: 'Your current book rests here, ready to resume.', availableFrom: 4 },
    { id: 'mantel', label: 'Mantelpiece', description: 'Heirlooms of the nook. Your own keepsakes will gather here one day.', availableFrom: 1 },
    { id: 'window', label: 'Window', description: 'Look out at the hour and the weather.', availableFrom: 2 },
    { id: 'gramophone', label: 'Gramophone', description: 'Music and the sounds of the room. Off until you choose.', availableFrom: 2 },
    { id: 'settings', label: 'Comfort settings', description: 'Motion, sound and reading comfort.', availableFrom: 1 },
  ],
};
