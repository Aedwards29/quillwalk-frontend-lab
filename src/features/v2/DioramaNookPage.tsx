import { Component, Suspense, lazy, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { HeaderLogo } from '../../design-system/Wordmark';
import { IconBack, IconClose, IconComfort, IconLeave, IconSound } from '../../design-system/icons';
import { useSession } from '../../state/session';
import { usePreferences, prefersReducedMotion } from '../../state/preferences';
import { useNook } from '../../state/nook';
import { useEnvironment } from '../../state/environment';
import { audio } from '../audio/audioController';
import { DEFAULT_THEME } from '../../themes';
import { MenuFrame } from '../../themes/MenuFrame';
import { BookshelfPanel, ComfortPanel, DeskPanel, GramophonePanel, JournalPanel, MantelPanel, WindowPanel } from '../sanctuary/panels';
import { sceneImage } from '../sanctuary/windowScenes';
import { DioramaCanvas, type VignetteId } from './DioramaCanvas';
import type { HotspotId } from '../sanctuary/rooms';
import './diorama.css';

const JournalBook = lazy(() => import('../journal/JournalBook'));
const theme = DEFAULT_THEME;

class SafeBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? null : this.props.children; }
}

const VIGNETTE_ART: Record<VignetteId, { src: string; title: string; note: string }> = {
  study: {
    src: '/art/variations/diorama-study.webp',
    title: 'The Timeless Reading Study',
    note: 'A quiet room between stories. Click any corner of the study to step closer.',
  },
  bookshelf: {
    src: '/art/variations/diorama-bookshelf.webp',
    title: 'The Bookshelf',
    note: 'Five living storybook alcoves and classic volumes. Choose a world or pick from the shelf.',
  },
  desk: {
    src: '/art/variations/diorama-desk.webp',
    title: 'Your Desk',
    note: 'Your open journal, reading lamp, hourglass, and active stories wait on the green leather blotter.',
  },
  window: {
    src: '/art/variations/diorama-window.webp',
    title: 'At the Gothic Window',
    note: 'Look out over shifting hours, weather, and distant worlds beyond the leaded glass.',
  },
  mantel: {
    src: '/art/variations/diorama-hearth.webp',
    title: 'The Hearth & Mantelpiece',
    note: 'Tend the fire, change the flame colour, and inspect the heirlooms of the study.',
  },
};

const STUDY_HOTSPOTS: { id: Exclude<HotspotId, 'settings' | 'journal'>; label: string; hint: string; x: number; y: number }[] = [
  { id: 'bookshelf', label: 'The Bookshelf', hint: 'Browse volumes & living alcoves', x: 16, y: 46 },
  { id: 'window', label: 'Gothic Window', hint: 'Change world, hour & weather', x: 49, y: 28 },
  { id: 'gramophone', label: 'Gramophone', hint: 'Room ambience & music', x: 57, y: 50 },
  { id: 'desk', label: 'Partners’ Desk', hint: 'Lamp, journal & active story', x: 44, y: 69 },
  { id: 'mantel', label: 'Hearth & Mantel', hint: 'Fire colour & keepsakes', x: 86, y: 58 },
];

const SHELF_ALCOVES: { workId: string; title: string; subtitle: string; x: number; y: number; w: number; h: number }[] = [
  { workId: 'time-machine', title: 'The Time Machine', subtitle: 'Starry Nebula Alcove · Science Fiction', x: 10.5, y: 12, w: 8.8, h: 22 },
  { workId: 'oz', title: 'The Wonderful Wizard of Oz', subtitle: 'Misty Waterfall Alcove · Fantasy', x: 18.6, y: 47, w: 8.6, h: 21 },
  { workId: 'wonderland', title: "Alice's Adventures in Wonderland", subtitle: 'Arched Library Corridor · Fantasy', x: 44.2, y: 36, w: 11.4, h: 32 },
  { workId: 'treasure-island', title: 'Treasure Island', subtitle: 'Deep Sea Reef Alcove · Adventure', x: 72.8, y: 24, w: 8.8, h: 21 },
  { workId: 'dracula', title: 'Dracula', subtitle: 'Moonlit Castle Alcove · Gothic', x: 77.2, y: 70, w: 8.6, h: 21 },
];

const V2_NAV: { id: Exclude<HotspotId, 'settings' | 'journal'> | 'study'; label: string }[] = [
  { id: 'study', label: 'Wide study' },
  { id: 'bookshelf', label: 'Bookshelf' },
  { id: 'desk', label: 'Desk' },
  { id: 'window', label: 'Window' },
  { id: 'mantel', label: 'Hearth' },
  { id: 'gramophone', label: 'Gramophone' },
];

