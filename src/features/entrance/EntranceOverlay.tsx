import { useEffect, useRef, useState } from 'react';
import { DOOR_SWING, DURATION, frameAt } from './shots';
import './entrance.css';

/** What the entrance drives in the room underneath: the room camera's walk and its seat. */
export interface IntroPose { walk: number; stand: number; active: boolean }
/** The room's loading, reported by the room: the doors stay shut (and the magic plays) until it's done. */
export interface RoomLoad { progress: number; done: boolean; wait: boolean }

/** The magic on the doors plays at least this long, so it never flickers past on a fast connection. */
const MIN_GATHER_S = 1.3;
/** And never longer than this: the reader is never kept waiting at the door. */
const MAX_GATHER_S = 9;
/** Motes of light, placed once (deterministic, so screenshots repeat). */
const MOTES = Array.from({ length: 36 }, (_, i) => {
  const r = (n: number) => { const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x); };
  return { left: 6 + r(1) * 88, delay: -r(2) * 4.5, dur: 3.2 + r(3) * 2.6, size: 2 + r(4) * 3.5, drift: (r(5) - 0.5) * 40 };
});

// Reduced motion: straight to the seat; the room controls fade in (the only movement is that fade).
const REDUCED_MS = 0;
/** Hard ceiling: the reader can never be stuck in the entrance. */
const WATCHDOG_MS = DURATION * 1000 + 2500;

/**
 * The entrance (REA_CINEMATIC_STORYTELLING §2), over the live room. It starts on the very doors of the
 * welcome page (the same art, framed the same way), so entering is one continuous moment, not a cut to a
 * second set of doors. While the room loads behind them, light traces the arch and gathers at the seam.
 * Then the doors part onto a portal of turning gold light, you are drawn through into a flood of light,
 * and it clears with you settling into your chair in the nook, already whole.
 *
 * One clock (paused while the tab is hidden) drives the shots in shots.ts. Skip with the button, Esc
 * or S. Reduced motion goes straight to the seat.
 */
