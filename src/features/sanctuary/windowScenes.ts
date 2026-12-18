import type { SceneId, TimeOfDay } from '../../state/environment';
import { msg } from '../../i18n';

/**
 * The views outside the nook's window. Each is a painting (made with Meshy, see ASSET_PROVENANCE.md)
 * that the room animates: water ripples, fires flicker, a dragon circles, ships sail off, a shuttle
 * lifts away. Earth scenes are painted at four hours and take the weather; space scenes have neither.
 *
 * Positions are in the painting's own pixels (1024 x 1536, origin top left).
 */
export type SceneKind = 'earth' | 'space';
export type MusicStyle = 'hearth' | 'nocturne' | 'minstrel' | 'highlands' | 'sea' | 'wardrums' | 'starlight' | 'battlestations';
export type Ambience = 'country' | 'battle' | 'dragon' | 'harbour' | 'waterfall' | 'alpine' | 'moonbase' | 'starship' | 'spacebattle';

export interface WindowScene {
  id: SceneId;
  label: string;
  /** One line for the picker. */
  blurb: string;
  kind: SceneKind;
  /** Where the land meets the sky, as a fraction of the height: weather clouds stay above it. */
  horizon: number;
  ambience: Ambience;
  music: MusicStyle;
  /** Small birds crossing the sky in daylight. */
  birds?: boolean;
}

export const SCENES: readonly WindowScene[] = [
  { id: 'countryside', label: msg('Countryside'), blurb: msg('Hills, a river and a castle on the rise'), kind: 'earth', horizon: 0.47, ambience: 'country', music: 'hearth', birds: true },
  { id: 'siege', label: msg('The siege'), blurb: msg('Trebuchets loose fire at a burning castle'), kind: 'earth', horizon: 0.5, ambience: 'battle', music: 'wardrums' },
  { id: 'dragon', label: msg('Dragon raid'), blurb: msg('A dragon circles a lakeside town'), kind: 'earth', horizon: 0.5, ambience: 'dragon', music: 'wardrums' },
  { id: 'harbour', label: msg('The harbour'), blurb: msg('Tall ships sail out to sea'), kind: 'earth', horizon: 0.5, ambience: 'harbour', music: 'sea', birds: true },
  { id: 'valley', label: msg('Waterfall valley'), blurb: msg('Rolling hills, a river and a falling stream'), kind: 'earth', horizon: 0.42, ambience: 'waterfall', music: 'highlands', birds: true },
  { id: 'snowpeak', label: msg('Snowy peak'), blurb: msg('A mountain in deep snow above a frozen lake'), kind: 'earth', horizon: 0.36, ambience: 'alpine', music: 'nocturne' },
  { id: 'moonbase', label: msg('Moon base'), blurb: msg('Earthrise over the domes; a lander lifts off'), kind: 'space', horizon: 0.55, ambience: 'moonbase', music: 'starlight' },
  { id: 'departure', label: msg('Leaving orbit'), blurb: msg('A planet falls away behind the station'), kind: 'space', horizon: 1, ambience: 'starship', music: 'starlight' },
  { id: 'spacebattle', label: msg('Space battle'), blurb: msg('Fleets trade fire above a blue world'), kind: 'space', horizon: 1, ambience: 'spacebattle', music: 'battlestations' },
];

export const sceneById = (id: SceneId) => SCENES.find((s) => s.id === id) ?? SCENES[0]!;

/** The painting for a scene at an hour (space scenes have one painting). */
export const sceneImage = (id: SceneId, time: TimeOfDay) =>
  sceneById(id).kind === 'space' ? `/art/window/${id}.webp` : `/art/window/${id}-${time}.webp`;
export const sceneThumb = (id: SceneId) => `/art/window/${id}-thumb.webp`;

export const MUSIC: Record<MusicStyle, string> = {
  hearth: msg('By the hearth'),
  nocturne: msg('Nocturne'),
  minstrel: msg('Minstrel'),
  highlands: msg('Highlands'),
  sea: msg('Sea air'),
  wardrums: msg('War drums'),
  starlight: msg('Starlight'),
  battlestations: msg('Battle stations'),
};
