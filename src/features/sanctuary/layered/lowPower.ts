/**
 * Low-power drawing for machines without a graphics card doing the work (a software renderer such as
 * SwiftShader or llvmpipe: CI, virtual machines, some locked-down office PCs). There each frame of the
 * room takes the better part of a second, and drawing it continuously starves the page: buttons and
 * panels stop answering. On those machines the room is drawn only when something changes.
 */
import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { useEnvironment } from '../../../state/environment';
import { useNook } from '../../../state/nook';
import type { IntroPose } from '../../entrance/EntranceOverlay';

export { isSoftwareRenderer } from '../webgl';

/** Draws a frame whenever the reader does something or the room's settings change, and once more a
 *  moment later so eased movements land where they're going. A changed setting (the fire's colour, the
 *  lamp, the curtains) keeps drawing for a few seconds, because those ease over several frames. The
 *  entrance's walk isn't drawn (see below), only its end. While a panel is open over the room, moving
 *  the pointer redraws nothing (the panel is what's being used), and nor do the Room menu's hovers; a
 *  resize still does, and so does closing or changing the panel, so whatever happened behind it shows.
 *  Only with `frameloop="demand"`. */
export function LowPowerFrames({ intro }: { intro?: React.MutableRefObject<IntroPose> }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    let later = 0;
    // At most one draw per half second from input, and one more after it settles: a software frame can
    // take seconds on a slow machine, and queued frames would keep the page from answering anything.
    let last = 0;
    const kick = () => { clearTimeout(later); later = window.setTimeout(() => invalidate(), 450); const now = performance.now(); if (now - last > 500) { last = now; invalidate(); } };
    // Eased values (the fire's hue and brightness) need a run of frames after a setting changes.
    let burst: number[] = [];
    const settle = () => {
      kick();
      burst.forEach(clearTimeout);
      burst = [1, 2, 3, 4, 5, 6, 7].map((n) => window.setTimeout(() => invalidate(), n * 500));
    };
    const onEvent = () => { if (!useNook.getState().panel) kick(); };
    const events = ['pointermove', 'pointerdown', 'click', 'wheel', 'keydown'] as const;
    events.forEach((e) => window.addEventListener(e, onEvent, { passive: true }));
    window.addEventListener('resize', kick, { passive: true });
    const unEnv = useEnvironment.subscribe(settle);
    const unNook = useNook.subscribe((state, prev) => { if (state.panel !== prev.panel) kick(); });
    // The entrance's walk is not drawn: its doors and portal are plain page elements that stay smooth, and
    // a software frame takes long enough to stretch the entrance's clock. Draw once when it ends, so the
    // room is there, seated, as the doors finish. The watch stops when it has, or if no entrance plays.
    let raf = 0; let wasActive = false; const started = performance.now();
    const walk = () => {
      const active = !!intro?.current.active;
      if (wasActive && !active) { kick(); return; }
      wasActive = active;
      if (!active && performance.now() - started > 30000) return;
      raf = requestAnimationFrame(walk);
    };
    if (intro) raf = requestAnimationFrame(walk);
    kick();
    return () => {
      events.forEach((e) => window.removeEventListener(e, onEvent));
      window.removeEventListener('resize', kick);
      unEnv(); unNook(); cancelAnimationFrame(raf); clearTimeout(later); burst.forEach(clearTimeout);
    };
  }, [invalidate, intro]);
  return null;
}
