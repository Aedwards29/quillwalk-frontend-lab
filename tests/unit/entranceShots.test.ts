import { describe, expect, it } from 'vitest';
import { DURATION, PUSH_SCALE, SHOTS, film, frameAt } from '../../src/features/entrance/shots';

describe('entrance shots', () => {
  it('shots are contiguous and end at the duration', () => {
    SHOTS.forEach((s, i) => { if (i > 0) expect(s.start).toBe(SHOTS[i - 1]!.end); });
    expect(SHOTS.at(-1)!.end).toBe(DURATION);
  });
  it('is deterministic: the same t gives the same frame', () => {
    expect(frameAt(2.1)).toEqual(frameAt(2.1));
  });
  it('starts shut, opens fully, and hands off', () => {
    expect(frameAt(0)).toMatchObject({ shot: 'doors', doors: 0, fade: 0 });
    expect(frameAt(SHOTS[1]!.end).doors).toBeCloseTo(1);
    expect(frameAt(DURATION).room).toBeCloseTo(1);
    expect(frameAt(DURATION).scale).toBeCloseTo(PUSH_SCALE);
    expect(frameAt(DURATION - 0.01).fade).toBe(0);   // never a cut to black mid-move
  });
  it('film easing keeps moving at the ends of a shot', () => {
    expect(film(0)).toBe(0); expect(film(1)).toBeCloseTo(1);
    expect(film(0.02)).toBeGreaterThan(0.002);
  });
});
