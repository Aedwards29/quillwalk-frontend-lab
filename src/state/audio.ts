import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Channel } from '../features/audio/audioController';

export type SoundPreset = 'study' | 'rain' | 'fire';
export const PRESETS: Record<SoundPreset, { label: string; volumes: Partial<Record<Channel, number>> }> = {
  study: { label: 'Quiet study', volumes: { music: 0.3, ambience: 0.5, weather: 0.2, fire: 0.3 } },
  rain: { label: 'Rain on the glass', volumes: { music: 0.25, ambience: 0.4, weather: 0.8, fire: 0.35 } },
  fire: { label: 'By the fire', volumes: { music: 0.3, ambience: 0.4, weather: 0.2, fire: 0.85 } },
};

interface AudioState {
  volumes: Record<Channel, number>;
  /** Master volume, 0 to 1. */
  master: number;
  muted: boolean;
  setVolume(ch: Channel, v: number): void;
  setMaster(v: number): void;
  setMuted(m: boolean): void;
  applyPreset(p: SoundPreset): void;
}

export const useAudioMix = create<AudioState>()(
  persist(
    (set) => ({
      volumes: { music: 0.5, ambience: 0.6, weather: 0.5, fire: 0.6, pages: 0.6, interface: 0.3, narration: 0.9 },
      master: 0.8,
      muted: false,
      setVolume: (ch, v) => set((s) => ({ volumes: { ...s.volumes, [ch]: v } })),
      setMaster: (master) => set({ master }),
      setMuted: (muted) => set({ muted }),
      applyPreset: (p) => set((s) => ({ volumes: { ...s.volumes, ...PRESETS[p].volumes } })),
    }),
    { name: 'qwlab.audio', version: 1 },
  ),
);

/** The preset the current mix matches exactly, if any. */
export function matchingPreset(volumes: Record<Channel, number>): SoundPreset | null {
  for (const [id, p] of Object.entries(PRESETS) as [SoundPreset, (typeof PRESETS)[SoundPreset]][]) {
    if (Object.entries(p.volumes).every(([ch, v]) => Math.abs(volumes[ch as Channel] - v) < 0.001)) return id;
  }
  return null;
}
