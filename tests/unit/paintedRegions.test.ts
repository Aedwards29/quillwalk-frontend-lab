import { describe, expect, it } from 'vitest';
import { SPINE_RECTS, spineAt, touchAt, viewFor } from '../../src/features/sanctuary/painted/regions';

describe('illustrated nook regions', () => {
  it('finds the place, lamp, globe and curtains in the painting', () => {
    expect(touchAt(1440, 650)).toEqual({ kind: 'place', id: 'mantel' });
    expect(touchAt(200, 300)).toEqual({ kind: 'place', id: 'bookshelf' });
    expect(touchAt(780, 450)).toEqual({ kind: 'place', id: 'gramophone' });
    expect(touchAt(1070, 300)).toEqual({ kind: 'place', id: 'window' });
    expect(touchAt(840, 760)).toEqual({ kind: 'place', id: 'desk' });
    expect(touchAt(613, 540)).toEqual({ kind: 'lamp' });
    expect(touchAt(1080, 545)).toEqual({ kind: 'globe' });
    expect(touchAt(950, 300)).toEqual({ kind: 'curtain' });
    expect(touchAt(1660, 100)).toBeNull();
    expect(touchAt(947, 597)).toEqual({ kind: 'hourglass' });
    expect(touchAt(1010, 615)).toEqual({ kind: 'journal' });
    expect(touchAt(690, 580)).toEqual({ kind: 'quill' });
  });

  it('finds a book spine on the painted shelves', () => {
    expect(SPINE_RECTS.length).toBeGreaterThan(60);
    const r = SPINE_RECTS[0]!;
    expect(spineAt((r[0] + r[2]) / 2, (r[1] + r[3]) / 2)).toBe(r);
    expect(spineAt(800, 300)).toBeNull();
  });

  it('keeps the view inside the painting and lets a phone pan right across to the fireplace', () => {
    const phone = viewFor(390 / 844, { x: 1, y: 0 }, 1, null, 0);
    expect(phone.cx + phone.w / 2).toBeCloseTo(1, 5);
    expect(phone.w).toBeLessThan(0.3);
    const desk = viewFor(16 / 10, { x: 0, y: 0 }, 1, null, 0);
    expect(desk.cx).toBeCloseTo(0.5, 5);
    for (const look of [{ x: -1, y: -1 }, { x: 1, y: 1 }]) {
      const v = viewFor(21 / 9, look, 1.6, null, 0);
      expect(v.cx - v.w / 2).toBeGreaterThanOrEqual(0);
      expect(v.cy + v.h / 2).toBeLessThanOrEqual(1);
    }
  });
});
