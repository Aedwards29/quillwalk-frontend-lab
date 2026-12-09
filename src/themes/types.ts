/**
 * Theme packs. The whole site is a themed "set": a pack bundles a room (its art, depth layers and
 * 3D objects), the frames every menu wears (each styled as the object it belongs to), colour and
 * type tokens, and sounds. Different packs, one per genre, can be offered later; the Timeless
 * Reading Nook is the first. A pack is data plus CSS scoped under [data-theme="<id>"], never new
 * app code, so adding a pack does not touch the features.
 */
import type { HotspotId, RoomManifest } from '../features/sanctuary/rooms';

/** The shape a menu's frame takes. Each pack styles these under its own data-theme. */
export type FrameKind = 'bookcase' | 'desk' | 'mantel' | 'window' | 'gramophone' | 'journal' | 'plain';

export interface ThemePack {
  id: string;
  name: string;
  /** Genres this set suits, for offering it to readers who prefer them. */
  genres: string[];
  room: RoomManifest;
  /** Which frame each place's menu wears. */
  frames: Record<HotspotId, FrameKind>;
  /** Plates, layers and models for the layered room. */
  assets: { plates: Record<'shell' | 'front' | 'ladder', string>; models?: Record<string, string> };
  /** Optional ambience; audio stays off until the reader chooses. */
  sounds?: Partial<Record<'fire' | 'rain' | 'page' | 'pull', string>>;
  /** Loads the pack's CSS (frames and tokens), scoped to [data-theme="<id>"]. */
  styles: () => Promise<unknown>;
}
