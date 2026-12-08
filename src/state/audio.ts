import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Channel } from '../features/audio/audioController';

interface AudioState {
  volumes: Record<Channel, number>;
  setVolume(ch: Channel, v: number): void;
}

export const useAudioMix = create<AudioState>()(
  persist(
    (set) => ({
      volumes: { music: 0.5, ambience: 0.6, weather: 0.5, fire: 0.6, pages: 0.6, interface: 0.3, narration: 0.9 },
      setVolume: (ch, v) => set((s) => ({ volumes: { ...s.volumes, [ch]: v } })),
    }),
    { name: 'qwlab.audio', version: 1 },
  ),
);
