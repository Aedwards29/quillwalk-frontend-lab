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
  { id: 'doors', start: 0, end: 1.3, caption: 'A door you have always known.' },
  { id: 'opening', start: 1.3, end: 2.6, caption: 'It opens onto lamplight…' },
  { id: 'push', start: 2.6, end: 4.4, caption: 'Your chair is waiting by the fire.' },
];
export const DURATION = SHOTS.at(-1)!.end;
/** A short fade to the nook after the last shot. */
export const HANDOFF = 0.3;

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
  /** Cover fade for the hand-off, 0 to 1. */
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
    scale: 1 + 0.04 * film(uDoors) + 0.06 * film(uOpen) + 0.22 * film(uPush),
    panX: -3 * film(uPush),
    panY: 2 * film(uPush),
    fade: clamp01((t - DURATION) / HANDOFF),
  };
}