export function DioramaNookPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const reader = useSession((s) => s.reader);
  const enterAsGuest = useSession((s) => s.enterAsGuest);
  const { motion, soundEnabled } = usePreferences();
  const reduced = prefersReducedMotion(motion);
  const { panel, focus, back } = useNook();
  const env = useEnvironment();

  const [bookOpen, setBookOpen] = useState(false);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const stageRef = useRef<HTMLDivElement>(null);
  const panelHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!reader) void enterAsGuest();
  }, [reader, enterAsGuest]);

  // Derive which painted vignette is shown from the active panel
  const vignette: VignetteId = useMemo(() => {
    if (panel === 'bookshelf') return 'bookshelf';
    if (panel === 'desk' || panel === 'journal') return 'desk';
    if (panel === 'window') return 'window';
    if (panel === 'mantel') return 'mantel';
    return 'study';
  }, [panel]);

  // Returning from a book re-opens the bookshelf cleanly
  useEffect(() => {
    const ret = (location.state as { returnBook?: string } | null)?.returnBook;
    if (ret) {
      navigate('/v2/nook', { replace: true, state: null });
      focus('bookshelf');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    document.title = `Quillwalk · ${VIGNETTE_ART[vignette].title}`;
  }, [vignette]);

  useEffect(() => {
    setBookOpen(panel === 'journal');
  }, [panel]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && useNook.getState().panel) {
        e.preventDefault();
        back();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [back]);

  useEffect(() => () => useNook.getState().back(), []);

  if (!reader) return null;

  const onMove = (e: React.PointerEvent) => {
    if (reduced) return;
    const r = stageRef.current?.getBoundingClientRect();
    if (!r) return;
    const nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    const ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
    setParallax({ x: nx, y: ny });
  };

  const toggleSound = async () => {
    const p = usePreferences.getState();
    if (p.soundEnabled) { await audio.stop(); p.setSoundEnabled(false); }
    else { focus('gramophone'); }
  };

  const timeTint =
    env.time === 'morning' ? 'brightness(1.06) saturate(1.05)'
      : env.time === 'sunset' ? 'sepia(0.18) saturate(1.18) brightness(0.95)'
        : env.time === 'night' ? 'brightness(0.86) contrast(1.06)'
          : 'none';

  const currentPanel = panel ? {
    bookshelf: { title: 'The bookshelf', body: <BookshelfPanel returnTo="/v2/nook" /> },
    desk: { title: 'Your desk', body: <DeskPanel returnTo="/v2/nook" /> },
    mantel: { title: 'The hearth & mantelpiece', body: <MantelPanel /> },
    window: { title: 'At the window', body: <WindowPanel /> },
    gramophone: { title: 'The gramophone', body: <GramophonePanel /> },
    journal: { title: 'Your journal', body: <JournalPanel /> },
    settings: { title: 'Comfort settings', body: <ComfortPanel /> },
  }[panel] : null;

  const customWindowUrl = sceneImage(env.scene, env.time);

  return (
    <div
      ref={stageRef}
      className={`qw-diorama ${env.curtains === 'closed' ? 'qw-diorama--curtains-closed' : ''}`}
      onPointerMove={onMove}
      onPointerLeave={() => setParallax({ x: 0, y: 0 })}
    >
      {/* Layered painterly stage with discrete crossfading vignettes — never warped or stretched */}
      <div
        className="qw-diorama__stage"
        style={{
          transform: reduced ? 'none' : `translate3d(${(-parallax.x * 1.15).toFixed(2)}%, ${(-parallax.y * 0.85).toFixed(2)}%, 0) scale(1.045)`,
          filter: vignette === 'window' || vignette === 'study' ? timeTint : undefined,
        }}
      >
        {(Object.keys(VIGNETTE_ART) as VignetteId[]).map((vid) => (
          <img
            key={vid}
            src={VIGNETTE_ART[vid].src}
            alt=""
            aria-hidden="true"
            className={`qw-diorama__plate ${vignette === vid ? 'is-active' : ''}`}
          />
        ))}

        {/* Custom exterior world blend inside the leaded Gothic panes when user chooses another window world */}
        {vignette === 'window' && env.scene !== 'countryside' && (
          <div
            className="qw-diorama__world-pane"
            aria-hidden="true"
            style={{ backgroundImage: `url('${customWindowUrl}')` }}
          />
        )}

        {/* Drawn curtain overlay when curtains are closed */}
        {(vignette === 'window' || vignette === 'study') && env.curtains === 'closed' && (
          <div className={`qw-diorama__curtain-veil qw-diorama__curtain-veil--${vignette}`} aria-hidden="true" />
        )}

        {/* Real-time atmospheric Canvas overlay (embers, dust motes, rain/snow, steam, hearth glow) */}
        <DioramaCanvas vignette={vignette} reduced={reduced} />

        {/* Subtle painterly vignette rim */}
        <div className="qw-diorama__scrim" aria-hidden="true" />

        {/* Interactive Pins on Wide Study Vignette */}
        {vignette === 'study' && !panel && (
          <div className="qw-diorama__hotspots" role="group" aria-label="Places in the study">
            {STUDY_HOTSPOTS.map((hs) => (
              <button
                key={hs.id}
                type="button"
                className="qw-diorama__pin"
                style={{ left: `${hs.x}%`, top: `${hs.y}%` }}
                onClick={() => focus(hs.id)}
              >
                <span className="qw-diorama__pin-dot" aria-hidden="true" />
                <span className="qw-diorama__pin-label">
                  <strong>{hs.label}</strong>
                  <small>{hs.hint}</small>
                </span>
              </button>
            ))}
          </div>
        )}

        {/* Interactive Living Storybook Alcoves on Close-Up Bookshelf Vignette */}
        {vignette === 'bookshelf' && (
          <div className="qw-diorama__alcoves" role="group" aria-label="Living storybook alcoves">
            {SHELF_ALCOVES.map((al) => (
              <Link
                key={al.workId}
                to={`/book/${al.workId}`}
                state={{ returnTo: '/v2/nook' }}
                className="qw-diorama__alcove"
                style={{ left: `${al.x}%`, top: `${al.y}%`, width: `${al.w}%`, height: `${al.h}%` }}
                aria-label={`Open ${al.title} — ${al.subtitle}`}
              >
                <span className="qw-diorama__alcove-tip">
                  <strong>{al.title}</strong>
                  <small>{al.subtitle}</small>
                </span>
              </Link>
            ))}
          </div>
        )}

        {/* Clickable Open Journal hotspot on Desk Vignette */}
        {vignette === 'desk' && (
          <button
            type="button"
            className="qw-diorama__desk-journal"
            onClick={() => focus('journal')}
            aria-label="Open your leather journal"
          >
            <span>Open leather journal</span>
          </button>
        )}
      </div>

      {/* Unified Dark Academia Editorial Chrome */}
      <div className="qw-diorama__ui">
        <header className="qw-nookbar pointer-events-auto">
          <HeaderLogo />
          <div className="qw-topbar">
            <button type="button" className="qw-topbar__btn" aria-pressed={soundEnabled} onClick={() => void toggleSound()}>
              <IconSound on={soundEnabled} />
              <span>{soundEnabled ? 'Sound on' : 'Sound off'}</span>
            </button>
            <button type="button" className="qw-topbar__btn" aria-pressed={panel === 'settings'} onClick={() => (panel === 'settings' ? back() : focus('settings'))}>
              <IconComfort /><span>Comfort</span>
            </button>
            <button type="button" className="qw-topbar__btn" onClick={() => { void audio.stop(); navigate('/v2'); }}>
              <IconLeave /><span>Leave</span>
            </button>
          </div>
        </header>

        <main id="main" className="flex flex-1 flex-col">
          <h1 className="sr-only">{VIGNETTE_ART[vignette].title}</h1>
          <div className="flex-1" />

          {currentPanel && (
            <section aria-labelledby="v2-panel-title" className="qw-nookpanel pointer-events-auto" data-panel={panel ?? undefined}>
              <MenuFrame pack={theme} kind={theme.frames[panel ?? 'settings']}>
                <div className="qw-panel-head">
                  <h2 id="v2-panel-title" ref={panelHeading} tabIndex={-1} className="min-w-0">{currentPanel.title}</h2>
                  <button type="button" className="qw-panel-close" onClick={back}>
                    {panel === 'settings' ? <><IconClose size={16} /><span>Close</span></> : <><IconBack size={16} /><span>Wide study</span></>}
                  </button>
                </div>
                <div className="mt-3">{currentPanel.body}</div>
              </MenuFrame>
            </section>
          )}

          <nav aria-label="Study vignettes" className="qw-roommenu pointer-events-auto">
            <ul className="qw-roommenu__list">
              {V2_NAV.map((item) => {
                const active = item.id === 'study' ? !panel : panel === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      aria-pressed={active}
                      className="qw-roommenu__btn"
                      onClick={() => (item.id === 'study' || active ? back() : focus(item.id))}
                    >
                      {item.label}
                    </button>
                  </li>
                );
              })}
            </ul>
            {!panel && (
              <p className="qw-roommenu__hint">
                {VIGNETTE_ART[vignette].note}
              </p>
            )}
          </nav>
        </main>
      </div>

      {panel === 'journal' && bookOpen && (
        <SafeBoundary>
          <Suspense fallback={null}>
            <JournalBook
              reduced={reduced}
              onClose={() => { setBookOpen(false); back(); }}
              onList={() => { setBookOpen(false); }}
            />
          </Suspense>
        </SafeBoundary>
      )}
    </div>
  );
}
