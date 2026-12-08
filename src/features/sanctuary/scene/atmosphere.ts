import type { TimeOfDay, Weather } from '../../../state/environment';

export interface Atmosphere {
  skyTop: string;
  skyBottom: string;
  ambient: number;
  ambientColor: string;
  sunColor: string;
  sun: number;
  lamp: number;
  fire: number;
}

const BASE: Record<TimeOfDay, Atmosphere> = {
  morning:   { skyTop: '#8fb8de', skyBottom: '#f2d7ae', ambient: 0.55, ambientColor: '#f3e6d0', sunColor: '#fff0d2', sun: 1.5, lamp: 0.35, fire: 0.6 },
  afternoon: { skyTop: '#76a8d6', skyBottom: '#d4e4ee', ambient: 0.62, ambientColor: '#f1ece2', sunColor: '#ffffff', sun: 1.7, lamp: 0.2, fire: 0.5 },
  sunset:    { skyTop: '#33416e', skyBottom: '#f0955a', ambient: 0.45, ambientColor: '#e9c9a8', sunColor: '#ff9a5a', sun: 1.2, lamp: 0.9, fire: 0.9 },
  night:     { skyTop: '#0b1124', skyBottom: '#25305a', ambient: 0.34, ambientColor: '#9aa6d6', sunColor: '#8aa4ff', sun: 0.35, lamp: 2.0, fire: 1.2 },
};

const GREY = '#7d8390';

function mix(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0')}`;
}

/** Overcast weather dims the sun and greys the sky; the interior lamp and fire compensate. */
export function atmosphereFor(time: TimeOfDay, weather: Weather): Atmosphere {
  const a = { ...BASE[time] };
  const overcast = weather === 'clear' ? 0 : weather === 'cloudy' ? 0.45 : weather === 'snow' ? 0.4 : weather === 'rain' ? 0.6 : 0.75;
  if (overcast > 0) {
    const g = time === 'night' ? '#111522' : GREY;
    a.skyTop = mix(a.skyTop, g, overcast);
    a.skyBottom = mix(a.skyBottom, g, overcast * 0.8);
    a.sun *= 1 - overcast * 0.7;
    a.ambient *= 1 - overcast * 0.3;
    a.lamp += overcast * 0.4;
  }
  return a;
}

const COLOURS = ['skyTop', 'skyBottom', 'ambientColor', 'sunColor'] as const;
const NUMBERS = ['ambient', 'sun', 'lamp', 'fire'] as const;

/** Blend two atmospheres; t = 0 gives a, t = 1 gives b. */
export function blendAtmosphere(a: Atmosphere, b: Atmosphere, t: number): Atmosphere {
  const out = { ...b };
  for (const k of COLOURS) out[k] = mix(a[k], b[k], t);
  for (const k of NUMBERS) out[k] = a[k] + (b[k] - a[k]) * t;
  return out;
}
