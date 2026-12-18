import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { msg } from '../i18n';

export type TimeOfDay = 'morning' | 'afternoon' | 'sunset' | 'night';
export type Weather = 'clear' | 'cloudy' | 'rain' | 'snow' | 'storm';

/** What lies outside the window. The first six are on Earth and follow the hour and the weather; the
 *  last three are in space, where there is neither. */
export type SceneId = 'countryside' | 'siege' | 'dragon' | 'harbour' | 'valley' | 'snowpeak' | 'moonbase' | 'departure' | 'spacebattle';

/** Flame colours: a hue turn in radians applied to the flames, and the colour of the light they cast. */
export const FIRE_COLOURS = {
  natural: { label: msg('Natural'), hue: 0, light: '#ff9040' },
  gold: { label: msg('Gold'), hue: 0.35, light: '#ffc248' },
  crimson: { label: msg('Crimson'), hue: -0.4, light: '#ff4030' },
  rose: { label: msg('Rose'), hue: -0.85, light: '#ff5f9c' },
  violet: { label: msg('Violet'), hue: -2.3, light: '#8a6bff' },
  blue: { label: msg('Blue'), hue: 3.4, light: '#5aa8ff' },
  teal: { label: msg('Teal'), hue: 2.6, light: '#40e0c8' },
  green: { label: msg('Green'), hue: 1.9, light: '#62f060' },
} as const;
export type FireColour = keyof typeof FIRE_COLOURS;

/** Desk lamp colours: the bulb behind the shade. */
export const LAMP_COLOURS = {
  warm: { label: msg('Warm'), hex: '#ffd08a' },
  candle: { label: msg('Candle'), hex: '#ffab52' },
  daylight: { label: msg('Daylight'), hex: '#f4f1ea' },
  rose: { label: msg('Rose'), hex: '#ff9fb0' },
  emerald: { label: msg('Emerald'), hex: '#8ff0b0' },
  moonlight: { label: msg('Moonlight'), hex: '#a8c4ff' },
} as const;
export type LampColour = keyof typeof LAMP_COLOURS;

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
  fireColour: FireColour;
  /** Whether the fire is lit. Unlit, the logs keep a faint glow of embers. */
  fireOn: boolean;
  lampColour: LampColour;
  scene: SceneId;
  setFireColour(c: FireColour): void;
  setFireOn(on: boolean): void;
  setLampColour(c: LampColour): void;
  setScene(s: SceneId): void;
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
      lampLevel: 0.85, curtains: 'open', fireColour: 'natural', fireOn: true, lampColour: 'warm', scene: 'countryside',
      setFireColour: (fireColour) => set({ fireColour, fireOn: true }),
      setFireOn: (fireOn) => set({ fireOn }),
      setLampColour: (lampColour) => set((s) => ({ lampColour, lampLevel: s.lampLevel > 0.05 ? s.lampLevel : 0.85 })),
      setScene: (scene) => set({ scene }),
      setLampLevel: (v) => set({ lampLevel: Math.max(0, Math.min(1, v)) }),
      toggleLamps: () => set((s) => ({ lampLevel: s.lampLevel > 0.05 ? 0 : 0.85 })),
      setCurtains: (curtains) => set({ curtains }),
    }),
    {
      name: 'qwlab.environment', version: 5,
      // v4: there is one room now (the layered nook); the earlier 3D room, the painting and their detail levels are gone.
      // v5: fire on/off, lamp colour and the window scene; any unknown fire colour falls back to natural.
      migrate: (state) => {
        const s = { ...(state as Record<string, unknown>) };
        delete s.room; delete s.detail;
        if (!(String(s.fireColour) in FIRE_COLOURS)) s.fireColour = 'natural';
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
