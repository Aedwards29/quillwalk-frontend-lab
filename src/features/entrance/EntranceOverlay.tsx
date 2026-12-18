import { useEffect, useRef, useState } from 'react';
import { ROOM_CHOICES } from '../sanctuary/rooms';
import { usePreferences } from '../../state/preferences';
import { STAND_UP, WALK_BACK } from './shots';
import './entrance.css';
import { translate, useT } from '../../i18n';

/** What the entrance drives in the room underneath: the room camera's walk and its seat. */
export interface IntroPose { walk: number; stand: number; active: boolean }
/** The room's loading, reported by the room: the shelves stay shut (the wall waits) until it's done. */
export interface RoomLoad { progress: number; done: boolean; wait: boolean }

/** 4K (about 15 MB, H.264 only) where the screen really shows that many pixels; 1080p everywhere else. */
const wantsFourK = () => window.innerWidth * (window.devicePixelRatio || 1) >= 2600;
const TRAVEL_MP4 = '/art/portal/travel.mp4';
const TRAVEL_MP4_4K = '/art/portal/travel-4k.mp4';
const TRAVEL_WEBM = '/art/portal/travel.webm';
/** The first format this browser plays (some open-source builds have no H.264), or none. */
function travelSrc(): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const el = document.createElement('video');
  if (el.canPlayType('video/mp4; codecs="avc1.64001F"')) return wantsFourK() ? TRAVEL_MP4_4K : TRAVEL_MP4;
  if (el.canPlayType('video/webm; codecs="vp9"')) return TRAVEL_WEBM;
  return undefined;
}
const WALL_SRC = '/art/portal/bookshelf-full.webp';
/** The wall waits at least this long, so the door never flickers open on a fast connection... */
const MIN_GATHER_S = 0.5;
/** ...and never longer than this: the reader is never kept waiting at the shelves. */
const MAX_GATHER_S = 9;
/** The corridor opens out here (seconds into the travel): the little doors are in view and travel rests. */
export const CHOOSE_AT = 4.8;
/** The light grows from here to the end of the travel, then the room clears in. */
const FLOOD_FROM = 8.6;
const ARRIVE_S = 1.6;

const arrive = (u: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, u)), 3);
type Phase = 'gather' | 'travel' | 'choose' | 'onward' | 'arrive';

/**
 * The entrance (REA_CINEMATIC_STORYTELLING §2), over the live room. It begins on the landing page's own
 * bookshelf wall (the same art), so entering is one continuous move: the carved doors part and you travel
 * down a corridor of shelves. The way rests where the little doors to other worlds line the shelves, and you
 * choose one (only the Timeless Nook can be chosen at launch; the others say "Coming soon"). Continue, and
 * the light at the end of the corridor floods in and clears with you seated in the chosen room.
 *
 * Skip with the button, Esc or S. Reduced motion shows the choice over the still wall and goes straight in.
 */