export function EntranceOverlay({ intro, roomLoad, reduced, onSeated, onDone }: {
  intro: React.MutableRefObject<IntroPose>;
  roomLoad?: React.MutableRefObject<RoomLoad>;
  reduced: boolean;
  onSeated: () => void;
  onDone: () => void;
}) {
  const [caption, setCaption] = useState('The nook is waking…');
  const [seatedNow, setSeatedNow] = useState(false);
  const magic = useRef<HTMLDivElement>(null);
  const trace = useRef<SVGGElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const portal = useRef<HTMLDivElement>(null);
  const flash = useRef<HTMLDivElement>(null);
  const spill = useRef<HTMLDivElement>(null);
  const captionEl = useRef<HTMLParagraphElement>(null);
  const left = useRef<HTMLDivElement>(null);
  const right = useRef<HTMLDivElement>(null);
  const light = useRef<HTMLDivElement>(null);
  const skipRef = useRef<HTMLButtonElement>(null);
  const done = useRef(false);

  useEffect(() => {
    document.title = 'Quillwalk · Entering';
    skipRef.current?.focus();
    const resetRoom = () => { intro.current = { walk: 0, stand: 0, active: false }; };
    const finish = () => {
      if (done.current) return;
      done.current = true;
      resetRoom();
      onSeated();
      onDone();
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' || e.key.toLowerCase() === 's') { e.preventDefault(); finish(); } };
    window.addEventListener('keydown', onKey);
    // The watchdog starts once the doors begin to open (after the room has loaded).
    let watchdog = 0;
    const skipBtn = skipRef.current;
    skipBtn?.addEventListener('click', finish);
    const cleanup = () => { window.clearTimeout(watchdog); window.removeEventListener('keydown', onKey); skipBtn?.removeEventListener('click', finish); };
    if (reduced) {
      // Straight to the seat, before the room even starts drawing.
      if (REDUCED_MS <= 0) { finish(); return cleanup; }
      const t = window.setTimeout(finish, REDUCED_MS);
      return () => { window.clearTimeout(t); cleanup(); };
    }

    // Debug/screenshot aid: ?t=2.1 freezes the sequence at that time (REA_CINEMATIC_STORYTELLING §2.2).
    const fixed = Number(new URLSearchParams(window.location.search).get('t'));
    let t = Number.isFinite(fixed) && fixed > 0 ? fixed : 0;
    // Gathering: the doors stay shut while the room loads behind them, with light gathering at the seam.
    let gather = fixed ? -1 : 0;
    let last = performance.now(); let raf = 0; let lastCaption = ''; let seatedSent = false;
    const draw = () => {
      if (done.current) return;
      const f = frameAt(t);
      const load = roomLoad?.current;
      const p = gather >= 0 ? Math.min(load?.wait ? load.progress : 1, gather / MIN_GATHER_S) : 1;
      if (trace.current) trace.current.style.setProperty('--p', String(p));
      if (magic.current) magic.current.style.opacity = String(Math.max(0, 1 - f.doors * 1.6));
      if (stage.current) stage.current.style.transform = gather < 0 ? `translate(${f.panX}%, ${f.panY}%) scale(${f.scale})` : '';
      const opening = gather < 0;
      if (left.current) left.current.style.transform = `rotateY(${(opening ? f.doors : 0) * DOOR_SWING}deg)`;
      if (right.current) right.current.style.transform = `rotateY(${-(opening ? f.doors : 0) * DOOR_SWING}deg)`;
      // The portal fills the doorway the moment the doors move, so the painted doors never show behind them.
      if (portal.current) portal.current.style.opacity = String(opening ? Math.min(1, f.doors * 12) : 0);
      if (light.current) { light.current.style.opacity = String(opening ? f.light * (1 - f.doors) : 0.35 + 0.4 * p); light.current.style.setProperty('--seam', String(1 + f.doors * 6)); }
      if (root.current) root.current.style.opacity = String(opening ? f.hall : 1);
      if (flash.current) flash.current.style.opacity = String(opening ? f.flash : 0);
      // The portal's light, over the scrim, spilling onto the edges of the doors as they part.
      if (spill.current) { spill.current.style.opacity = String(opening ? f.portal * (0.35 + 0.65 * f.doors) : 0); spill.current.style.setProperty('--gap', String(0.2 + f.doors * 0.8)); }
      // The words step aside while the light floods in, and come back as it clears.
      if (captionEl.current) captionEl.current.style.opacity = String(opening ? Math.max(0, 1 - f.flash * 1.6) : 1);
      intro.current = { walk: f.walk, stand: f.stand, active: true };
      const cap = gather >= 0 ? 'The nook is waking…' : f.caption;
      if (cap !== lastCaption) { lastCaption = cap; setCaption(cap); }
      if (f.seated > 0 && !seatedSent) { seatedSent = true; setSeatedNow(true); onSeated(); }
    };
    const tick = (now: number) => {
      // One clock, advanced only while visible. Slow frames still advance it (up to a quarter second
      // each), so a slow device sees a choppier entrance, never a longer one.
      const dt = Math.min(0.25, (now - last) / 1000); last = now;
      if (gather >= 0) {
        if (!document.hidden) gather += dt;
        const load = roomLoad?.current;
        const ready = !load || !load.wait || load.done;
        if ((ready && gather >= MIN_GATHER_S) || gather >= MAX_GATHER_S) {
          gather = -1;
          magic.current?.classList.add('qw-entrance__magic--open');
          watchdog = window.setTimeout(finish, WATCHDOG_MS);
        }
      } else if (!document.hidden && !fixed) t += dt;
      draw();
      if (done.current) return;
      if (gather < 0 && t >= DURATION && !fixed) { finish(); return; }
      raf = requestAnimationFrame(tick);
    };
    draw();
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); cleanup(); };
    // The entrance runs once per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={`qw-entrance ${reduced ? 'qw-entrance--reduced' : ''}`} data-entrance>
      <h1 className="sr-only">Entering your reading nook</h1>
      <div ref={root} className="qw-entrance__hall" aria-hidden="true">
        <div className="qw-entrance__stage" ref={stage}>
          <div className="qw-entrance__frame">
            <img className="qw-entrance__art" src="/art/entrance-closed.webp"
              srcSet="/art/entrance-closed-960.webp 960w, /art/entrance-closed.webp 1672w" sizes="100vw" alt="" />
            {!reduced && <div className="qw-entrance__portal" ref={portal}><span /><span /><span /></div>}
            {!reduced && (
              <div className="qw-entrance__doors">
                <div className="qw-entrance__leaf qw-entrance__leaf--left" ref={left} />
                <div className="qw-entrance__leaf qw-entrance__leaf--right" ref={right} />
              </div>
            )}
            <div className="qw-entrance__vignette" />
            {!reduced && <div className="qw-entrance__spill" ref={spill} />}
            <div className="qw-entrance__light" ref={light} />
            {!reduced && (
              <div className="qw-entrance__magic" ref={magic}>
                <svg className="qw-entrance__trace" viewBox="0 0 100 100" preserveAspectRatio="none">
                  <g ref={trace}>
                    <path pathLength={1} d="M0.5 100 L0.5 14 Q0.5 0.5 50 0.5" />
                    <path pathLength={1} d="M99.5 100 L99.5 14 Q99.5 0.5 50 0.5" />
                  </g>
                </svg>
                <span className="qw-entrance__seam" />
                {MOTES.map((m, i) => (
                  <span key={i} className="qw-entrance__mote" style={{ left: `${m.left}%`, width: m.size, height: m.size, animationDelay: `${m.delay}s`, animationDuration: `${m.dur}s`, ['--drift' as string]: `${m.drift}px` }} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      {!reduced && <div className="qw-entrance__flash" ref={flash} aria-hidden="true" />}
      {/* Once you're seated the entrance's own words and Skip step aside, so they never sit over the room's controls. */}
      <p ref={captionEl} className={`qw-entrance__caption ${seatedNow ? 'qw-entrance__chrome--gone' : ''}`} aria-live="polite">{reduced ? 'The door opens onto lamplight…' : caption}</p>
      <button ref={skipRef} type="button" className={`qw-btn qw-btn--quiet qw-entrance__skip ${seatedNow ? 'qw-entrance__chrome--gone' : ''}`} aria-keyshortcuts="Escape S" tabIndex={seatedNow ? -1 : undefined}>
        Skip <span className="sr-only">entrance animation</span>
      </button>
    </div>
  );
}
