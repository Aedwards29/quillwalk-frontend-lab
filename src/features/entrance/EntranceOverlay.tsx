import { useEffect, useRef, useState } from 'react';
import { DURATION, frameAt } from './shots';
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
 * The entrance, played over the live room (REA_CINEMATIC_STORYTELLING §2): the hall's doors open onto
 * the nook itself, the camera pushes through the doorway, walks on to the desk and sits. There is no
 * separate picture of the room and no cut: the hall is a layer with the doorway cut out, the room
 * behind it is the real scene, and the same camera carries on once you're seated.
 *
 * One clock (paused while the tab is hidden) drives the shots in shots.ts. Skip with the button, Esc
 * or S. Reduced motion shows the room at once with a short fade.
 */
export function EntranceOverlay({ intro, roomWrap, roomLoad, reduced, onSeated, onDone }: {
  intro: React.MutableRefObject<IntroPose>;
  roomLoad?: React.MutableRefObject<RoomLoad>;
  roomWrap: React.RefObject<HTMLDivElement | null>;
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
  const doorway = useRef<HTMLDivElement>(null);
  const left = useRef<HTMLDivElement>(null);
  const right = useRef<HTMLDivElement>(null);
  const light = useRef<HTMLDivElement>(null);
  const skipRef = useRef<HTMLButtonElement>(null);
  const done = useRef(false);

  useEffect(() => {
    document.title = 'Quillwalk · Entering';
    skipRef.current?.focus();
    const wrap = roomWrap.current;
    const resetRoom = () => {
      if (wrap) { wrap.style.transform = ''; wrap.style.clipPath = ''; }
      intro.current = { walk: 0, stand: 0, active: false };
    };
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
    let startScale = 0;
    const draw = () => {
      if (done.current) return;
      const f = frameAt(t);
      const load = roomLoad?.current;
      const p = gather >= 0 ? Math.min(load?.wait ? load.progress : 1, gather / MIN_GATHER_S) : 1;
      if (trace.current) trace.current.style.setProperty('--p', String(p));
      if (magic.current) magic.current.style.opacity = String(Math.max(0, 1 - f.doors * 1.6));
      if (stage.current) stage.current.style.transform = `translate(${f.panX}%, ${f.panY}%) scale(${f.scale})`;
      if (left.current) left.current.style.transform = `rotateY(${f.doors * 80}deg)`;
      if (right.current) right.current.style.transform = `rotateY(${-f.doors * 80}deg)`;
      if (light.current) { light.current.style.opacity = String(f.light); light.current.style.setProperty('--seam', String(1 + f.doors * 9)); }
      // The hall slips away only once the doorway (arch included) is past every edge of the screen.
      const dr = doorway.current?.getBoundingClientRect();
      let past = 0;
      if (dr && dr.width > 0) {
        const W = window.innerWidth, H = window.innerHeight;
        const over = Math.min(-dr.left / W, (dr.right - W) / W, -(dr.top + dr.height * 0.15) / H, (dr.bottom - H) / H);
        past = Math.max(0, Math.min(1, (over - 0.12) / 0.3));
      }
      if (root.current) root.current.style.opacity = String(Math.min(f.hall, 1 - past));
      intro.current = { walk: f.walk, stand: f.stand, active: true };
      // The room sits behind the doorway: scaled so it just fills the opening, growing with the push
      // (a little slower than the hall, as it is further away) until it fills the screen.
      const d = doorway.current?.getBoundingClientRect();
      if (wrap && d && d.width > 0) {
        const W = window.innerWidth, H = window.innerHeight;
        const fit = Math.max(d.width / W, d.height / H);
        if (!startScale) startScale = fit;
        const s = Math.min(1, fit * Math.pow(fit / startScale, -0.18));
        const k = s >= 1 ? 0 : (1 - s) / Math.max(1e-3, 1 - startScale);
        const dx = (d.left + d.width / 2 - W / 2) * k, dy = (d.top + d.height / 2 - H / 2) * k;
        wrap.style.transformOrigin = '50% 50%';
        wrap.style.transform = s >= 1 ? '' : `translate(${dx}px, ${dy}px) scale(${s})`;
      }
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
            <div className="qw-entrance__doorway" ref={doorway} />
            <img className="qw-entrance__art" src="/art/entrance-hall.webp"
              srcSet="/art/entrance-hall-960.webp 960w, /art/entrance-hall.webp 1672w" sizes="100vw" alt="" />
            <div className="qw-entrance__light" ref={light} />
            {!reduced && (
              <div className="qw-entrance__magic" ref={magic}>
                <svg className="qw-entrance__trace" viewBox="0 0 100 100" preserveAspectRatio="none">
                  <g ref={trace}>
                    <path pathLength={1} d="M0.5 100 L0.5 14 Q0.5 0.5 50 0.5" />
                    <path pathLength={1} d="M99.5 100 L99.5 14 Q99.5 0.5 50 0.5" />
                  </g>
                </svg>
                <span className="qw-entrance__sigil" style={{ left: '25%' }} />
                <span className="qw-entrance__sigil" style={{ left: '75%' }} />
                <span className="qw-entrance__seam" />
                {MOTES.map((m, i) => (
                  <span key={i} className="qw-entrance__mote" style={{ left: `${m.left}%`, width: m.size, height: m.size, animationDelay: `${m.delay}s`, animationDuration: `${m.dur}s`, ['--drift' as string]: `${m.drift}px` }} />
                ))}
              </div>
            )}
            {!reduced && (
              <div className="qw-entrance__doors">
                <div className="qw-entrance__leaf qw-entrance__leaf--left" ref={left} />
                <div className="qw-entrance__leaf qw-entrance__leaf--right" ref={right} />
              </div>
            )}
          </div>
        </div>
      </div>
      {/* Once you're seated the entrance's own words and Skip step aside, so they never sit over the room's controls. */}
      <p className={`qw-entrance__caption ${seatedNow ? 'qw-entrance__chrome--gone' : ''}`} aria-live="polite">{reduced ? 'The door opens onto lamplight…' : caption}</p>
      <button ref={skipRef} type="button" className={`qw-btn qw-btn--quiet qw-entrance__skip ${seatedNow ? 'qw-entrance__chrome--gone' : ''}`} aria-keyshortcuts="Escape S" tabIndex={seatedNow ? -1 : undefined}>
        Skip <span className="sr-only">entrance animation</span>
      </button>
    </div>
  );
}
