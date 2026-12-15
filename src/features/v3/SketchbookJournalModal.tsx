import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { getStoreEdition, type StoreEdition } from '../../fixtures/storeCatalogue';
import type { StoryRecord } from '../../state/library';

interface AchievementSeal {
  id: string;
  num: string;
  title: string;
  caption: string;
  sealColor: string;
  svgPath: string;
}

const COMING_SOON_ACHIEVEMENTS: AchievementSeal[] = [
  {
    id: 'first-crossing',
    num: 'I',
    title: 'First Crossing',
    caption: 'Step across the marbled endpapers into your first living novel.',
    sealColor: '#8B2635',
    svgPath: 'M12 2L14.8 8.6L22 9.3L16.5 14L18.2 21L12 17.3L5.8 21L7.5 14L2 9.3L9.2 8.6Z',
  },
  {
    id: 'candlelit-vigil',
    num: 'II',
    title: 'Candlelit Vigil',
    caption: 'Read a chapter in Candlelit or Moonlit studio ambience after dusk.',
    sealColor: '#A66321',
    svgPath: 'M12 3C13.8 6.2 15 8.5 15 10.6C15 12.6 13.7 14 12 14C10.3 14 9 12.6 9 10.6C9 8.5 10.2 6.2 12 3ZM8 16H16V20H8V16Z',
  },
  {
    id: 'keeper-five',
    num: 'III',
    title: 'Keeper of Five Worlds',
    caption: 'Curate five distinct living editions on your personal walnut shelf.',
    sealColor: '#1E5B45',
    svgPath: 'M4 5H9V19H4V5ZM10 4H14V19H10V4ZM15 6H20V19H15V6Z',
  },
  {
    id: 'unwritten-ending',
    num: 'IV',
    title: 'Unwritten Ending',
    caption: 'Steer a story off its classic path into a rare branching epilogue.',
    sealColor: '#3B285C',
    svgPath: 'M12 2C7.6 2 4 5.6 4 10C4 15.2 12 22 12 22C12 22 20 15.2 20 10C20 5.6 16.4 2 12 2ZM12 13C10.3 13 9 11.7 9 10C9 8.3 10.3 7 12 7C13.7 7 15 8.3 15 10C15 11.7 13.7 13 12 13Z',
  },
  {
    id: 'patron-press',
    num: 'V',
    title: 'Patron of the Press',
    caption: 'Acquire a Quillwalk Original edition from the Collector Bookshop.',
    sealColor: '#7A4A1C',
    svgPath: 'M12 3L20 7.5V16.5L12 21L4 16.5V7.5L12 3ZM12 7.2L7.8 9.6V14.4L12 16.8L16.2 14.4V9.6L12 7.2Z',
  },
  {
    id: 'storm-mullions',
    num: 'VI',
    title: 'Storm at the Mullions',
    caption: 'Draw the velvet curtains open while rain lashes the 3D Nook window.',
    sealColor: '#254266',
    svgPath: 'M6 14C4.3 14 3 12.7 3 11C3 9.4 4.2 8.1 5.8 8C6.6 5.7 8.8 4 11.4 4C14.7 4 17.4 6.7 17.4 10C19.4 10.2 21 11.9 21 14H6ZM11 16L9 20M15 16L13 20',
  },
  {
    id: 'cartographer-notes',
    num: 'VII',
    title: 'Cartographer of Notes',
    caption: 'Inspect every illustrated plate and marginalia footnote in a book.',
    sealColor: '#4E3728',
    svgPath: 'M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z',
  },
  {
    id: 'master-archivist',
    num: 'VIII',
    title: 'Master Archivist',
    caption: 'Complete three living novels across Gothic, Fantasy, and Mystery.',
    sealColor: '#69222C',
    svgPath: 'M12 3L4 7V12C4 16.8 7.4 20.9 12 22C16.6 20.9 20 16.8 20 12V7L12 3Z',
  },
];

