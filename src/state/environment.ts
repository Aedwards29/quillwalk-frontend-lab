import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type TimeOfDay = 'morning' | 'afternoon' | 'sunset' | 'night';
export type Weather = 'clear' | 'cloudy' | 'rain' | 'snow' | 'storm';

interface EnvironmentState {
  mode: 'auto' | 'manual';
  time: TimeOfDay;
  weather: Weather;
  /** Lightning flashes are off by default (photosensitivity). */
  lightning: boolean;
  /** Animated weather and fire flicker. */
  animateAtmosphere: boolean;
  /** Lamplight dimmer, 0 (off) to 1 (full). */
  lampLevel: number;
  curtains: 'open' | 'closed';
  /** Colour of the flames in the nook's fireplace. */
  fireColour: 'natural' | 'blue' | 'green' | 'violet';
  setFireColour(c: 'natural' | 'blue' | 'green' | 'violet'): void;
  setLampLevel(v: number): void;
  toggleLamps(): void;
  setCurtains(c: 'open' | 'closed'): void;
  setMode(m: 'auto' | 'manual'): void;
  setTime(t: TimeOfDay): void;
  setWeather(w: Weather): void;
  setLightning(on: boolean): void;
  setAnimateAtmosphere(on: boolean): void;
}

export const useEnvironment = create<EnvironmentState>()(
  persist(
    (set) => ({
      mode: 'auto', time: timeFromClock(new Date()), weather: 'rain', lightning: false, animateAtmosphere: true,
      setMode: (mode) => set(mode === 'auto' ? { mode, time: timeFromClock(new Date()) } : { mode }),
      setTime: (time) => set({ time, mode: 'manual' }),
      setWeather: (weather) => set({ weather }),
      setLightning: (lightning) => set({ lightning }),
      setAnimateAtmosphere: (animateAtmosphere) => set({ animateAtmosphere }),
      lampLevel: 0.85, curtains: 'open', fireColour: 'natural',
      setFireColour: (fireColour) => set({ fireColour }),
      setLampLevel: (v) => set({ lampLevel: Math.max(0, Math.min(1, v)) }),
      toggleLamps: () => set((s) => ({ lampLevel: s.lampLevel > 0.05 ? 0 : 0.85 })),
      setCurtains: (curtains) => set({ curtains }),
    }),
    {
      name: 'qwlab.environment', version: 4,
      // v4: there is one room now (the layered nook); the earlier 3D room, the painting and their detail levels are gone.
      migrate: (state) => {
        const s = { ...(state as Record<string, unknown>) };
        delete s.room; delete s.detail;
        return s as unknown as EnvironmentState;
      },
    },
  ),
);


/** Device local time only. No location is requested. Weather in auto mode is simulated. */
export function timeFromClock(d: Date): TimeOfDay {
  const h = d.getHours();
  if (h >= 6 && h < 11) return 'morning';
  if (h >= 11 && h < 17) return 'afternoon';
  if (h >= 17 && h < 20) return 'sunset';
  return 'night';
}
