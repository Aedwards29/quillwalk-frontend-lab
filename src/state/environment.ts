import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type TimeOfDay = 'morning' | 'afternoon' | 'sunset' | 'night';
export type RoomMode = 'layered' | '3d' | 'illustrated';
export type Weather = 'clear' | 'cloudy' | 'rain' | 'snow' | 'storm';

interface EnvironmentState {
  mode: 'auto' | 'manual';
  time: TimeOfDay;
  weather: Weather;
  /** Lightning flashes are off by default (photosensitivity). */
  lightning: boolean;
  /** Animated weather and fire flicker. */
  animateAtmosphere: boolean;
  /** Which room: the layered room (the nook), or one of the earlier versions kept for comparison. */
  room: RoomMode;
  /** Lamplight dimmer, 0 (off) to 1 (full). */
  lampLevel: number;
  curtains: 'open' | 'closed';
  /** Colour of the flames in the illustrated room's fireplace. */
  fireColour: 'natural' | 'blue' | 'green' | 'violet';
  setFireColour(c: 'natural' | 'blue' | 'green' | 'violet'): void;
  /** Room detail level; auto picks from the device and steps down if frames run slow. */
  detail: 'auto' | 'high' | 'balanced' | 'low';
  setDetail(d: 'auto' | 'high' | 'balanced' | 'low'): void;
  setLampLevel(v: number): void;
  toggleLamps(): void;
  setCurtains(c: 'open' | 'closed'): void;
  setMode(m: 'auto' | 'manual'): void;
  setTime(t: TimeOfDay): void;
  setWeather(w: Weather): void;
  setLightning(on: boolean): void;
  setAnimateAtmosphere(on: boolean): void;
  setRoom(r: RoomMode): void;
}

export const useEnvironment = create<EnvironmentState>()(
  persist(
    (set) => ({
      mode: 'auto', time: timeFromClock(new Date()), weather: 'rain', lightning: false, animateAtmosphere: true, room: 'layered',
      setMode: (mode) => set(mode === 'auto' ? { mode, time: timeFromClock(new Date()) } : { mode }),
      setTime: (time) => set({ time, mode: 'manual' }),
      setWeather: (weather) => set({ weather }),
      setLightning: (lightning) => set({ lightning }),
      setAnimateAtmosphere: (animateAtmosphere) => set({ animateAtmosphere }),
      setRoom: (room) => set({ room }),
      lampLevel: 0.85, curtains: 'open', detail: 'auto', fireColour: 'natural',
      setFireColour: (fireColour) => set({ fireColour }),
      setDetail: (detail) => set({ detail }),
      setLampLevel: (v) => set({ lampLevel: Math.max(0, Math.min(1, v)) }),
      toggleLamps: () => set((s) => ({ lampLevel: s.lampLevel > 0.05 ? 0 : 0.85 })),
      setCurtains: (curtains) => set({ curtains }),
    }),
    {
      name: 'qwlab.environment', version: 3,
      // v3: everyone moves to the layered room; the 3D room and the flat painting are earlier versions.
      migrate: (state, version) => {
        const s = state as Partial<EnvironmentState>;
        if (version < 3) s.room = 'layered';
        return s as EnvironmentState;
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