const SPREAD_LABELS = [
  { id: 0, roman: 'I', label: 'Ex Libris' },
  { id: 1, roman: 'II', label: 'Saved Stories' },
  { id: 2, roman: 'III', label: 'Achievements' },
  { id: 3, roman: 'IV', label: 'Field Ledger' },
] as const;

export function SketchbookJournalModal({
  open,
  initialSpread = 1,
  readerName,
  stories,
  ownedEditions,
  onClose,
  onOpenEdition,
}: {
  open: boolean;
  initialSpread?: number;
  readerName: string;
  stories: StoryRecord[];
  ownedEditions: StoreEdition[];
  onClose: () => void;
  onOpenEdition: (editionId: string) => void;
}) {
  const [spread, setSpread] = useState(initialSpread);
  const [turnDir, setTurnDir] = useState<'next' | 'prev' | null>(null);
  const [loupeOn, setLoupeOn] = useState(false);
  const [loupePos, setLoupePos] = useState({ x: 50, y: 50, visible: false });

  useEffect(() => {
    if (open) setSpread(initialSpread);
  }, [open, initialSpread]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goTo(Math.min(SPREAD_LABELS.length - 1, spread + 1), 'next');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goTo(Math.max(0, spread - 1), 'prev');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, spread, onClose]);

  if (!open) return null;

  const goTo = (nextIdx: number, dir?: 'next' | 'prev') => {
    if (nextIdx === spread || nextIdx < 0 || nextIdx >= SPREAD_LABELS.length) return;
    setTurnDir(dir ?? (nextIdx > spread ? 'next' : 'prev'));
    setSpread(nextIdx);
    window.setTimeout(() => setTurnDir(null), 460);
  };

  const formatDate = (ts: number) =>
    new Date(ts).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

  const onBookMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!loupeOn) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setLoupePos({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
      visible: true,
    });
  };

  return (
    <div
      className="qw-sketch-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Quillwalk Reader's Journal"
      onClick={onClose}
    >
      <div className="qw-sketch-desk" onClick={(e) => e.stopPropagation()}>
        {/* Top quiet editorial bar */}
        <div className="qw-sketch-topbar">
          <div className="qw-sketch-topbar__title">
            <span className="qw-sketch-topbar__mark">EX LIBRIS · READER’S JOURNAL</span>
            <span className="qw-sketch-topbar__sub">
              Plate {SPREAD_LABELS[spread]!.roman} of IV — {SPREAD_LABELS[spread]!.label}
            </span>
          </div>
          <div className="qw-sketch-topbar__tools">
            <button
              type="button"
              className={`qw-sketch-tool-btn ${loupeOn ? 'is-on' : ''}`}
              aria-pressed={loupeOn}
              onClick={() => setLoupeOn((v) => !v)}
              title="Toggle botanical magnifying glass"
            >
              ◎ {loupeOn ? 'Loupe on' : 'Magnifier'}
            </button>
            <button type="button" className="qw-sketch-close" onClick={onClose} aria-label="Close Reader's Journal">
              ×
            </button>
          </div>
        </div>

        {/* Open Leather-Bound Sketchbook Spread */}
        <div
          className={`qw-sketch-book ${turnDir ? `is-turning-${turnDir}` : ''} ${loupeOn ? 'has-loupe' : ''}`}
          onMouseMove={onBookMove}
          onMouseLeave={() => setLoupePos((p) => ({ ...p, visible: false }))}
        >
          {/* Decorative silk bookmark ribbon draping down from top gutter */}
          <div className="qw-sketch-ribbon" aria-hidden="true" />

          {/* SPREAD 0: EX LIBRIS & READER BOOKPLATE */}
          {spread === 0 && (
            <>
              <div className="qw-sketch-page qw-sketch-page--left">
                <span className="qw-sketch-folio">FOLIO 01 · EX LIBRIS</span>
                <div className="qw-sketch-exlibris">
                  <svg viewBox="0 0 80 80" width="58" height="58" className="qw-sketch-crest" aria-hidden="true">
                    <circle cx="40" cy="40" r="34" fill="none" stroke="currentColor" strokeWidth="1.2" />
                    <circle cx="40" cy="40" r="28" fill="none" stroke="currentColor" strokeWidth="0.7" strokeDasharray="3 3" />
                    <path d="M40 12 L46 34 L68 40 L46 46 L40 68 L34 46 L12 40 L34 34 Z" fill="none" stroke="currentColor" strokeWidth="1.3" />
                    <circle cx="40" cy="40" r="4" fill="currentColor" />
                  </svg>
                  <p className="qw-sketch-eyebrow">FROM THE PRIVATE LIBRARY OF</p>
                  <h2 className="qw-sketch-h1">{readerName}</h2>
                  <p className="qw-sketch-italic">
                    Kept beside the lamp for unfinished chapters, stray observations, and seals earned along the margins.
                  </p>
                  <div className="qw-sketch-stats">
                    <div>
                      <strong>{ownedEditions.length}</strong>
                      <span>Volumes Shelved</span>
                    </div>
                    <div>
                      <strong>{stories.length}</strong>
                      <span>Saved Stories</span>
                    </div>
                    <div>
                      <strong>8</strong>
                      <span>Seals Coming Soon</span>
                    </div>
                  </div>
                </div>
                <span className="qw-sketch-pgnum">i</span>
              </div>

              <div className="qw-sketch-gutter" aria-hidden="true" />

              <div className="qw-sketch-page qw-sketch-page--right">
                <span className="qw-sketch-folio">PLATE I · CONTENTS</span>
                <div className="qw-sketch-plate-frame">
                  <img src="/art/variations/reading-hour-day.webp" alt="Sunlit Quillwalk reading table" />
                  <figcaption>Plate I — The Reading Shelf at Morning Light</figcaption>
                </div>
                <ol className="qw-sketch-toc">
                  <li>
                    <button type="button" onClick={() => goTo(1, 'next')}>
                      <span>II. Saved Stories &amp; Bookmarks</span>
                      <em>{stories.length} active →</em>
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => goTo(2, 'next')}>
                      <span>III. Achievements &amp; Wax Seals</span>
                      <em>Coming soon →</em>
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => goTo(3, 'next')}>
                      <span>IV. Archival Shelf Ledger</span>
                      <em>{ownedEditions.length} bound →</em>
                    </button>
                  </li>
                </ol>
                <span className="qw-sketch-pgnum">ii</span>
              </div>
            </>
          )}

          {/* SPREAD 1: SAVED STORIES (LIVE FROM USELIBRARY) */}
          {spread === 1 && (
            <>
              <div className="qw-sketch-page qw-sketch-page--left">
                <span className="qw-sketch-folio">FOLIO 02 · SAVED STORIES</span>
                <h2 className="qw-sketch-h2">
                  Stories <em>in progress</em>
                </h2>
                <p className="qw-sketch-lede">
                  Every journey you begin is stitched privately into this ledger. Resume any chapter right where your ribbon rests.
                </p>

                {stories.length > 0 ? (
                  <div className="qw-sketch-stories">
                    {stories.map((st) => {
                      const ed = getStoreEdition(st.workId);
                      return (
                        <article key={st.id} className="qw-sketch-story-row">
                          <div className="qw-sketch-story-thumb">
                            <img src={ed?.coverArt ?? '/art/variations/reading-hour-evening.webp'} alt="" />
                          </div>
                          <div className="qw-sketch-story-info">
                            <strong>{ed?.title ?? st.workId}</strong>
                            <span>
                              Walking as <em>{st.character.name || 'Traveller'}</em> · Saved {formatDate(st.updatedAt)}
                            </span>
                          </div>
                          <Link
                            to={`/read/${st.id}`}
                            state={{ returnTo: '/' }}
                            onClick={onClose}
                            className="qw-sketch-resume-btn"
                          >
                            Resume →
                          </Link>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <div className="qw-sketch-empty">
                    <p className="qw-sketch-empty__title">No saved chapters stitched in yet.</p>
                    <p className="qw-sketch-empty__sub">
                      Pull any edition from your shelf or choose one of your owned volumes on the opposite page to begin Chapter I. Your progress will appear here automatically.
                    </p>
                  </div>
                )}
                <span className="qw-sketch-pgnum">1</span>
              </div>

              <div className="qw-sketch-gutter" aria-hidden="true" />

              <div className="qw-sketch-page qw-sketch-page--right">
                <span className="qw-sketch-folio">READY ON YOUR SHELF</span>
                <h3 className="qw-sketch-h3">Begin a new chapter</h3>
                <p className="qw-sketch-lede">
                  Choose any bound volume in your library to cast your character and enter its opening pages.
                </p>
                <div className="qw-sketch-ready-list">
                  {ownedEditions.slice(0, 5).map((ed) => (
                    <button
                      key={ed.id}
                      type="button"
                      className="qw-sketch-ready-item"
                      onClick={() => {
                        onClose();
                        onOpenEdition(ed.id);
                      }}
                    >
                      <span
                        className="qw-sketch-ready-swatch"
                        style={{ background: ed.cover.cloth, borderColor: ed.cover.foil }}
                      />
                      <span className="qw-sketch-ready-meta">
                        <strong>{ed.title}</strong>
                        <small>{ed.author} · {ed.readTime}</small>
                      </span>
                      <span className="qw-sketch-ready-go">Enter →</span>
                    </button>
                  ))}
                </div>
                <span className="qw-sketch-pgnum">2</span>
              </div>
            </>
          )}

          {/* SPREAD 2: ACHIEVEMENTS & HERALDIC WAX SEALS (COMING SOON) */}
          {spread === 2 && (
            <>
              <div className="qw-sketch-page qw-sketch-page--left">
                <span className="qw-sketch-folio">FOLIO 03 · ACHIEVEMENTS</span>
                <div className="qw-sketch-ach-head">
                  <h2 className="qw-sketch-h2">
                    Wax Seals &amp; <em>Honours</em>
                  </h2>
                  <span className="qw-sketch-soon-pill">Coming Soon</span>
                </div>
                <p className="qw-sketch-lede">
                  As you explore branches, read by lamplight, and collect editions, wax seals will press directly onto these pages.
                </p>
                <div className="qw-sketch-seals-grid">
                  {COMING_SOON_ACHIEVEMENTS.slice(0, 4).map((ach) => (
                    <div key={ach.id} className="qw-sketch-seal-card">
                      <div className="qw-sketch-wax" style={{ ['--seal' as string]: ach.sealColor }}>
                        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                          <path d={ach.svgPath} />
                        </svg>
                      </div>
                      <div className="qw-sketch-seal-body">
                        <div className="qw-sketch-seal-top">
                          <strong>{ach.num}. {ach.title}</strong>
                          <span className="qw-sketch-seal-tag">Soon</span>
                        </div>
                        <p>{ach.caption}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <span className="qw-sketch-pgnum">3</span>
              </div>

              <div className="qw-sketch-gutter" aria-hidden="true" />

              <div className="qw-sketch-page qw-sketch-page--right">
                <span className="qw-sketch-folio">HERALDIC SEALS · V — VIII</span>
                <div className="qw-sketch-seals-grid qw-sketch-seals-grid--right">
                  {COMING_SOON_ACHIEVEMENTS.slice(4, 8).map((ach) => (
                    <div key={ach.id} className="qw-sketch-seal-card">
                      <div className="qw-sketch-wax" style={{ ['--seal' as string]: ach.sealColor }}>
                        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                          <path d={ach.svgPath} />
                        </svg>
                      </div>
                      <div className="qw-sketch-seal-body">
                        <div className="qw-sketch-seal-top">
                          <strong>{ach.num}. {ach.title}</strong>
                          <span className="qw-sketch-seal-tag">Soon</span>
                        </div>
                        <p>{ach.caption}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <p className="qw-sketch-ach-note">
                  Every seal is engraved in copperplate and reserved for the upcoming Quillwalk Reader Chronicle release.
                </p>
                <span className="qw-sketch-pgnum">4</span>
              </div>
            </>
          )}

          {/* SPREAD 3: ARCHIVAL SHELF LEDGER */}
          {spread === 3 && (
            <>
              <div className="qw-sketch-page qw-sketch-page--left">
                <span className="qw-sketch-folio">FOLIO 04 · ARCHIVAL LEDGER</span>
                <h2 className="qw-sketch-h2">
                  Bound <em>Collection</em>
                </h2>
                <p className="qw-sketch-lede">
                  Catalogue of editions currently standing on your Reading Shelf and in your walnut bookcase.
                </p>
                <ul className="qw-sketch-ledger">
                  {ownedEditions.map((ed) => (
                    <li key={ed.id}>
                      <span className="qw-sketch-ledger__no">No. {ed.editionNo}</span>
                      <span className="qw-sketch-ledger__title">{ed.title}</span>
                      <span className="qw-sketch-ledger__bind">{ed.binding}</span>
                    </li>
                  ))}
                </ul>
                <span className="qw-sketch-pgnum">5</span>
              </div>

              <div className="qw-sketch-gutter" aria-hidden="true" />

              <div className="qw-sketch-page qw-sketch-page--right">
                <span className="qw-sketch-folio">UPCOMING IN THE JOURNAL</span>
                <h3 className="qw-sketch-h3">Next on the press</h3>
                <div className="qw-sketch-roadmap">
                  <div className="qw-sketch-roadmap__item">
                    <strong>Wax Seal Achievements</strong>
                    <p>Unlockable illustrated seals stamped directly onto your sketchbook plates as you complete stories.</p>
                  </div>
                  <div className="qw-sketch-roadmap__item">
                    <strong>Margin Notes &amp; Ink Bookmarks</strong>
                    <p>Press favourite sentences and character memories straight from any living chapter into this notebook.</p>
                  </div>
                  <div className="qw-sketch-roadmap__item">
                    <strong>Cross-Nook Chronicle Sync</strong>
                    <p>Open this same leather journal on the walnut desk inside the 3D Reading Nook.</p>
                  </div>
                </div>
                <span className="qw-sketch-pgnum">6</span>
              </div>
            </>
          )}

          {/* Tactile curled clickable page corners */}
          {spread > 0 && (
            <button
              type="button"
              className="qw-sketch-corner qw-sketch-corner--left"
              onClick={() => goTo(spread - 1, 'prev')}
              aria-label="Turn to previous journal spread"
              title="Previous spread"
            />
          )}
          {spread < SPREAD_LABELS.length - 1 && (
            <button
              type="button"
              className="qw-sketch-corner qw-sketch-corner--right"
              onClick={() => goTo(spread + 1, 'next')}
              aria-label="Turn to next journal spread"
              title="Next spread"
            />
          )}

          {/* Botanical Magnifier Glass Ring (Meng-To Sketchbook homage) */}
          {loupeOn && loupePos.visible && (
            <div
              className="qw-sketch-loupe"
              style={{ left: `${loupePos.x}%`, top: `${loupePos.y}%` }}
              aria-hidden="true"
            />
          )}
        </div>

        {/* Bottom Editorial Index & Page Turn Controls */}
        <div className="qw-sketch-foot">
          <button
            type="button"
            className="qw-sketch-nav-btn"
            disabled={spread === 0}
            onClick={() => goTo(spread - 1, 'prev')}
          >
            ← Prev
          </button>

          <div className="qw-sketch-index" role="tablist" aria-label="Journal spreads">
            {SPREAD_LABELS.map((sp) => (
              <button
                key={sp.id}
                type="button"
                role="tab"
                aria-selected={spread === sp.id}
                className={`qw-sketch-index__btn ${spread === sp.id ? 'is-active' : ''}`}
                onClick={() => goTo(sp.id)}
              >
                <span>{sp.roman}</span>
                <em>{sp.label}</em>
              </button>
            ))}
          </div>

          <button
            type="button"
            className="qw-sketch-nav-btn"
            disabled={spread === SPREAD_LABELS.length - 1}
            onClick={() => goTo(spread + 1, 'next')}
          >
            Next →
          </button>
        </div>
      </div>
    </div>
  );
}
