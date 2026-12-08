import { useEffect, useRef, useState } from 'react';
import { DURATION, frameAt } from './shots';
import './entrance.css';

/** What the entrance drives in the room underneath: the room camera's walk and its seat. */
export interface IntroPose { walk: number; stand: number; active: boolean }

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
export function EntranceOverlay({ intro, roomWrap, reduced, onSeated, onDone }: {
  intro: React.MutableRefObject<IntroPose>;
  roomWrap: React.RefObject<HTMLDivElement | null>;
  reduced: boolean;
  onSeated: () => void;
  onDone: () => void;
}) {
  const [caption, setCaption] = useState(() => frameAt(0).caption);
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
    const watchdog = window.setTimeout(finish, WATCHDOG_MS);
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
    if (fixed) window.clearTimeout(watchdog);
    let last = performance.now(); let raf = 0; let lastCaption = ''; let seatedSent = false;
    let startScale = 0;
    const draw = () => {
      if (done.current) return;
      const f = frameAt(t);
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
      if (f.caption !== lastCaption) { lastCaption = f.caption; setCaption(f.caption); }
      if (f.seated > 0 && !seatedSent) { seatedSent = true; onSeated(); }
    };
    const tick = (now: number) => {
      // One clock, advanced only while visible. Slow frames still advance it (up to a quarter second
      // each), so a slow device sees a choppier entrance, never a longer one.
      const dt = Math.min(0.25, (now - last) / 1000); last = now;
      if (!document.hidden && !fixed) t += dt;
      draw();
      if (done.current) return;
      if (t >= DURATION && !fixed) { finish(); return; }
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
              <div className="qw-entrance__doors">
                <div className="qw-entrance__leaf qw-entrance__leaf--left" ref={left} />
                <div className="qw-entrance__leaf qw-entrance__leaf--right" ref={right} />
              </div>
            )}
          </div>
        </div>
      </div>
      <p className="qw-entrance__caption" aria-live="polite">{reduced ? 'The door opens onto lamplight…' : caption}</p>
      <button ref={skipRef} type="button" className="qw-btn qw-btn--quiet qw-entrance__skip" aria-keyshortcuts="Escape S">
        Skip <span className="sr-only">entrance animation</span><span aria-hidden="true">→</span>
      </button>
    </div>
  );
}
