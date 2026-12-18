import { Component, Suspense, lazy, useEffect, useRef, useState, type ReactNode } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { HeaderLogo } from '../../design-system/Wordmark';
import { RoomBackdrop } from '../../design-system/RoomBackdrop';
import { useSession } from '../../state/session';
import { usePreferences, prefersReducedMotion } from '../../state/preferences';
import { useNook } from '../../state/nook';
import { IconBack, IconClose, IconComfort, IconLeave, IconSound } from '../../design-system/icons';
import { audio } from '../audio/audioController';
import { type HotspotId } from './rooms';
import { msg, useT } from '../../i18n';
import { DEFAULT_THEME } from '../../themes';
import { MenuFrame } from '../../themes/MenuFrame';
import { hasWebGL } from './webgl';
import { EntranceOverlay, type IntroPose, type RoomLoad } from '../entrance/EntranceOverlay';
import { BookshelfPanel, ComfortPanel, DeskPanel, JournalPanel, GramophonePanel, MantelPanel, WindowPanel } from './panels';

const LayeredNook = lazy(() => import('./layered/LayeredNook'));
import { inRoomShelf } from './shelf/shelfRig';
const ShelfView = lazy(() => import('./shelf/ShelfView'));
/** While the room's code loads: the room's own plate, so nothing from another room flashes up. */
function LayeredPlaceholder() {
  return <img src="/art/room/room-shell-2560.webp" alt="" aria-hidden="true" className="fixed inset-0 h-full w-full object-cover" />;
}
const JournalBook = lazy(() => import('../journal/JournalBook'));
const theme = DEFAULT_THEME;
const room = theme.room;

const PANELS: Record<HotspotId, { title: string; body: () => ReactNode }> = {
  bookshelf: { title: msg('The bookshelf'), body: () => <BookshelfPanel /> },
  desk: { title: msg('Your desk'), body: () => <DeskPanel /> },
  mantel: { title: msg('Keepsakes of your journeys'), body: () => <MantelPanel /> },
  window: { title: msg('At the window'), body: () => <WindowPanel /> },
  gramophone: { title: msg('The gramophone'), body: () => <GramophonePanel /> },
  journal: { title: msg('Your journal'), body: () => <JournalPanel /> },
  settings: { title: msg('Comfort settings'), body: () => <ComfortPanel /> },
};

/** Focus a book's link (or the first one) in the Bookshelf panel once it has rendered. */
function focusShelfBook(workId?: string, tries = 60) {
  const el = document.querySelector<HTMLElement>(workId ? `[data-work-id="${CSS.escape(workId)}"]` : '[data-work-id]');
  if (el) { el.focus(); return; }
  if (tries > 0) requestAnimationFrame(() => focusShelfBook(workId, tries - 1));
}

