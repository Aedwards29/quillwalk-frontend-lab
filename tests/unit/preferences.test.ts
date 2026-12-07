import { describe, expect, it } from 'vitest';
import { usePreferences, prefersReducedMotion } from '../../src/state/preferences';

describe('preferences', () => {
  it('defaults to sound off and no entrance seen', () => {
    usePreferences.getState().reset();
    const s = usePreferences.getState();
    expect(s.soundEnabled).toBe(false);
    expect(s.hasEntered).toBe(false);
    expect(s.motion).toBe('system');
  });

  it('honours explicit motion choices', () => {
    expect(prefersReducedMotion('reduced')).toBe(true);
    expect(prefersReducedMotion('full')).toBe(false);
  });
});
