import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Channel } from '../features/audio/audioController';
import type { MusicStyle } from '../features/sanctuary/windowScenes';
import { msg } from '../i18n';

/** What the gramophone plays: music to suit the view outside, a style chosen, or none. */
export type MusicChoice = 'match' | 'off' | MusicStyle;

export type SoundPreset = 'study' | 'rain' | 'fire';
export const PRESETS: Record<SoundPreset, { label: string; volumes: Partial<Record<Channel, number>> }> = {
  study: { label: msg('Quiet study'), volumes: { music: 0.3, ambience: 0.5, outside: 0.3, weather: 0.2, fire: 0.3 } },
  rain: { label: msg('Rain on the glass'), volumes: { music: 0.25, ambience: 0.4, outside: 0.3, weather: 0.8, fire: 0.35 } },
  fire: { label: msg('By the fire'), volumes: { music: 0.3, ambience: 0.4, outside: 0.25, weather: 0.2, fire: 0.85 } },
};

interface AudioState {
  volumes: Record<Channel, number>;
  /** Master volume, 0 to 1. */
  master: number;
  muted: boolean;
  music: MusicChoice;
  setMusic(m: MusicChoice): void;
  setVolume(ch: Channel, v: number): void;
  setMaster(v: number): void;
  setMuted(m: boolean): void;
  applyPreset(p: SoundPreset): void;
}

export const useAudioMix = create<AudioState>()(
  persist(
    (set) => ({
      volumes: { music: 0.5, ambience: 0.6, outside: 0.6, weather: 0.5, fire: 0.6, pages: 0.6, interface: 0.3, narration: 0.9 },
      master: 0.8,
      muted: false,
      music: 'match',
      setMusic: (music) => set({ music }),
      setVolume: (ch, v) => set((s) => ({ volumes: { ...s.volumes, [ch]: v } })),
      setMaster: (master) => set({ master }),
      setMuted: (muted) => set({ muted }),
      applyPreset: (p) => set((s) => ({ volumes: { ...s.volumes, ...PRESETS[p].volumes } })),
    }),
    {
      name: 'qwlab.audio', version: 2,
      // Version 2 adds the sounds outside the window and the music choice.
      migrate: (old) => {
        const o = (old ?? {}) as Partial<AudioState>;
        return { ...o, volumes: { ...(o.volumes as Record<Channel, number>), outside: o.volumes?.outside ?? 0.6 }, music: o.music ?? 'match' } as AudioState;
      },
    },
  ),
);

/** The preset the current mix matches exactly, if any. */
export function matchingPreset(volumes: Record<Channel, number>): SoundPreset | null {
  for (const [id, p] of Object.entries(PRESETS) as [SoundPreset, (typeof PRESETS)[SoundPreset]][]) {
    if (Object.entries(p.volumes).every(([ch, v]) => Math.abs(volumes[ch as Channel] - v) < 0.001)) return id;
  }
  return null;
}
