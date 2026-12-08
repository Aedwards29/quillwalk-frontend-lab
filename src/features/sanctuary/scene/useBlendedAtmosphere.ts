import { useEffect, useRef, useState } from 'react';
import { blendAtmosphere, type Atmosphere } from './atmosphere';

/**
 * Time-of-day and weather changes blend over 2.5 s (300 ms with reduced motion) instead of snapping
 * (REA_ATMOSPHERE_AUDIO §2.1). Updates at ~20 Hz to keep React work small; a new change blends on
 * from wherever the room is now.
 */
export function useBlendedAtmosphere(target: Atmosphere, reduced: boolean): Atmosphere {
  const [shown, setShown] = useState(target);
  const current = useRef(target);
  const key = JSON.stringify(target);
  useEffect(() => {
    const from = current.current;
    const duration = reduced ? 300 : 2500;
    const start = performance.now();
    let raf = 0; let last = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      if (t === 1 || now - last > 50) {
        last = now;
        const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        current.current = t === 1 ? target : blendAtmosphere(from, target, e);
        setShown(current.current);
      }
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, reduced]);
  return shown;
}
