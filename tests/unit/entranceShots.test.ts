import { describe, expect, it } from 'vitest';
import { DURATION, PUSH_SCALE, SHOTS, STAND_UP, WALK_BACK, film, frameAt } from '../../src/features/entrance/shots';

describe('entrance shots', () => {
  it('shots are contiguous and end at the duration', () => {
    SHOTS.forEach((s, i) => { if (i > 0) expect(s.start).toBe(SHOTS[i - 1]!.end); });
    expect(SHOTS.at(-1)!.end).toBe(DURATION);
  });
  it('is deterministic: the same t gives the same frame', () => {
    expect(frameAt(2.1)).toEqual(frameAt(2.1));
  });
  it('starts on shut doors, parts them onto the portal, floods with light, and clears onto the seat', () => {
    expect(frameAt(0)).toMatchObject({ shot: 'open', doors: 0, hall: 1, flash: 0, walk: WALK_BACK });
    expect(frameAt(0).stand).toBeCloseTo(STAND_UP);
    expect(frameAt(SHOTS[0]!.end).doors).toBeCloseTo(1);
    expect(frameAt(SHOTS[0]!.end).portal).toBeCloseTo(1);
    const through = frameAt(SHOTS[1]!.end);
    expect(through.scale).toBeCloseTo(PUSH_SCALE);
    expect(through.hall).toBeCloseTo(0);
    expect(through.flash).toBeCloseTo(1);
    const end = frameAt(DURATION);
    expect(end).toMatchObject({ flash: 0 });
    expect(end.walk).toBeCloseTo(0); expect(end.stand).toBeCloseTo(0); expect(end.seated).toBeCloseTo(1);
  });
  it('the hall is never gone before the light covers the screen (no glimpse of a half-made room)', () => {
    for (let t = 0; t <= DURATION; t += 0.01) { const f = frameAt(t); expect(f.hall + f.flash).toBeGreaterThanOrEqual(0.999); if (f.shot === 'arrive') break; }
  });
  it('settling into the seat never stops or reverses', () => {
    let last = Infinity;
    for (let t = SHOTS[2]!.start; t <= DURATION; t += 0.05) { const w = frameAt(t).walk; expect(w).toBeLessThanOrEqual(last); last = w; }
  });
  it('film easing keeps moving at the ends of a shot', () => {
    expect(film(0)).toBe(0); expect(film(1)).toBeCloseTo(1);
    expect(film(0.02)).toBeGreaterThan(0.002);
  });
});
