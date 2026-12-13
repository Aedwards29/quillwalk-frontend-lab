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
import { shelfRig } from '../shelf/shelfRig';
import type { IntroPose } from '../../entrance/EntranceOverlay';

export { isSoftwareRenderer } from '../webgl';

/** Draws a frame whenever the reader does something or the room's settings change, and once more a
 *  moment later so eased movements land where they're going. The entrance's walk isn't drawn (see
 *  below), only its end. While a panel is open over the room, moving the pointer redraws nothing
 *  (the panel is what's being used), and nor do the Room menu's hovers; a changed setting still does.
 *  Only with `frameloop="demand"`. */
export function LowPowerFrames({ intro }: { intro?: React.MutableRefObject<IntroPose> }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    let later = 0;
    // At most one draw per half second from input, and one more after it settles: a software frame can
    // take seconds on a slow machine, and queued frames would keep the page from answering anything.
    let last = 0;
    const kick = () => { clearTimeout(later); later = window.setTimeout(() => invalidate(), 450); const now = performance.now(); if (now - last > 500) { last = now; invalidate(); } };
    const onEvent = () => { if (!useNook.getState().panel) kick(); };
    const events = ['pointermove', 'pointerdown', 'click', 'wheel', 'keydown', 'resize'] as const;
    events.forEach((e) => window.addEventListener(e, onEvent, { passive: true }));
    const unEnv = useEnvironment.subscribe(kick);
    // The entrance's walk is not drawn: its doors and portal are plain page elements that stay smooth, and
    // a software frame takes long enough to stretch the entrance's clock. Draw once when it ends, so the
    // room is there, seated, as the doors finish.
    let raf = 0; let wasActive = false;
    const walk = () => {
      const active = !!intro?.current.active;
      if (wasActive && !active) kick();
      wasActive = active;
      raf = requestAnimationFrame(walk);
    };
    raf = requestAnimationFrame(walk);
    // Turning to the bookshelf (and back) moves the room's camera: redraw while that is under way.
    let seen = shelfRig.appear;
    const shelfWatch = window.setInterval(() => { if (shelfRig.appear !== seen) { seen = shelfRig.appear; kick(); } }, 300);
    kick();
    return () => {
      clearInterval(shelfWatch);
      events.forEach((e) => window.removeEventListener(e, onEvent));
      unEnv(); cancelAnimationFrame(raf); clearTimeout(later);
    };
  }, [invalidate, intro]);
  return null;
}
