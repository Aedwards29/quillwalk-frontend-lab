import { Component, Suspense, lazy, useEffect, useRef, useState, type ReactNode } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { Wordmark } from '../../design-system/Wordmark';
import { RoomBackdrop } from '../../design-system/RoomBackdrop';
import { useSession } from '../../state/session';
import { usePreferences, prefersReducedMotion } from '../../state/preferences';
import { useEnvironment } from '../../state/environment';
import { useNook } from '../../state/nook';
import { useShelf } from '../../state/shelf';
import { ShelfCard, ShelfMorph, ShelfReturn, focusShelfBook } from './shelf/ShelfOverlay';
import { audio } from '../audio/audioController';
import { type HotspotId } from './rooms';
import { DEFAULT_THEME } from '../../themes';
import { MenuFrame } from '../../themes/MenuFrame';
import { hasWebGL } from './webgl';
import { EntranceOverlay, type IntroPose, type RoomLoad } from '../entrance/EntranceOverlay';
import { BookshelfPanel, ComfortPanel, DeskPanel, JournalPanel, GramophonePanel, MantelPanel, WindowPanel } from './panels';

const NookScene = lazy(() => import('./scene/NookScene'));
const PaintedNook = lazy(() => import('./painted/PaintedNook'));
const LayeredNook = lazy(() => import('./layered/LayeredNook'));
// The layered room (real depth and 3D objects) is in progress; preview it with ?room=layered.
/** While the room's code loads: the room's own plate, so nothing from another room flashes up. */
function LayeredPlaceholder() {
  return <img src="/art/room/room-shell-2560.webp" alt="" aria-hidden="true" className="fixed inset-0 h-full w-full object-cover" />;
}
const layeredPreview = () => new URLSearchParams(window.location.search).get('room') === 'layered';
const JournalBook = lazy(() => import('../journal/JournalBook'));
const theme = DEFAULT_THEME;
const room = theme.room;

const PANELS: Record<HotspotId, { title: string; body: () => ReactNode }> = {
  bookshelf: { title: 'The bookshelf', body: () => <BookshelfPanel /> },
  desk: { title: 'Your desk', body: () => <DeskPanel /> },
  mantel: { title: 'Keepsakes of your journeys', body: () => <MantelPanel /> },
  window: { title: 'At the window', body: () => <WindowPanel /> },
  gramophone: { title: 'The gramophone', body: () => <GramophonePanel /> },
  journal: { title: 'Your journal', body: () => <JournalPanel /> },
  settings: { title: 'Comfort settings', body: () => <ComfortPanel /> },
};

/** If the 3D scene throws (driver issue, lost context), fall back to the illustrated room. */
class SceneBoundary extends Component<{ onError(): void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export function NookPage({ entering = false }: { entering?: boolean }) {
  const navigate = useNavigate();
  // The entrance plays over this same page (the /enter route renders it with `entering`), so the
  // room you walk into is the room you sit in: no second picture of it, and no reload at the seat.
  const intro = useRef<IntroPose>({ walk: 0, stand: 0, active: false });
  // How far the room has loaded; the entrance waits on the closed doors until it's done (layered room only).
  const roomLoad = useRef<RoomLoad>({ progress: 0, done: false, wait: true });
  const roomWrap = useRef<HTMLDivElement>(null);
  const [seated, setSeated] = useState(!entering);
  const markEntered = usePreferences((s) => s.markEntered);
  const { reader, signOut } = useSession();
  const { motion, soundEnabled } = usePreferences();
  const roomMode = useEnvironment((s) => s.room);
  const { view, panel, hovered, focus, back, setHovered } = useNook();
  const reduced = prefersReducedMotion(motion);
  const [sceneFailed, setSceneFailed] = useState(false);
  const [slow, setSlow] = useState(false);
  const panelHeading = useRef<HTMLHeadingElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const ready = useRef(false);
  const [layeredFailed, setLayeredFailed] = useState(false);
  const layered = (roomMode === 'layered' || layeredPreview()) && !layeredFailed && hasWebGL();
  useEffect(() => { roomLoad.current.wait = layered; }, [layered]);
  const use3d = roomMode === '3d' && !layered && !sceneFailed && hasWebGL();
  const [paintedFailed, setPaintedFailed] = useState(false);
  // The journal opens as a real book first; "Read as a list" shows the panel underneath.
  const [bookOpen, setBookOpen] = useState(false);
  useEffect(() => { setBookOpen(panel === 'journal' && hasWebGL()); }, [panel]);
  useEffect(() => {
    const on = () => setBookOpen(true);
    window.addEventListener('qw:journal-book', on);
    return () => window.removeEventListener('qw:journal-book', on);
  }, []);
  // The how-to-look hint fades once you've looked around for the first time.
  const [explored, setExplored] = useState(false);
  useEffect(() => {
    const on = () => setExplored(true);
    window.addEventListener('qw:explored', on);
    return () => window.removeEventListener('qw:explored', on);
  }, []);
  // The illustrated room comes alive (look around, fire, window, globe, curtains, lamps) wherever WebGL works.
  const painted = !use3d && !layered && !paintedFailed && hasWebGL();
  const [coarse] = useState(() => window.matchMedia('(pointer: coarse)').matches);
  const location = useLocation();
  const pulled = useShelf((s) => s.pulled);
  const lastPulled = useRef<string | null>(null);
  const lastDecor = useRef(false);
  const [returning, setReturning] = useState<string | null>(() => (location.state as { returnBook?: string } | null)?.returnBook ?? null);

