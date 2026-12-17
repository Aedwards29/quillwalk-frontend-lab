import { useEffect, useRef } from 'react';
import { usePreferences, prefersReducedMotion } from '../state/preferences';

/**
 * The bookshelf wall with a 3D illusion inside each little door. Every open door's world is its own layer,
 * set a little deeper than the wall: as the pointer moves (or, without one, as the wall slowly sways) each
 * world slides the opposite way inside its frame, the way a view through a window shifts with your head.
 * At rest every layer sits exactly on the picture underneath, so this looks identical to the flat wall the
 * entrance starts from. Reduced motion keeps everything still.
 */
const AR = 3061 / 1312;
/** The opening of each little door, as percentages of the wall picture: left, top, width, height, and its depth. */
const WORLDS = [
  { id: 'space', l: 18.35, t: 17.15, w: 7.25, h: 21.0, depth: 1 },
  { id: 'castle', l: 74.85, t: 16.7, w: 8.4, h: 21.5, depth: 1 },
  { id: 'ocean', l: 7.75, t: 44.0, w: 6.15, h: 24.0, depth: 0.9 },
  { id: 'street', l: 24.75, t: 44.3, w: 6.5, h: 24.0, depth: 0.9 },
  { id: 'garden', l: 69.25, t: 44.1, w: 7.1, h: 23.6, depth: 0.9 },
  { id: 'roses', l: 24.5, t: 73.3, w: 6.75, h: 21.8, depth: 1.1 },
  { id: 'moon', l: 79.75, t: 72.9, w: 6.75, h: 22.5, depth: 1.1 },
] as const;

export function PortalWall({ still: stillProp = false }: { still?: boolean }) {
  const still = stillProp || prefersReducedMotion(usePreferences((s) => s.motion));
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || still) return;
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0, pointerSeen = false;
    const start = performance.now();
    const onMove = (e: PointerEvent) => { pointerSeen = true; tx = (e.clientX / window.innerWidth - 0.5) * 2; ty = (e.clientY / window.innerHeight - 0.5) * 2; };
    const onTilt = (e: DeviceOrientationEvent) => { if (!pointerSeen && e.gamma != null && e.beta != null) { tx = Math.max(-1, Math.min(1, e.gamma / 25)); ty = Math.max(-1, Math.min(1, (e.beta - 50) / 25)); } };
    const tick = (now: number) => {
      if (!pointerSeen) { const t = (now - start) / 1000; tx = Math.sin(t * 0.45) * 0.75; ty = Math.cos(t * 0.31) * 0.35; }
      x += (tx - x) * 0.07; y += (ty - y) * 0.07;
      el.style.setProperty('--px', x.toFixed(4));
      el.style.setProperty('--py', y.toFixed(4));
      raf = requestAnimationFrame(tick);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('deviceorientation', onTilt);
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('pointermove', onMove); window.removeEventListener('deviceorientation', onTilt); };
  }, [still]);

  return (
    <div aria-hidden="true" className="qw-room qw-room--portal qw-portalwall">
      <div ref={root} className="qw-portalwall__frame" style={{ ['--ar' as string]: AR }}>
        <img className="qw-portalwall__art" src="/art/portal/bookshelf-full.webp"
          srcSet="/art/portal/bookshelf-1280.webp 1280w, /art/portal/bookshelf-1920.webp 1920w, /art/portal/bookshelf-full.webp 5760w" sizes="100vw" alt="" decoding="async" fetchPriority="high" />
        {WORLDS.map((w) => (
          <span key={w.id} className={`qw-portalwall__world qw-portalwall__world--${w.id}`} style={{ left: `${w.l}%`, top: `${w.t}%`, width: `${w.w}%`, height: `${w.h}%`, ['--d' as string]: w.depth }}>
            {still ? (
              <img src={`/art/portal/win-${w.id}.webp`} alt="" decoding="async" />
            ) : (
              <video muted loop autoPlay playsInline preload="metadata" tabIndex={-1} poster={`/art/portal/world-${w.id}-poster.webp`}>
                <source src={`/art/portal/world-${w.id}.mp4`} type="video/mp4" />
                <source src={`/art/portal/world-${w.id}.webm`} type="video/webm" />
              </video>
            )}
          </span>
        ))}
      </div>
      <div className="qw-room__vignette" />
    </div>
  );
}
