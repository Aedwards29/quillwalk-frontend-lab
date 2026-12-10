import { isSoftwareRenderer } from './webgl';

/**
 * Room detail levels (REA_CINEMATIC_STORYTELLING §4, REA_ATMOSPHERE_AUDIO §2.2).
 * A: full; B: balanced (phones, mid-range); C: low (CPU rendering, save-data, little memory).
 */
export type Tier = 'A' | 'B' | 'C';
export type Detail = 'auto' | 'high' | 'balanced' | 'low';

export interface TierSettings {
  /** Device-pixel-ratio cap. */
  dpr: number;
  antialias: boolean;
  /** Share of the full rain and snow particle count. */
  weather: number;
  /** Drifting clouds in the window (still on low). */
  clouds: boolean;
  /** Moving fire flames (low keeps a steady glow). */
  flames: boolean;
  /** Fetch the generated prop models (low keeps the procedural stand-ins and downloads nothing). */
  models: boolean;
  /** Soft shadows from the window light (and the fire on high). */
  shadows: boolean;
  /** Post-processing: ambient occlusion and bloom (high), bloom only (balanced), none (low). */
  post: 'full' | 'bloom' | 'none';
}

export const TIERS: Record<Tier, TierSettings> = {
  A: { dpr: 1.75, antialias: true, weather: 1, clouds: true, flames: true, models: true, shadows: true, post: 'full' },
  B: { dpr: 1.25, antialias: true, weather: 0.6, clouds: true, flames: true, models: true, shadows: true, post: 'bloom' },
  C: { dpr: 1, antialias: false, weather: 0.35, clouds: false, flames: false, models: false, shadows: false, post: 'none' },
};

export const DETAIL_TIER: Record<Exclude<Detail, 'auto'>, Tier> = { high: 'A', balanced: 'B', low: 'C' };

interface NavigatorHints { deviceMemory?: number; connection?: { saveData?: boolean } }

/** First guess from what the device tells us; the frame-time sampler can step it down later. */
export function probeTier(): Tier {
  const nav = (typeof navigator === 'undefined' ? {} : navigator) as Navigator & NavigatorHints;
  if (isSoftwareRenderer() || nav.connection?.saveData) return 'C';
  const mem = nav.deviceMemory;
  if (mem !== undefined && mem <= 2) return 'C';
  const narrow = typeof window !== 'undefined' && window.matchMedia('(max-width: 640px)').matches;
  const cores = nav.hardwareConcurrency ?? 8;
  if (narrow || (mem !== undefined && mem <= 4) || cores <= 4) return 'B';
  return 'A';
}

export const lowerTier = (t: Tier): Tier => (t === 'A' ? 'B' : 'C');

/** p95 of frame times in ms. Drop a level when it is above 22 ms over a 2 s window. */
export function p95(samples: number[]): number {
  if (!samples.length) return 0;
  const s = [...samples].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(s.length * 0.95))]!;
}
export const DROP_P95_MS = 22;
export const WINDOW_S = 2;
