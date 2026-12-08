/**
 * The entrance as data (REA_CINEMATIC_STORYTELLING §2.1–2.3): a timed list of shots read by one clock.
 * `frameAt(t)` is pure, so the same t always gives the same frame (tests and `?t=` screenshots rely on it).
 */
export interface Shot {
  id: 'doors' | 'opening' | 'push';
  start: number; end: number;           // seconds
  caption: string;
}

export const SHOTS: Shot[] = [
  { id: 'doors', start: 0, end: 0.9, caption: 'A door you have always known.' },
  { id: 'opening', start: 0.9, end: 2.0, caption: 'It opens onto lamplight…' },
  { id: 'push', start: 2.0, end: 3.4, caption: 'Your chair is waiting.' },
];
export const DURATION = SHOTS.at(-1)!.end;
/** No cut to black: through the doorway the room itself dissolves in, and the nook carries on the move. */
export const HANDOFF = 0;
/** Where the push ends: the doorway fills the screen. Scale about the stage origin (50% 55%). */
export const PUSH_SCALE = 2.6;

export interface Frame {
  shot: Shot['id'];
  caption: string;
  /** Door leaves' swing, 0 (shut) to 1 (fully open, about 75°). */
  doors: number;
  /** The leaves hand over to the painted open doors: their opacity, and the closed art's opacity behind them. */
  leaves: number; closed: number;
  /** Light through the seam, 0 to 1. */
  light: number;
  /** Camera push: scale and a small drift towards the armchair, in % of the stage. */
  scale: number; panX: number; panY: number;
  /** The nook painting dissolving in through the doorway at the end of the push, 0 to 1. */
  room: number;
  /** Cover fade for the hand-off, 0 to 1 (kept for the reduced-motion path; the full move never fades to black). */
  fade: number;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeInOut = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
/** "Film" ease: mostly ease-in-out with a little linear, so a shot never comes to a dead stop. */
export const film = (u: number) => 0.84 * easeInOut(clamp01(u)) + 0.16 * clamp01(u);
const within = (t: number, s: Shot) => clamp01((t - s.start) / (s.end - s.start));

export function frameAt(t: number): Frame {
  const [doors, opening, push] = SHOTS as [Shot, Shot, Shot];
  const shot = t < doors.end ? doors : t < opening.end ? opening : push;
  const uDoors = within(t, doors); const uOpen = within(t, opening); const uPush = within(t, push);
  return {
    shot: shot.id,
    caption: shot.caption,
    doors: film(uOpen),
    leaves: 1 - film(clamp01((uOpen - 0.6) / 0.4)),
    closed: 1 - film(clamp01((uOpen - 0.5) / 0.45)),
    // The seam glows as the latch lifts, flares as the doors part, then settles into the room light.
    light: t < opening.start ? 0.25 + 0.5 * film(uDoors) : t < opening.end ? 0.75 + 0.25 * Math.sin(Math.PI * uOpen) : 0.75 * (1 - film(uPush)),
    // One unbroken push: a slow lean while the latch lifts, then straight through the doorway.
    scale: 1 + 0.04 * film(uDoors) + 0.08 * film(uOpen) + (PUSH_SCALE - 1.12) * Math.pow(clamp01(uPush), 1.6),
    panX: -1.5 * film(uPush),
    panY: -1 * film(uPush),
    room: film(clamp01((uPush - 0.55) / 0.45)),
    fade: HANDOFF > 0 ? clamp01((t - DURATION) / HANDOFF) : t >= DURATION ? 1 : 0,
  };
}