export function EntranceOverlay({ intro, roomLoad, reduced, onSeated, onDone }: {
  intro: React.MutableRefObject<IntroPose>;
  roomLoad?: React.MutableRefObject<RoomLoad>;
  reduced: boolean;
  onSeated: () => void;
  onDone: () => void;
}) {
  const [phase, setPhase] = useState<Phase>(reduced ? 'choose' : 'gather');
  // (If no video format plays, the wall stays and the choice is offered over it.)
  const [seatedNow, setSeatedNow] = useState(false);
  const [videoOn, setVideoOn] = useState(false);
  const [src] = useState(travelSrc);
  const roomId = usePreferences((s) => s.roomId);
  const setRoomId = usePreferences((s) => s.setRoomId);
  const video = useRef<HTMLVideoElement>(null);
  const flash = useRef<HTMLDivElement>(null);
  const hall = useRef<HTMLDivElement>(null);
  const skipRef = useRef<HTMLButtonElement>(null);
  const continueRef = useRef<HTMLButtonElement>(null);
  const phaseRef = useRef<Phase>(phase);
  const done = useRef(false);
  const videoOn_ = useRef(false);
  const continueRef2 = useRef<() => void>(() => {});
  const go = (p: Phase) => { phaseRef.current = p; setPhase(p); };

  useEffect(() => {
    document.title = `Quillwalk · ${translate('Choose a world')}`;
    skipRef.current?.focus();
    intro.current = { walk: WALK_BACK, stand: STAND_UP, active: true };
    const finish = () => {
      if (done.current) return;
      done.current = true;
      intro.current = { walk: 0, stand: 0, active: false };
      onSeated();
      onDone();
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' || e.key.toLowerCase() === 's') { e.preventDefault(); finish(); } };
    window.addEventListener('keydown', onKey);
    const skipBtn = skipRef.current;
    skipBtn?.addEventListener('click', finish);
    let raf = 0;
    const cleanup = () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', onKey); skipBtn?.removeEventListener('click', finish); };
    if (reduced) { continueRef2.current = finish; return cleanup; }

    const v = video.current;
    let gather = 0; let last = performance.now(); let arriveT = 0; let seatedSent = false;
    const setFlash = (o: number) => { if (flash.current) flash.current.style.opacity = String(o); };
    // The video can't play (blocked, missing or too slow): the wall stays and the choice is offered over it.
    const noVideo = () => { if (phaseRef.current === 'gather') go('choose'); };
    v?.addEventListener('error', noVideo);
    continueRef2.current = () => {
      if (phaseRef.current !== 'choose') return;
      if (!v || v.error || !videoOn_.current) { go('arrive'); arriveT = 0; return; }
      go('onward');
      void v.play().catch(() => { go('arrive'); arriveT = 0; });
    };
    const tick = (now: number) => {
      if (done.current) return;
      const dt = Math.min(0.25, (now - last) / 1000); last = now;
      const p = phaseRef.current;
      if (p === 'gather') {
        if (!document.hidden) gather += dt;
        const load = roomLoad?.current;
        const roomReady = !load || !load.wait || load.done;
        const videoReady = !v || v.readyState >= 3;
        if ((roomReady && videoReady && gather >= MIN_GATHER_S) || gather >= MAX_GATHER_S) {
          if (v && v.readyState >= 2) {
            videoOn_.current = true; setVideoOn(true); go('travel');
            void v.play().catch(() => { videoOn_.current = false; setVideoOn(false); go('choose'); });
          } else go('choose');
        }
      } else if (p === 'travel' && v && v.currentTime >= CHOOSE_AT) {
        v.pause(); go('choose');
      } else if (p === 'onward' && v) {
        const flood = Math.min(1, Math.max(0, (v.currentTime - FLOOD_FROM) / Math.max(0.1, (v.duration || 10) - FLOOD_FROM)));
        setFlash(flood * flood);
        if (v.ended || v.currentTime >= (v.duration || 10) - 0.05) { setFlash(1); arriveT = 0; go('arrive'); }
      } else if (p === 'arrive') {
        if (!seatedSent) { seatedSent = true; setSeatedNow(true); onSeated(); }
        if (!document.hidden) arriveT += dt;
        const u = arriveT / ARRIVE_S;
        const a = arrive(u);
        intro.current = { walk: WALK_BACK * (1 - a), stand: STAND_UP * (1 - u * u * (3 - 2 * Math.min(1, u))), active: true };
        // The light clears; if there was no travel, the wall itself dissolves into the room.
        setFlash(videoOn_.current ? 1 - Math.min(1, u) : 0);
        if (!videoOn_.current && hall.current) hall.current.style.opacity = String(1 - Math.min(1, u));
        if (u >= 1) { finish(); return; }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cleanup(); v?.removeEventListener('error', noVideo); };
    // The entrance runs once per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  

  useEffect(() => { if (phase === 'choose') continueRef.current?.focus(); }, [phase]);

  const t = useT();
  const caption = phase === 'gather' ? t('The shelves are stirring…')
    : phase === 'travel' ? t('Through the shelves…')
    : phase === 'choose' ? t('Choose a world.')
    : t('Your chair is waiting.');
  const showChoice = phase === 'choose';
  const chosen = ROOM_CHOICES.find((r) => r.id === roomId && r.available) ?? ROOM_CHOICES[0]!;

  return (
    <div className={`qw-entrance ${reduced ? 'qw-entrance--reduced' : ''}`} data-entrance data-phase={phase}>
      <h1 className="sr-only">{t('Choose a world to enter')}</h1>
      <div ref={hall} className="qw-entrance__hall" aria-hidden="true">
        {/* The landing page's own wall, framed exactly as it is there, so pressing Enter changes nothing on screen. */}
        <img className={`qw-entrance__wall ${videoOn ? 'qw-entrance__wall--gone' : ''}`} src={WALL_SRC}
          srcSet={`/art/portal/bookshelf-1280.webp 1280w, /art/portal/bookshelf-1920.webp 1920w, ${WALL_SRC} 5760w`} sizes="100vw" alt="" />
        {!reduced && src && (
          <video ref={video} className={`qw-entrance__video ${videoOn ? 'qw-entrance__video--on' : ''} ${phase === 'choose' ? 'qw-entrance__video--rest' : ''}`}
            src={src} muted playsInline preload="auto" tabIndex={-1} />
        )}
        <div className="qw-entrance__vignette" />
        {!reduced && <div ref={flash} className="qw-entrance__flash" />}
      </div>

      <p className={`qw-entrance__caption ${seatedNow ? 'qw-entrance__chrome--gone' : ''}`} aria-live="polite">{caption}</p>

      {showChoice && (
        <section className="qw-entrance__choice" aria-labelledby="choose-title">
          <h2 id="choose-title" className="qw-entrance__choice-title">{t('Which world will you enter?')}</h2>
          <ul className="qw-entrance__doors" role="list">
            {ROOM_CHOICES.map((r) => (
              <li key={r.id}>
                <button type="button" className="qw-entrance__door" aria-pressed={r.available && r.id === chosen.id} disabled={!r.available}
                  aria-describedby={`door-${r.id}-note`} onClick={() => setRoomId(r.id)}>
                  <span className="qw-entrance__door-img" aria-hidden="true"><img src={r.door} alt="" loading="lazy" decoding="async" /></span>
                  <span className="qw-entrance__door-name">{t(r.displayName)}</span>
                  <span id={`door-${r.id}-note`} className="qw-entrance__door-note">{r.available ? t(r.blurb) : t('Coming soon')}</span>
                </button>
              </li>
            ))}
          </ul>
          <button ref={continueRef} type="button" className="qw-btn qw-btn--ember qw-entrance__go" onClick={() => continueRef2.current()}>
            {t('Continue to {place}', { place: t(chosen.displayName) })}
          </button>
        </section>
      )}

      <button ref={skipRef} type="button" className={`qw-btn qw-btn--quiet qw-entrance__skip ${seatedNow ? 'qw-entrance__chrome--gone' : ''}`} aria-keyshortcuts="Escape S" tabIndex={seatedNow ? -1 : undefined}>
        {t('Skip')} <span className="sr-only">{t('entrance animation')}</span>
      </button>
    </div>
  );
}