/** If the room throws (driver issue, lost context), fall back to the still picture of it. */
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
  // How far the room has loaded; the entrance waits on the closed doors until it's done.
  const roomLoad = useRef<RoomLoad>({ progress: 0, done: false, wait: true });
  const roomWrap = useRef<HTMLDivElement>(null);
  const [seated, setSeated] = useState(!entering);
  const markEntered = usePreferences((s) => s.markEntered);
  const reader = useSession((s) => s.reader);
  const t = useT();
  const { motion, soundEnabled } = usePreferences();
  const { view, panel, hovered, focus, back, setHovered } = useNook();
  const reduced = prefersReducedMotion(motion);
  const panelHeading = useRef<HTMLHeadingElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const [roomFailed, setRoomFailed] = useState(false);
  const [webgl] = useState(hasWebGL);
  const live = webgl && !roomFailed;
  // The front-on shelf: mounted the first time the bookshelf opens, and gone again once the view has swung back.
  const [shelfMounted, setShelfMounted] = useState(false);
  const shelfOpen = live && panel === 'bookshelf';
  useEffect(() => { if (shelfOpen) setShelfMounted(true); }, [shelfOpen]);
  const shelfUp = shelfMounted && !inRoomShelf();
  useEffect(() => { roomLoad.current.wait = live; }, [live]);
  // The journal opens as a real book first; "Read as a list" shows the panel underneath.
  const [bookOpen, setBookOpen] = useState(false);
  useEffect(() => { setBookOpen(panel === 'journal' && webgl); }, [panel, webgl]);
  useEffect(() => {
    const on = () => setBookOpen(true);
    window.addEventListener('qw:journal-book', on);
    return () => window.removeEventListener('qw:journal-book', on);
  }, []);
  // The how-to-look hint fades once you've looked around (a drag, a scroll or an arrow key), or after a while.
  const [explored, setExplored] = useState(false);
  useEffect(() => {
    if (!seated || explored) return;
    const done = () => setExplored(true);
    const t = window.setTimeout(done, 12000);
    const onKey = (e: KeyboardEvent) => { if (e.key.startsWith('Arrow')) done(); };
    window.addEventListener('pointerdown', done); window.addEventListener('wheel', done, { passive: true }); window.addEventListener('keydown', onKey);
    return () => { window.clearTimeout(t); window.removeEventListener('pointerdown', done); window.removeEventListener('wheel', done); window.removeEventListener('keydown', onKey); };
  }, [seated, explored]);
  const [coarse] = useState(() => window.matchMedia('(pointer: coarse)').matches);
  const location = useLocation();

  // Coming back from a book: open the shelf and put focus back on that book.
  useEffect(() => {
    const returning = (location.state as { returnBook?: string } | null)?.returnBook;
    if (!returning) return;
    navigate('/nook', { replace: true, state: null });
    focus('bookshelf');
    focusShelfBook(returning);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { if (!entering) document.title = `Quillwalk · ${room.displayName}`; }, [entering]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (useNook.getState().panel) { e.preventDefault(); back(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [back]);
  useEffect(() => {
    if (panel) panelHeading.current?.focus();
    else returnFocus.current?.focus();
  }, [panel]);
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
  // Leaving keeps you signed in: the welcome page greets you and the nook is as you left it.
  const leave = () => { void audio.stop(); navigate('/'); };

  return (
    <>
      {live ? (
        <div ref={roomWrap} className="fixed inset-0 z-0">
          <SceneBoundary onError={() => setRoomFailed(true)}>
            <Suspense fallback={<LayeredPlaceholder />}>
              <LayeredNook reduced={reduced} paused={shelfUp} intro={intro} onLoaded={(p, done) => { roomLoad.current.progress = p; roomLoad.current.done = done; }} onOpen={(id) => focus(id)} onJournal={() => focus('journal')} />
            </Suspense>
          </SceneBoundary>
        </div>
      ) : (
        <RoomBackdrop art="nook" />
      )}

      {live && shelfMounted && (
        <SceneBoundary onError={() => setShelfMounted(false)}>
          <Suspense fallback={null}><ShelfView open={shelfOpen} reduced={reduced} onGone={() => setShelfMounted(false)} /></Suspense>
        </SceneBoundary>
      )}

      {entering && (
        <EntranceOverlay intro={intro} roomLoad={roomLoad} reduced={reduced} onSeated={() => setSeated(true)}
          onDone={() => { markEntered(); navigate('/nook', { replace: true }); }} />
      )}
      <div className={`pointer-events-none relative z-10 flex min-h-dvh flex-col transition-opacity duration-700 ${seated ? '' : 'opacity-0'}`} inert={!seated}>
        <a href="#books" className="skip-link pointer-events-auto" onClick={(e) => { e.preventDefault(); open('bookshelf', e.currentTarget); focusShelfBook(); }}>{t('Go straight to my books')}</a>
        <header className="qw-nookbar pointer-events-auto">
          <HeaderLogo />
          <div className="qw-topbar">
            <button type="button" className="qw-topbar__btn" aria-pressed={soundEnabled} onClick={() => void toggleSound()}>
              <IconSound on={soundEnabled} />
              <span>{soundEnabled ? t('Sound on') : t('Sound off')}</span>
            </button>
            <button type="button" className="qw-topbar__btn" aria-pressed={panel === 'settings'} onClick={(e) => (panel === 'settings' ? back() : open('settings', e.currentTarget))}>
              <IconComfort /><span>{t('Comfort')}</span>
            </button>
            <button type="button" className="qw-topbar__btn" onClick={leave}>
              <IconLeave /><span>{t('Leave')}</span>
            </button>
          </div>
        </header>

        <main id="main" className="flex flex-1 flex-col">
          <h1 className="sr-only">{t(room.displayName)}</h1>
          <p className="sr-only">{t(room.summary)} {t('Use the room menu below to visit each part of the room.')}</p>

          <div className="flex-1" />

          {current && (
            <section id={panel === 'bookshelf' ? 'books' : undefined} aria-labelledby="nook-panel-title" className="qw-nookpanel pointer-events-auto" data-panel={panel ?? undefined}>
              <MenuFrame pack={theme} kind={theme.frames[panel ?? 'settings']}>
                <div className="qw-panel-head">
                  <h2 id="nook-panel-title" ref={panelHeading} tabIndex={-1} className="min-w-0">{t(current.title)}</h2>
                  {view.kind === 'focus' ? (
                    <button type="button" className="qw-panel-close" aria-label={t('Return to my chair')} onClick={back}>
                      <IconBack size={16} /><span>{t('My chair')}</span>
                    </button>
                  ) : (
                    <button type="button" className="qw-panel-close" onClick={back}>
                      <IconClose size={16} /><span>{t('Close')}</span>
                    </button>
                  )}
                </div>
                <div className="mt-3">{current.body()}</div>
              </MenuFrame>
            </section>
          )}

          <nav aria-label={t('Room')} className="qw-roommenu pointer-events-auto">
            <h2 className="sr-only">{t('Room menu')}</h2>
            {!live && (
              <p className="qw-roommenu__note">
                {roomFailed ? t('The moving room couldn’t start on this device, so you’re seeing a picture of it.') : t('This browser can’t show the moving room, so you’re seeing a picture of it.')} {t('Every place still opens from here.')}
              </p>
            )}
            <ul className="qw-roommenu__list">
              {room.hotspots.filter((h) => h.id !== 'settings').map((h) => {
                const active = view.kind === 'focus' && view.hotspot === h.id;
                return (
                  <li key={h.id}>
                    <button
                      type="button" aria-pressed={active} aria-describedby={`hs-${h.id}`}
                      className="qw-roommenu__btn" data-hover={hovered === h.id || undefined}
                      onClick={(e) => (active ? back() : open(h.id, e.currentTarget))}
                      onMouseEnter={() => setHovered(h.id)} onMouseLeave={() => setHovered(null)}
                      onFocus={() => setHovered(h.id)} onBlur={() => setHovered(null)}
                    >
                      {t(h.label)}
                    </button>
                    <span id={`hs-${h.id}`} className="sr-only">{t(h.description)}</span>
                  </li>
                );
              })}
            </ul>
            {live && view.kind === 'seated' && !panel && (
              <p className={`qw-roommenu__hint ${explored ? 'opacity-0' : 'opacity-100'}`} aria-hidden={explored}>
                {coarse ? t('Drag to look around. Tap anything in the room to visit it.') : t('Move the pointer to look around and scroll to lean in. Click anything in the room to visit it.')}
              </p>
            )}
          </nav>
        </main>
      </div>
      {panel === 'journal' && bookOpen && (
        <Suspense fallback={null}>
          <JournalBook reduced={reduced} onClose={() => { setBookOpen(false); back(); }} onList={() => { setBookOpen(false); window.setTimeout(() => panelHeading.current?.focus(), 0); }} />
        </Suspense>
      )}
    </>
  );
}
