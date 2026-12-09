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
  it('starts shut and standing back, opens fully, and ends seated in the room', () => {
    expect(frameAt(0)).toMatchObject({ shot: 'doors', doors: 0, fade: 0, hall: 1, walk: WALK_BACK });
    expect(frameAt(0).stand).toBeCloseTo(STAND_UP);
    expect(frameAt(SHOTS[1]!.end).doors).toBeCloseTo(1);
    expect(frameAt(SHOTS[2]!.end).scale).toBeCloseTo(PUSH_SCALE);
    expect(frameAt(SHOTS[2]!.end).hall).toBeCloseTo(0);
    const end = frameAt(DURATION);
    expect(end.walk).toBeCloseTo(0); expect(end.stand).toBeCloseTo(0); expect(end.seated).toBeCloseTo(1);
  });
  it('the walk never stops or reverses until the seat', () => {
    let last = Infinity;
    for (let t = SHOTS[2]!.start; t <= DURATION; t += 0.05) { const w = frameAt(t).walk; expect(w).toBeLessThanOrEqual(last); last = w; }
    expect(frameAt(3.0).walk).toBeLessThan(frameAt(2.4).walk);
  });
  it('film easing keeps moving at the ends of a shot', () => {
    expect(film(0)).toBe(0); expect(film(1)).toBeCloseTo(1);
    expect(film(0.02)).toBeGreaterThan(0.002);
  });
});
