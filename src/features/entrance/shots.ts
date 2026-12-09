/**
 * The entrance as data (REA_CINEMATIC_STORYTELLING §2): a timed list of shots read by one clock.
 * `frameAt(t)` is pure, so the same t always gives the same frame (tests and `?t=` screenshots rely on it).
 *
 * The same doors as the welcome page, never a second picture of them. While the room loads behind them,
 * light gathers at the seam. Then the doors part onto a portal of turning gold light, you are drawn
 * through it into a flood of light, and it clears with you already seated in the nook. The room is never
 * shown half-made or squeezed into the doorway: it first appears whole, through the clearing light.
 */
export interface Shot {
  id: 'open' | 'through' | 'arrive';
  start: number; end: number;           // seconds
  caption: string;
}

export const SHOTS: Shot[] = [
  { id: 'open', start: 0, end: 1.2, caption: 'The doors open onto somewhere else…' },
  { id: 'through', start: 1.2, end: 2.0, caption: 'The doors open onto somewhere else…' },
  { id: 'arrive', start: 2.0, end: 3.6, caption: 'Your chair is waiting.' },
];
export const DURATION = SHOTS.at(-1)!.end;
/** How far the doors swing (degrees): parted onto the portal, not flung wide. */
export const DOOR_SWING = 42;
/** The push towards the doorway: a lean while the doors part, then drawn through. */
export const LEAN_SCALE = 1.22;
export const PUSH_SCALE = 3.4;
/** Where you appear: a little behind and above the seat, settling into it as the light clears
 *  (scene units, 1 ≈ 1.85 m). */
export const WALK_BACK = 0.16;
export const STAND_UP = 0.035;

export interface Frame {
  shot: Shot['id'];
  caption: string;
  /** Door leaves' swing, 0 (shut) to 1 (DOOR_SWING). */
  doors: number;
  /** Light at the seam, 0 to 1. */
  light: number;
  /** The portal behind the doors: 0 to 1. */
  portal: number;
  /** The hall's push (scale) and a small drift, in % of the stage. */
  scale: number; panX: number; panY: number;
  /** The hall's opacity: gone once the flood of light covers the screen. */
  hall: number;
  /** The flood of light over everything, 0 to 1. */
  flash: number;
  /** The room camera: distance behind the chair and height above sitting. */
  walk: number; stand: number;
  /** 1 once the reader is seated; the room's controls fade in with it. */
  seated: number;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeInOut = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
/** "Film" ease: mostly ease-in-out with a little linear, so a shot never comes to a dead stop. */
export const film = (u: number) => 0.84 * easeInOut(clamp01(u)) + 0.16 * clamp01(u);
const within = (t: number, s: Shot) => clamp01((t - s.start) / (s.end - s.start));
/** Ease-out for arriving: fast at first, then a long gentle settle. */
const arrive = (u: number) => 1 - Math.pow(1 - clamp01(u), 3);

export function frameAt(t: number): Frame {
  const [open, through, land] = SHOTS as [Shot, Shot, Shot];
  const shot = t < open.end ? open : t < through.end ? through : land;
  const uOpen = within(t, open), uThrough = within(t, through), uLand = within(t, land);
  // The light floods in through the second half of the push and holds for a breath before clearing.
  const floodIn = clamp01((uThrough - 0.35) / 0.65);
  const clear = clamp01((uLand - 0.12) / 0.88);
  return {
    shot: shot.id,
    caption: shot.caption,
    doors: film(uOpen),
    light: 0.6 + 0.4 * Math.sin(Math.PI * Math.min(1, uOpen * 1.4)) * (1 - uThrough),
    portal: film(clamp01(uOpen * 1.3)),
    scale: 1 + (LEAN_SCALE - 1) * film(uOpen) + (PUSH_SCALE - LEAN_SCALE) * Math.pow(uThrough, 2.2),
    panX: 0, panY: -1.5 * film(uThrough),
    hall: 1 - clamp01((uThrough - 0.85) / 0.15),
    flash: t < through.start ? 0 : t < land.start ? film(floodIn) : 1 - film(clear),
    // You appear a step behind the seat, and settle into it as the light clears.
    walk: WALK_BACK * (1 - arrive(uLand)),
    stand: STAND_UP * (1 - film(uLand)),
    seated: clamp01((t - land.end + 0.6) / 0.6),
  };
}
