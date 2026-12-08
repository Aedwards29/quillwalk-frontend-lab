import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { usePreferences, prefersReducedMotion } from '../../state/preferences';
import { useSession } from '../../state/session';
import { useEnvironment } from '../../state/environment';
import { DURATION, HANDOFF, frameAt } from './shots';
import './entrance.css';
import { NOOK_ART, NOOK_SRCSET, nookArtFor } from '../sanctuary/painted/art';

const REDUCED_MS = 300;
/** Hard ceiling: the reader can never be stuck in the entrance. */
const WATCHDOG_MS = (DURATION + HANDOFF) * 1000 + 2000;

/**
 * The entrance shot sequence: the doors from the welcome screen swing open, light floods out, and the
 * camera pushes in towards the armchair. One clock (paused while the tab is hidden) drives the shots
 * defined in shots.ts. Skip with the button, Esc or S. Reduced motion shows the open room and fades.
 */
export function EntrancePage() {
  const navigate = useNavigate();
  const reader = useSession((s) => s.reader);
  const motion = usePreferences((s) => s.motion);
  const markEntered = usePreferences((s) => s.markEntered);
  const reduced = prefersReducedMotion(motion);
  const [caption, setCaption] = useState(() => frameAt(0).caption);
  const done = useRef(false);
  const skipRef = useRef<HTMLButtonElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const left = useRef<HTMLDivElement>(null);
  const right = useRef<HTMLDivElement>(null);
  const light = useRef<HTMLDivElement>(null);
  const closedArt = useRef<HTMLImageElement>(null);
  const cover = useRef<HTMLDivElement>(null);
  const room = useRef<HTMLImageElement>(null);

  const finish = useCallback(() => {
    if (done.current) return;
    done.current = true;
    markEntered();
    navigate('/nook', { replace: true });
  }, [markEntered, navigate]);

  useEffect(() => {
    document.title = 'Quillwalk · Entering';
    // Warm the room up while the doors open, so the nook carries on the move with no loading pause.
    if (useEnvironment.getState().room === 'illustrated') {
      void import('../sanctuary/painted/PaintedNook').catch(() => {});
      for (const src of [nookArtFor(window.innerWidth, window.devicePixelRatio), '/art/nook-maps.png', '/art/nook-back.webp', '/art/nook-objects.png']) void fetch(src).catch(() => {});
    }
    skipRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' || e.key.toLowerCase() === 's') { e.preventDefault(); finish(); } };
    window.addEventListener('keydown', onKey);
    const watchdog = window.setTimeout(finish, WATCHDOG_MS);
    if (reduced) {
      const t = window.setTimeout(finish, REDUCED_MS);
      return () => { window.clearTimeout(t); window.clearTimeout(watchdog); window.removeEventListener('keydown', onKey); };
    }

    // Debug/screenshot aid: ?t=2.1 freezes the sequence at that time (REA_CINEMATIC_STORYTELLING §2.2).
    const fixed = Number(new URLSearchParams(window.location.search).get('t'));
    let t = Number.isFinite(fixed) && fixed > 0 ? fixed : 0;
    let last = performance.now(); let raf = 0; let lastCaption = '';
    const draw = () => {
      const f = frameAt(t);
      if (stage.current) stage.current.style.transform = `translate(${f.panX}%, ${f.panY}%) scale(${f.scale})`;
      if (left.current) { left.current.style.transform = `rotateY(${f.doors * 75}deg)`; left.current.style.opacity = String(f.leaves); }
      if (right.current) { right.current.style.transform = `rotateY(${-f.doors * 75}deg)`; right.current.style.opacity = String(f.leaves); }
      if (closedArt.current) closedArt.current.style.opacity = String(f.closed);
      if (light.current) light.current.style.opacity = String(f.light);
      if (light.current) light.current.style.setProperty('--seam', String(1 + f.doors * 9));
      if (room.current) room.current.style.opacity = String(f.room);
      if (cover.current) cover.current.style.opacity = '0';
      if (f.caption !== lastCaption) { lastCaption = f.caption; setCaption(f.caption); }
    };
    const tick = (now: number) => {
      // One clock, advanced only while visible and clamped so a tab switch never jumps a shot.
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!document.hidden && !fixed) t += dt;
      draw();
      if (t >= DURATION + HANDOFF && !fixed) { finish(); return; }
      raf = requestAnimationFrame(tick);
    };
    draw();
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); window.clearTimeout(watchdog); window.removeEventListener('keydown', onKey); };
  }, [finish, reduced]);

  if (!reader) return <Navigate to="/" replace />;

  return (
    <main id="main" className={`qw-entrance ${reduced ? 'qw-entrance--reduced' : ''}`}>
      <h1 className="sr-only">Entering your reading nook</h1>
      <div className="qw-entrance__stage" ref={stage} aria-hidden="true">
        <div className="qw-entrance__frame">
          <img className="qw-entrance__art" src="/art/entrance-open.webp"
            srcSet="/art/entrance-open-960.webp 960w, /art/entrance-open.webp 1672w" sizes="100vw" alt="" />
          {!reduced && (
            <img ref={closedArt} className="qw-entrance__art qw-entrance__art--closed" src="/art/entrance-closed.webp"
              srcSet="/art/entrance-closed-960.webp 960w, /art/entrance-closed.webp 1672w" sizes="100vw" alt="" />
          )}
          <div className="qw-entrance__light" ref={light} />
          {!reduced && (
            <div className="qw-entrance__doors">
              <div className="qw-entrance__leaf qw-entrance__leaf--left" ref={left} />
              <div className="qw-entrance__leaf qw-entrance__leaf--right" ref={right} />
            </div>
          )}
        </div>
      </div>
      {!reduced && (
        <img ref={room} className="qw-entrance__room" aria-hidden="true" alt="" src={`${NOOK_ART}-1920.webp`}
          srcSet={NOOK_SRCSET} sizes="100vw" />
      )}
      <div className="qw-entrance__cover" ref={cover} aria-hidden="true" />
      <p className="qw-entrance__caption" aria-live="polite">{reduced ? 'The door opens onto lamplight…' : caption}</p>
      <button ref={skipRef} type="button" className="qw-btn qw-btn--quiet qw-entrance__skip" onClick={finish} aria-keyshortcuts="Escape S">
        Skip <span className="sr-only">entrance animation</span><span aria-hidden="true">→</span>
      </button>
    </main>
  );
}
