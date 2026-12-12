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
 *  moment later so eased movements land where they're going. While the entrance walks in, it draws
 *  a frame or two a second (none while the doors are still shut): drawing every frame would hold up
 *  the entrance's own clock. While a panel is open over the room, moving the pointer redraws nothing
 *  (the panel is what's being used), and nor do the Room menu's hovers; a changed setting still does.
 *  Only with `frameloop="demand"`. */
export function LowPowerFrames({ intro }: { intro?: React.MutableRefObject<IntroPose> }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    let later = 0;
    const kick = () => { invalidate(); clearTimeout(later); later = window.setTimeout(() => invalidate(), 450); };
    const onEvent = () => { if (!useNook.getState().panel) kick(); };
    const events = ['pointermove', 'pointerdown', 'click', 'wheel', 'keydown', 'resize'] as const;
    events.forEach((e) => window.addEventListener(e, onEvent, { passive: true }));
    const unEnv = useEnvironment.subscribe(kick);
    // The walk only: while the doors are shut the pose doesn't change, and nothing needs drawing.
    let raf = 0; let lastWalk = 0; let pose = '';
    const walk = (now: number) => {
      const I = intro?.current;
      const p = I?.active ? `${I.walk.toFixed(3)} ${I.stand.toFixed(3)}` : '';
      if (p && p !== pose && now - lastWalk > 600) { lastWalk = now; pose = p; invalidate(); }
      raf = requestAnimationFrame(walk);
    };
    raf = requestAnimationFrame(walk);
    kick();
    return () => {
      events.forEach((e) => window.removeEventListener(e, onEvent));
      unEnv(); cancelAnimationFrame(raf); clearTimeout(later);
    };
  }, [invalidate, intro]);
  return null;
}
