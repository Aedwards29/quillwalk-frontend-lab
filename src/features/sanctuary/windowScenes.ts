import type { SceneId, TimeOfDay } from '../../state/environment';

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
  { id: 'countryside', label: 'Countryside', blurb: 'Hills, a river and a castle on the rise', kind: 'earth', horizon: 0.47, ambience: 'country', music: 'hearth', birds: true },
  { id: 'siege', label: 'The siege', blurb: 'Trebuchets loose fire at a burning castle', kind: 'earth', horizon: 0.5, ambience: 'battle', music: 'wardrums' },
  { id: 'dragon', label: 'Dragon raid', blurb: 'A dragon circles a lakeside town', kind: 'earth', horizon: 0.5, ambience: 'dragon', music: 'wardrums' },
  { id: 'harbour', label: 'The harbour', blurb: 'Tall ships sail out to sea', kind: 'earth', horizon: 0.5, ambience: 'harbour', music: 'sea', birds: true },
  { id: 'valley', label: 'Waterfall valley', blurb: 'Rolling hills, a river and a falling stream', kind: 'earth', horizon: 0.42, ambience: 'waterfall', music: 'highlands', birds: true },
  { id: 'snowpeak', label: 'Snowy peak', blurb: 'A mountain in deep snow above a frozen lake', kind: 'earth', horizon: 0.36, ambience: 'alpine', music: 'nocturne' },
  { id: 'moonbase', label: 'Moon base', blurb: 'Earthrise over the domes; a lander lifts off', kind: 'space', horizon: 0.55, ambience: 'moonbase', music: 'starlight' },
  { id: 'departure', label: 'Leaving orbit', blurb: 'A planet falls away behind the station', kind: 'space', horizon: 1, ambience: 'starship', music: 'starlight' },
  { id: 'spacebattle', label: 'Space battle', blurb: 'Fleets trade fire above a blue world', kind: 'space', horizon: 1, ambience: 'spacebattle', music: 'battlestations' },
];

export const sceneById = (id: SceneId) => SCENES.find((s) => s.id === id) ?? SCENES[0]!;

/** The painting for a scene at an hour (space scenes have one painting). */
export const sceneImage = (id: SceneId, time: TimeOfDay) =>
  sceneById(id).kind === 'space' ? `/art/window/${id}.webp` : `/art/window/${id}-${time}.webp`;
export const sceneThumb = (id: SceneId) => `/art/window/${id}-thumb.webp`;

export const MUSIC: Record<MusicStyle, string> = {
  hearth: 'By the hearth',
  nocturne: 'Nocturne',
  minstrel: 'Minstrel',
  highlands: 'Highlands',
  sea: 'Sea air',
  wardrums: 'War drums',
  starlight: 'Starlight',
  battlestations: 'Battle stations',
};
