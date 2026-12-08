import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type MotionPreference = 'system' | 'reduced' | 'full';

interface PreferencesState {
  motion: MotionPreference;
  /** Audio is off until the reader turns it on. Nothing plays on arrival. */
  soundEnabled: boolean;
  /** Set after the first completed or skipped entrance, so returning readers go straight in. */
  hasEntered: boolean;
  setMotion(m: MotionPreference): void;
  setSoundEnabled(on: boolean): void;
  markEntered(): void;
  reset(): void;
}

const defaults = { motion: 'system' as MotionPreference, soundEnabled: false, hasEntered: false };

export const usePreferences = create<PreferencesState>()(
  persist(
    (set) => ({
      ...defaults,
      setMotion: (motion) => set({ motion }),
      setSoundEnabled: (soundEnabled) => set({ soundEnabled }),
      markEntered: () => set({ hasEntered: true }),
      reset: () => set(defaults),
    }),
    // Sound is never switched back on by itself on a later visit (REA_ATMOSPHERE_AUDIO §3.2): it needs a gesture.
    { name: 'qwlab.preferences', version: 1, partialize: ({ motion, hasEntered }) => ({ motion, hasEntered }) },
  ),
);

export function prefersReducedMotion(pref: MotionPreference): boolean {
  if (pref === 'reduced') return true;
  if (pref === 'full') return false;
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
}