  // Coming back from a book: go to the shelf, play the page back into its slot, then focus that book.
  useEffect(() => {
    if (!returning) return;
    navigate('/nook', { replace: true, state: null });
    focus('bookshelf');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // After "Put it back", focus returns to the book's link in the Bookshelf panel.
  useEffect(() => {
    if (pulled?.kind === 'work') lastPulled.current = pulled.work.id;
    else if (pulled?.kind === 'decor') lastDecor.current = true;
    else if (lastPulled.current) { focusShelfBook(lastPulled.current); lastPulled.current = null; }
    else if (lastDecor.current) { lastDecor.current = false; requestAnimationFrame(() => panelHeading.current?.focus()); }
  }, [pulled]);

  useEffect(() => { if (!entering) document.title = `Quillwalk · ${room.displayName}`; }, [entering]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const shelf = useShelf.getState();
      if (shelf.pulled) { e.preventDefault(); shelf.putBack(); return; }
      if (useNook.getState().panel) { e.preventDefault(); back(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [back]);
  useEffect(() => {
    if (panel) panelHeading.current?.focus();
    else returnFocus.current?.focus();
  }, [panel]);
  // Leaving the shelf (or the panel) puts any pulled book back at once.
  useEffect(() => { if (panel !== 'bookshelf') useShelf.getState().reset(); }, [panel]);
  useEffect(() => { if (!use3d) return; const t = window.setTimeout(() => { if (!ready.current) setSlow(true); }, 8000); return () => window.clearTimeout(t); }, [use3d]);
  // Reset the room view when leaving the page.
  useEffect(() => () => useNook.getState().back(), []);

  if (!reader) return <Navigate to="/" replace />;

  const open = (id: HotspotId, el: HTMLElement) => { returnFocus.current = el; focus(id); };
  const current = panel ? PANELS[panel] : null;
  const toggleSound = async () => {
    const p = usePreferences.getState();
    if (p.soundEnabled) { await audio.stop(); p.setSoundEnabled(false); }
    else { focus('gramophone'); }
  };

  return (
    <>
      {use3d ? (
        <>
          <RoomBackdrop art="nook" dim />
          <SceneBoundary onError={() => setSceneFailed(true)}>
            <Suspense fallback={<p className="fixed inset-x-0 top-1/2 z-10 text-center font-display text-parchment-dim italic">Lighting the lamps&hellip;</p>}>
              <div className="fixed inset-0 z-0" onPointerDown={() => setSlow(false)}>
                <NookScene reducedMotion={reduced} onReady={() => { ready.current = true; setSlow(false); }} />
              </div>
            </Suspense>
          </SceneBoundary>
        </>
      ) : layered ? (
        <div ref={roomWrap} className="fixed inset-0 z-0">
          <SceneBoundary onError={() => setLayeredFailed(true)}>
            <Suspense fallback={<LayeredPlaceholder />}>
              <LayeredNook reduced={reduced} intro={intro} onLoaded={(p, done) => { roomLoad.current.progress = p; roomLoad.current.done = done; }} onOpen={(id) => focus(id)} onJournal={() => focus('journal')} />
            </Suspense>
          </SceneBoundary>
        </div>
      ) : (
        <>
          <RoomBackdrop art="nook" dim={!painted} />
          {painted && <SceneBoundary onError={() => setPaintedFailed(true)}><Suspense fallback={null}><PaintedNook reduced={reduced} onOpen={(id) => focus(id)} onJournal={() => focus('journal')} onGiveUp={() => setPaintedFailed(true)} /></Suspense></SceneBoundary>}
        </>
      )}

      {entering && (
        <EntranceOverlay intro={intro} roomWrap={roomWrap} roomLoad={roomLoad} reduced={reduced} onSeated={() => setSeated(true)}
          onDone={() => { markEntered(); navigate('/nook', { replace: true }); }} />
      )}
      <div className={`pointer-events-none relative z-10 flex min-h-dvh flex-col transition-opacity duration-700 ${seated ? '' : 'opacity-0'}`} inert={!seated}>
        <a href="#books" className="skip-link pointer-events-auto" onClick={(e) => { e.preventDefault(); open('bookshelf', e.currentTarget); focusShelfBook(); }}>Go straight to my books</a>
        <header className="pointer-events-auto flex items-center justify-between gap-2 bg-gradient-to-b from-night/85 via-night/40 to-transparent px-3 pb-6 pt-2 sm:px-6 sm:pt-3">
          <Wordmark compact className="h-auto w-32 drop-shadow-[0_2px_8px_rgb(0_0_0/0.7)] sm:w-40" />
          {/* One small brass-edged bar, so the controls read as controls against the busy ceiling. */}
          <div className="qw-topbar">
            <button type="button" className="qw-topbar__btn" aria-pressed={soundEnabled} onClick={() => void toggleSound()}>
              <span className="qw-topbar__dot" aria-hidden="true" />
              {soundEnabled ? 'Sound on' : 'Sound off'}
            </button>
            <button type="button" className="qw-topbar__btn" aria-pressed={panel === 'settings'} onClick={(e) => (panel === 'settings' ? back() : open('settings', e.currentTarget))}>Comfort</button>
            <button type="button" className="qw-topbar__btn" onClick={() => { void audio.stop(); void signOut(); navigate('/'); }}>Leave</button>
          </div>
        </header>

        <main id="main" className="flex flex-1 flex-col">
          <h1 className="sr-only">{room.displayName}</h1>
          <p className="sr-only">{room.summary} Use the room menu below to visit each part of the room.</p>
          {!use3d && !painted && !layered && (
            <div className="pointer-events-auto mx-auto mt-10 max-w-xl px-5 text-center">
              <p className="font-display text-3xl">{room.displayName}</p>
              <p className="mt-3 text-parchment-dim">{room.summary}</p>
              <p className="mt-2 text-xs text-parchment-dim/80">
                {sceneFailed ? 'The 3D room couldn’t start on this device, so you’re in the illustrated room.' : hasWebGL() ? 'Illustrated room (chosen in Comfort settings).' : 'This browser can’t show the 3D room, so you’re in the illustrated room.'}
              </p>
            </div>
          )}
          {use3d && slow && (
            <p role="status" className="pointer-events-auto mx-auto mt-6 rounded-md bg-night/80 px-4 py-2 text-sm">
              The room is taking a while.{' '}
              <button type="button" className="underline" onClick={() => useEnvironment.getState().setRoom('illustrated')}>Use the illustrated room</button>
            </p>
          )}

          <div className="flex-1" />

          {current && (
            <section
              id={panel === 'bookshelf' ? 'books' : undefined}
              aria-labelledby="nook-panel-title"
              className="pointer-events-auto mx-3 mb-3 flex max-h-[60dvh] flex-col sm:absolute sm:right-6 sm:top-20 sm:mx-0 sm:mb-0 sm:w-[30rem] sm:max-h-[calc(100dvh-9rem)] 2xl:w-[34rem]"
            >
              <MenuFrame pack={theme} kind={theme.frames[panel ?? 'settings']}>
              {pulled && panel === 'bookshelf' ? <ShelfCard /> : (
                <>
                  <div className="qw-panel-head">
                    <h2 id="nook-panel-title" ref={panelHeading} tabIndex={-1} className="min-w-0 text-2xl">{current.title}</h2>
                    {view.kind === 'focus' ? (
                      // Narrow frames show "My chair"; the name stays "Return to my chair" everywhere.
                      <button type="button" className="qw-panel-close" aria-label="Return to my chair" onClick={back}>
                        <span aria-hidden="true" className="qw-panel-close__arrow">&larr;</span>
                        <span className="qw-panel-close__long">Return to my chair</span>
                        <span className="qw-panel-close__short">My chair</span>
                      </button>
                    ) : (
                      <button type="button" className="qw-panel-close" onClick={back}>
                        <span aria-hidden="true" className="qw-panel-close__arrow">&times;</span>Close
                      </button>
                    )}
                  </div>
                  <div className="mt-3">{current.body()}</div>
                </>
              )}
              </MenuFrame>
            </section>
          )}

          <nav aria-label="Room" className="pointer-events-auto bg-gradient-to-t from-night/90 to-transparent px-3 pb-4 pt-6">
            <h2 className="sr-only">Room menu</h2>
            <ul className="mx-auto flex max-w-4xl flex-wrap justify-center gap-2 pb-1">
              {room.hotspots.filter((h) => h.id !== 'settings').map((h) => {
                const active = view.kind === 'focus' && view.hotspot === h.id;
                return (
                  <li key={h.id}>
                    <button
                      type="button" aria-pressed={active} aria-describedby={`hs-${h.id}`}
                      onClick={(e) => (active ? back() : open(h.id, e.currentTarget))}
                      onMouseEnter={() => setHovered(h.id)} onMouseLeave={() => setHovered(null)}
                      onFocus={() => setHovered(h.id)} onBlur={() => setHovered(null)}
                      className={`min-h-11 whitespace-nowrap rounded-full border px-4 font-display text-base transition-colors ${active ? 'border-ember bg-ember text-night' : hovered === h.id ? 'border-ember bg-night/80 text-ember-bright' : 'border-ember-dim/50 bg-night/70 text-parchment'}`}
                    >
                      {h.label}
                    </button>
                    <span id={`hs-${h.id}`} className="sr-only">{h.description}</span>
                  </li>
                );
              })}
            </ul>
            {(use3d || painted) && view.kind === 'seated' && !panel && (
              <p className={`mt-2 text-center text-xs text-parchment-dim/80 transition-opacity duration-1000 ${painted && explored ? 'opacity-0' : 'opacity-100'}`}>
                {painted
                  ? (coarse ? 'Swipe or tilt to look around, pinch to lean in. Tap anything to visit it.' : 'Drag or use the arrow keys to look around, scroll to lean in. Choose a place to visit it.')
                  : coarse ? 'Swipe or tilt to look around. Tap anything to visit it.' : 'Drag or use the arrow keys to look around. Choose a place to visit it.'}
              </p>
            )}
          </nav>
        </main>
      </div>
      {use3d && <ShelfMorph reduced={reduced} />}
      {panel === 'journal' && bookOpen && (
        <Suspense fallback={null}>
          <JournalBook reduced={reduced} onClose={() => { setBookOpen(false); back(); }} onList={() => { setBookOpen(false); window.setTimeout(() => panelHeading.current?.focus(), 0); }} />
        </Suspense>
      )}
      {returning && (
        <ShelfReturn workId={returning} pose={room.hotspots.find((h) => h.id === 'bookshelf')!.pose!} animate={use3d && !reduced}
          onDone={() => { const id = returning; setReturning(null); focusShelfBook(id); }} />
      )}
    </>
  );
}
