/**
 * The entrance as data (REA_CINEMATIC_STORYTELLING §2.1–2.3): a timed list of shots read by one clock.
 * `frameAt(t)` is pure, so the same t always gives the same frame (tests and `?t=` screenshots rely on it).
 *
 * One continuous move into the layered room, never a cut: the hall doors open onto the live room, the
 * camera pushes through the doorway, walks on towards the desk, slows, and sits.
 */
export interface Shot {
  id: 'doors' | 'opening' | 'push' | 'sit';
  start: number; end: number;           // seconds
  caption: string;
}

export const SHOTS: Shot[] = [
  { id: 'doors', start: 0, end: 0.8, caption: 'A door you have always known.' },
  { id: 'opening', start: 0.8, end: 1.9, caption: 'It opens onto lamplight…' },
  { id: 'push', start: 1.9, end: 3.3, caption: 'Your chair is waiting.' },
  { id: 'sit', start: 3.3, end: 4.6, caption: 'Your chair is waiting.' },
];
export const DURATION = SHOTS.at(-1)!.end;
/** No cut to black: the room is live behind the doors and the same camera carries on into the nook. */
export const HANDOFF = 0;
/** Where the push ends: the doorway has grown past the screen's edges. */
export const PUSH_SCALE = 4.6;
/** How far behind the chair the walk starts, in scene units (1 ≈ 1.85 m), and how much higher (standing). */
export const WALK_BACK = 0.55;
export const STAND_UP = 0.07;

export interface Frame {
  shot: Shot['id'];
  caption: string;
  /** Door leaves' swing, 0 (shut) to 1 (fully open, about 80°). */
  doors: number;
  /** Light through the seam, 0 to 1. */
  light: number;
  /** The hall's push: scale and a small drift, in % of the stage. */
  scale: number; panX: number; panY: number;
  /** The hall's opacity: it slips away once the doorway is past the screen's edges. */
  hall: number;
  /** The room camera: distance behind the chair, height above sitting, and a zoom that keeps the plate's edges hidden. */
  walk: number; stand: number;
  /** 1 once the reader is seated; the room's controls fade in with it. */
  seated: number;
  /** Kept for the reduced-motion path; the full move never fades to black. */
  fade: number;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeInOut = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
/** "Film" ease: mostly ease-in-out with a little linear, so a shot never comes to a dead stop. */
export const film = (u: number) => 0.84 * easeInOut(clamp01(u)) + 0.16 * clamp01(u);
const within = (t: number, s: Shot) => clamp01((t - s.start) / (s.end - s.start));
/** Ease-out for arriving: fast at first, then a long gentle settle. */
const arrive = (u: number) => 1 - Math.pow(1 - clamp01(u), 3);

export function frameAt(t: number): Frame {
  const [doors, opening, push, sit] = SHOTS as [Shot, Shot, Shot, Shot];
  const shot = t < doors.end ? doors : t < opening.end ? opening : t < push.end ? push : sit;
  const uDoors = within(t, doors); const uOpen = within(t, opening); const uPush = within(t, push);
  // The walk runs from the start of the push to the end, decelerating into the seat.
  const uWalk = clamp01((t - push.start) / (sit.end - push.start));
  const uSit = within(t, sit);
  return {
    shot: shot.id,
    caption: shot.caption,
    doors: film(uOpen),
    // The seam glows as the latch lifts, flares as the doors part, then settles into the room light.
    light: t < opening.start ? 0.25 + 0.5 * film(uDoors) : t < opening.end ? 0.75 * (1 - film(uOpen)) + 0.25 * Math.sin(Math.PI * uOpen) : 0,
    // A slow lean while the latch lifts, then straight through the doorway.
    scale: 1 + 0.03 * film(uDoors) + 0.06 * film(uOpen) + (PUSH_SCALE - 1.09) * Math.pow(clamp01(uPush), 1.5),
    panX: 0, panY: -1.2 * film(uPush),
    hall: 1 - clamp01((uPush - 0.9) / 0.1),
    walk: WALK_BACK * (1 - arrive(uWalk)),
    // Standing height holds through the doorway, then lowers as you sit (a small dip and settle).
    stand: STAND_UP * (1 - film(uSit)) - 0.012 * Math.sin(Math.PI * clamp01((uSit - 0.55) / 0.45)),
    seated: clamp01((t - sit.end + 0.5) / 0.5),
    fade: 0,
  };
}
