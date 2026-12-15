import { Component, Suspense, lazy, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import type { WorkSummary } from '../../adapters/contracts';
import { adapters } from '../../adapters';
import { HeaderLogo } from '../../design-system/Wordmark';
import { IconBack, IconClose, IconComfort, IconLeave, IconSound } from '../../design-system/icons';
import { useSession } from '../../state/session';
import { usePreferences, prefersReducedMotion } from '../../state/preferences';
import { useNook } from '../../state/nook';
import { useShelf } from '../../state/shelf';
import { useLibrary } from '../../state/library';
import { useBookStore } from '../../state/store';
import { getStoreEdition } from '../../fixtures/storeCatalogue';
import { audio } from '../audio/audioController';
import { DEFAULT_THEME } from '../../themes';
import { MenuFrame } from '../../themes/MenuFrame';
import { BookshelfPanel, ComfortPanel, DeskPanel, GramophonePanel, JournalPanel, MantelPanel, WindowPanel } from '../sanctuary/panels';
import { hasWebGL } from '../sanctuary/webgl';
import type { HotspotId } from '../sanctuary/rooms';
import { SketchbookJournalModal } from '../v3/SketchbookJournalModal';
import '../v3/bookshop.css';

const BakedNookScene = lazy(() => import('./BakedNookScene').then((m) => ({ default: m.BakedNookScene })));
const theme = DEFAULT_THEME;
const room = theme.room;

class SceneBoundary extends Component<{ onError?: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError?.(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export function BakedNookPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const reader = useSession((s) => s.reader);
  const enterAsGuest = useSession((s) => s.enterAsGuest);
  const { motion, soundEnabled } = usePreferences();
  const reduced = prefersReducedMotion(motion);
  const { panel, focus, back } = useNook();
  const { highlight, pulled, pull } = useShelf();
  const stories = useLibrary((s) => s.stories);
  const ownedIds = useBookStore((s) => s.ownedIds);
  const ownedEditions = ownedIds
    .map((id) => getStoreEdition(id))
    .filter((e): e is NonNullable<typeof e> => Boolean(e));

  const [works, setWorks] = useState<WorkSummary[]>([]);
  const [hoverLabel, setHoverLabel] = useState<string | null>(null);
  const [webgl] = useState(hasWebGL);
  const [roomFailed, setRoomFailed] = useState(false);
  const [bookOpen, setBookOpen] = useState(false);
  const [journalSpread, setJournalSpread] = useState(1);
  const panelHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    document.title = 'Quillwalk · The Edwardian 3D Reading Nook';
    void adapters.catalogue.works().then(setWorks);
  }, []);

  useEffect(() => {
    if (!reader) void enterAsGuest();
  }, [reader, enterAsGuest]);

  useEffect(() => {
    const ret = (location.state as { returnBook?: string } | null)?.returnBook;
    if (ret) {
      navigate('/v1/nook', { replace: true, state: null });
      focus('bookshelf');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { setBookOpen(panel === 'journal' && webgl); }, [panel, webgl]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (useShelf.getState().pulled) { pull(null); return; }
      if (useNook.getState().panel) { e.preventDefault(); back(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [back, pull]);
  useEffect(() => () => { useNook.getState().back(); pull(null); }, [pull]);

  if (!reader) return null;

  const spot =
    panel === 'bookshelf' || panel === 'desk' || panel === 'window' || panel === 'mantel' || panel === 'gramophone'
      ? panel
      : panel === 'journal'
        ? 'desk'
        : 'seated';

  const pulledWork = pulled ? works.find((w) => w.id === pulled) : null;

  const toggleSound = async () => {
    const p = usePreferences.getState();
    if (p.soundEnabled) { await audio.stop(); p.setSoundEnabled(false); }
    else { focus('gramophone'); }
  };

  const currentPanel = panel ? {
    bookshelf: { title: 'The bookshelf', body: <BookshelfPanel returnTo="/v1/nook" /> },
    desk: { title: 'Your desk', body: <DeskPanel returnTo="/v1/nook" /> },
    mantel: { title: 'The hearth & achievement mantel', body: <MantelPanel /> },
    window: { title: 'At the window', body: <WindowPanel /> },
    gramophone: { title: 'The gramophone', body: <GramophonePanel /> },
    journal: { title: 'Your journal', body: <JournalPanel /> },
    settings: { title: 'Comfort settings', body: <ComfortPanel /> },
  }[panel] : null;

  const live = webgl && !roomFailed;

  return (
    <>
      {live ? (
        <SceneBoundary onError={() => setRoomFailed(true)}>
          <Suspense fallback={<img src="/art/variations/v1-render-check.jpg" alt="" aria-hidden="true" className="fixed inset-0 h-full w-full object-cover" />}>
            <BakedNookScene
              works={works}
              spot={spot}
              pulledBookId={pulled}
              highlightBookId={highlight}
              reduced={reduced}
              onOpen={(id) => focus(id)}
              onJournal={() => {
                setJournalSpread(1);
                focus('journal');
              }}
              onOpenAchievements={() => {
                setJournalSpread(2);
                focus('journal');
              }}
              onPickBook={(id) => {
                if (panel !== 'bookshelf') focus('bookshelf');
                pull(pulled === id ? null : id);
              }}
              onPickPortal={(workId) => navigate(`/book/${workId}`, { state: { returnTo: '/v1/nook' } })}
              onClearPull={() => pull(null)}
              onHover={setHoverLabel}
            />
          </Suspense>
        </SceneBoundary>
      ) : (
        <img src="/art/variations/v1-render-check.jpg" alt="" aria-hidden="true" className="fixed inset-0 h-full w-full object-cover" />
      )}

      {/* Subtle hover status pill at top-center */}
      {hoverLabel && (
        <div
          aria-live="polite"
          className="pointer-events-none fixed left-1/2 top-20 z-20 -translate-x-1/2 rounded-[2px] border border-[#D4A84B]/45 bg-[#140F0C]/92 px-3.5 py-1.5 font-display text-sm text-[#F4E8D0] shadow-xl backdrop-blur-md"
        >
          {hoverLabel}
        </div>
      )}

      {/* Pulled 3D book action card */}
      {pulledWork && (
        <div className="fixed bottom-24 left-6 z-20 max-w-sm rounded-[3px] border border-[#D4A84B]/45 bg-[#16110E]/95 p-4 text-[#F4E8D0] shadow-2xl backdrop-blur-md">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#D4A84B]">{pulledWork.author} · {pulledWork.year}</p>
          <p className="mt-1 font-display text-xl">{pulledWork.title}</p>
          <p className="mt-1.5 text-sm text-[#C4B49A]">{pulledWork.blurb}</p>
          <div className="mt-3.5 flex flex-wrap gap-2">
            <Link to={`/book/${pulledWork.id}`} state={{ returnTo: '/v1/nook' }} className="qw-btn qw-btn--ember">Open this book</Link>
            <button type="button" className="qw-btn qw-btn--quiet" onClick={() => pull(null)}>Put it back</button>
          </div>
        </div>
      )}

      <div className="pointer-events-none relative z-10 flex min-h-dvh flex-col">
        <header className="qw-nookbar pointer-events-auto">
          <Link to="/" aria-label="Return to Quillwalk Library">
            <HeaderLogo />
          </Link>
          <div className="qw-topbar">
            <button
              type="button"
              className="qw-topbar__btn"
              onClick={() => {
                setJournalSpread(2);
                focus('journal');
              }}
            >
              <span>Achievements</span>
            </button>
            <button type="button" className="qw-topbar__btn" aria-pressed={soundEnabled} onClick={() => void toggleSound()}>
              <IconSound on={soundEnabled} />
              <span>{soundEnabled ? 'Sound on' : 'Sound off'}</span>
            </button>
            <button type="button" className="qw-topbar__btn" aria-pressed={panel === 'settings'} onClick={() => (panel === 'settings' ? back() : focus('settings'))}>
              <IconComfort /><span>Comfort</span>
            </button>
            <button type="button" className="qw-topbar__btn" onClick={() => { void audio.stop(); navigate('/'); }}>
              <IconLeave /><span>Library</span>
            </button>
          </div>
        </header>

        <main id="main" className="flex flex-1 flex-col">
          <h1 className="sr-only">The Edwardian 3D Reading Nook</h1>
          <div className="flex-1" />

          {currentPanel && (
            <section aria-labelledby="v1-panel-title" className="qw-nookpanel pointer-events-auto" data-panel={panel ?? undefined}>
              <MenuFrame pack={theme} kind={theme.frames[panel ?? 'settings']}>
                <div className="qw-panel-head">
                  <h2 id="v1-panel-title" ref={panelHeading} tabIndex={-1} className="min-w-0">{currentPanel.title}</h2>
                  <button type="button" className="qw-panel-close" onClick={back}>
                    {panel === 'settings' ? <><IconClose size={16} /><span>Close</span></> : <><IconBack size={16} /><span>My chair</span></>}
                  </button>
                </div>
                <div className="mt-3">{currentPanel.body}</div>
              </MenuFrame>
            </section>
          )}

          <nav aria-label="Room" className="qw-roommenu pointer-events-auto">
            <ul className="qw-roommenu__list">
              {room.hotspots.filter((h) => h.id !== 'settings').map((h) => {
                const active = panel === h.id;
                return (
                  <li key={h.id}>
                    <button
                      type="button"
                      aria-pressed={active}
                      className="qw-roommenu__btn"
                      onClick={() => (active ? back() : focus(h.id as HotspotId))}
                    >
                      {h.label}
                    </button>
                  </li>
                );
              })}
            </ul>
            {!panel && (
              <p className="qw-roommenu__hint">
                Edwardian Study Nook (More Themes Coming Soon) · Click the achievement trophies on the mantel, the velvet drapes, desk journal, or bookshelf.
              </p>
            )}
          </nav>
        </main>
      </div>

      <SketchbookJournalModal
        open={panel === 'journal' && bookOpen}
        initialSpread={journalSpread}
        readerName={reader.displayName}
        stories={stories}
        ownedEditions={ownedEditions}
        onClose={() => {
          setBookOpen(false);
          back();
        }}
        onOpenEdition={(id) => navigate(`/book/${id}`, { state: { returnTo: '/v1/nook' } })}
      />
    </>
  );
}
