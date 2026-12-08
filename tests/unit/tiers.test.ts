import { describe, expect, it } from 'vitest';
import { lowerTier, p95, TIERS } from '../../src/features/sanctuary/tiers';

describe('room detail tiers', () => {
  it('steps down one level at a time and stops at low', () => {
    expect(lowerTier('A')).toBe('B');
    expect(lowerTier('B')).toBe('C');
    expect(lowerTier('C')).toBe('C');
  });
  it('p95 picks the slow tail of frame times', () => {
    const frames = [...Array(95).fill(16), ...Array(5).fill(40)];
    expect(p95(frames)).toBe(40);
    expect(p95(Array(100).fill(16))).toBe(16);
    expect(p95([])).toBe(0);
  });
  it('low keeps clouds still and the fire steady, with fewer particles', () => {
    expect(TIERS.C).toMatchObject({ clouds: false, flames: false, dpr: 1, models: false });
    expect(TIERS.A.models && TIERS.B.models).toBe(true);
    expect(TIERS.C.weather).toBeLessThan(TIERS.B.weather);
  });
});
