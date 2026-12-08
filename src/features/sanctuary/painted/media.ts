import type { TimeOfDay, Weather } from '../../../state/environment';

/**
 * Video clips for the illustrated nook. Each is a short loop played muted behind the painted
 * window frame or inside the fireplace. Every clip must be listed with its source and licence in
 * ASSET_PROVENANCE.md. Until a clip is added the room draws the view and the fire itself.
 *
 * Window clips are looked up by time and weather, then by weather alone, then by time alone.
 */
export const WINDOW_CLIPS: Partial<Record<`${TimeOfDay}-${Weather}` | Weather | TimeOfDay, string>> = {};

/** A fire on a black background, so it can be added over the painted hearth and recoloured. */
export const FIRE_CLIP: string | null = null;

export function windowClip(time: TimeOfDay, weather: Weather): string | null {
  return WINDOW_CLIPS[`${time}-${weather}`] ?? WINDOW_CLIPS[weather] ?? WINDOW_CLIPS[time] ?? null;
}

export type FireColour = 'natural' | 'blue' | 'green' | 'violet';
/** Hue turn in radians applied to the flames and their light. */
export const FIRE_HUE: Record<FireColour, number> = { natural: 0, blue: 3.4, green: 1.9, violet: -2.3 };
