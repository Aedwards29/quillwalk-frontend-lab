import { useRef, useState } from 'react';
import { Link } from 'react-router';
import type { StoryRecord } from '../../state/library';
import { getStoreEdition, type StoreEdition } from '../../fixtures/storeCatalogue';
import type { UploadedBook } from '../../state/shelf';
import { GENRE_SHORT } from '../book/series';

/** Decorative SVG potted library plant (inspired by Otium's cozy inset walnut shelf). */
function ShelfPlant() {
  return (
    <div className="qw-otium__prop qw-otium__plant" aria-hidden="true" title="Library fern">
      <svg viewBox="0 0 64 84" width="54" height="72" fill="none">
        <path d="M32 54 C24 38, 12 34, 8 22 C18 22, 27 32, 31 44 Z" fill="#3B6E4C" />
        <path d="M32 54 C40 36, 52 32, 56 18 C46 20, 38 30, 33 44 Z" fill="#4B855D" />
        <path d="M32 54 C28 32, 24 18, 32 8 C39 18, 36 34, 32 54 Z" fill="#2E5B3E" />
        <path d="M31 54 C20 44, 14 48, 10 42 C18 39, 26 45, 31 54 Z" fill="#529166" />
        <path d="M33 54 C44 44, 50 48, 55 41 C47 38, 39 45, 33 54 Z" fill="#366647" />
        <path d="M18 54 H46 L42 78 H22 L18 54 Z" fill="#6E4E3B" stroke="#8C6750" strokeWidth="1.5" />
        <rect x="16" y="51" width="32" height="5" rx="1.5" fill="#7D5A45" />
      </svg>
    </div>
  );
}

/** Decorative brass taper candle bookend. */
function ShelfCandle() {
  return (
    <div className="qw-otium__prop qw-otium__candle" aria-hidden="true">
      <svg viewBox="0 0 40 90" width="34" height="76" fill="none">
        <ellipse cx="20" cy="18" rx="11" ry="14" fill="rgba(244, 192, 92, 0.22)" />
        <path d="M20 8 C23 14, 24 19, 20 22 C16 19, 17 14, 20 8 Z" fill="#FFD97D" />
        <path d="M20 12 C22 16, 22 19, 20 21 C18 19, 18 16, 20 12 Z" fill="#FFF7DF" />
        <rect x="15" y="23" width="10" height="44" rx="2" fill="#EFE4CC" />
        <rect x="12" y="67" width="16" height="4" rx="1.5" fill="#C99E48" />
        <path d="M10 71 H30 L28 78 H12 L10 71 Z" fill="#9E762F" />
        <rect x="8" y="78" width="24" height="4" rx="1.5" fill="#D4A84B" />
      </svg>
    </div>
  );
}

export function OtiumLibrarySection({
  ownedEditions,
  uploads,
  stories,
  onAddUpload,
  onSelectHero,
  onOpenEdition,
  onOpenJournal,
  onJumpStore,
}: {
  ownedEditions: StoreEdition[];
  uploads: UploadedBook[];
  stories: StoryRecord[];
  onAddUpload: (filename: string) => UploadedBook | null;
  onSelectHero: (id: string) => void;
  onOpenEdition: (id: string) => void;
  onOpenJournal: (spread?: number) => void;
  onJumpStore: () => void;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);
  const [hoveredBook, setHoveredBook] = useState<{ title: string; author: string; binding: string } | null>(null);

  const activeStory = stories[0] ?? null;
  const activeEdition = (activeStory ? getStoreEdition(activeStory.workId) : null) ?? ownedEditions[0];

  // Split owned books cleanly across 2 Otium walnut recessed tiers, with your Leather Reader's Journal standing first!
  const allSpineItems = [
    {
      id: 'readers-journal',
      title: "Reader's Journal",
      author: 'Saved Stories & Achievements',
      binding: 'Embossed Saddle Leather · Brass Clasp',
      cloth: '#4E2418',
      foil: '#E8BE6A',
      labelBg: '#2B110B',
      editionNo: 'EXL',
      thickness: 1.18,
      heightFactor: 1.03,
      isUpload: false,
      isJournal: true,
    },
    ...ownedEditions.map((ed) => ({
      id: ed.id,
      title: ed.title,
      author: ed.author,
      binding: ed.binding,
      cloth: ed.cover.cloth,
      foil: ed.cover.foil,
      labelBg: ed.spineLabelBg,
      editionNo: ed.editionNo,
      thickness: ed.thickness,
      heightFactor: ed.heightFactor,
      isUpload: false,
      isJournal: false,
    })),
    ...uploads.map((u) => ({
      id: u.id,
      title: u.title,
      author: u.author,
      binding: 'Personal Volume · Local Binding',
      cloth: u.cloth,
      foil: u.foil,
      labelBg: '#1A120E',
      editionNo: 'Own',
      thickness: 0.96,
      heightFactor: 0.95,
      isUpload: true,
      isJournal: false,
    })),
  ];

  const tier1 = allSpineItems.slice(0, Math.max(6, Math.ceil(allSpineItems.length * 0.58)));
  const tier2 = allSpineItems.slice(tier1.length);

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    const added = onAddUpload(f.name);
    if (added) {
      setUploadMsg(`Bound “${added.title}” in linen and placed it on your shelf.`);
      onSelectHero(added.id);
    } else {
      setUploadMsg('Your personal upload shelf is full.');
    }
  };

  return (
    <section id="my-library" className="qw-v3-section qw-otium-wrap" aria-labelledby="library-heading">
      <div className="qw-v3-container">
        <div className="qw-v3-sec-head">
          <div>
            <p className="qw-v3-kicker">YOUR PERSONAL LIBRARY · {ownedEditions.length + uploads.length} VOLUMES + JOURNAL</p>
            <h2 id="library-heading" className="qw-v3-h2">
              Your reading, <em>beautifully shelved.</em>
            </h2>
          </div>
          <div className="qw-otium__head-actions">
            <input
              ref={fileInput}
              type="file"
              accept=".txt,.md,.epub,.pdf,.docx"
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
              onChange={onFile}
            />
            <button type="button" className="qw-v3-outline-btn" onClick={() => onOpenJournal(1)}>
              ❖ Reader’s Journal
            </button>
            <button type="button" className="qw-v3-outline-btn" onClick={() => fileInput.current?.click()}>
              + Bind EPUB / PDF
            </button>
            <button type="button" className="qw-v3-gold-btn" onClick={onJumpStore}>
              + Browse Bookshop
            </button>
          </div>
        </div>

        {uploadMsg && (
          <p className="qw-otium__notice" role="status">{uploadMsg}</p>
        )}

        <div className="qw-otium-grid">
          {/* LEFT: Continue Reading Illustrated Open-Spread Card (inspired by reference #3) */}
          {activeEdition && (
            <div className="qw-spread-card">
              <div className="qw-spread-card__top">
                <span className="qw-spread-card__pill">
                  {activeStory ? 'Currently Reading' : 'Ready on Your Desk'}
                </span>
                <span className="qw-spread-card__meta">
                  {activeStory
                    ? `${activeStory.character.name || 'Traveller'} · Chapter 1`
                    : `${activeEdition.chapters} chapters · ${activeEdition.readTime}`}
                </span>
              </div>

              {/* Open Illustrated Living Book Spread */}
              <div className="qw-open-book" aria-hidden="true">
                <div className="qw-open-book__left">
                  <span className="qw-open-book__ch">CHAPTER I</span>
                  <h4 className="qw-open-book__title">{activeEdition.title}</h4>
                  <p className="qw-open-book__quote">{activeEdition.excerpt}</p>
                  <span className="qw-open-book__pg">14 / {activeEdition.chapters * 22} pages</span>
                </div>
                <div className="qw-open-book__gutter" />
                <div className="qw-open-book__right">
                  <img src={activeEdition.coverArt} alt="" className="qw-open-book__plate" />
                </div>
              </div>

              <div className="qw-spread-card__foot">
                <div>
                  <h3 className="qw-spread-card__name">{activeEdition.title}</h3>
                  <p className="qw-spread-card__author">
                    {activeEdition.author} · {GENRE_SHORT[activeEdition.genre]}
                  </p>
                </div>
                {activeStory ? (
                  <Link
                    to={`/read/${activeStory.id}`}
                    state={{ returnTo: '/' }}
                    className="qw-v3-gold-btn"
                  >
                    Continue reading →
                  </Link>
                ) : (
                  <button
                    type="button"
                    className="qw-v3-gold-btn"
                    onClick={() => onOpenEdition(activeEdition.id)}
                  >
                    Begin Chapter 1 →
                  </button>
                )}
              </div>
            </div>
          )}

          {/* RIGHT: Otium-Inspired Recessed Two-Tier Walnut Bookshelf */}
          <div className="qw-otium-case">
            <div className="qw-otium-case__status">
              <span className="qw-otium-case__label">
                {hoveredBook
                  ? `${hoveredBook.title} — ${hoveredBook.author}`
                  : 'Every volume you own stands here spine-to-spine. Click any spine to read.'}
              </span>
              {hoveredBook && (
                <span className="qw-otium-case__binding">{hoveredBook.binding}</span>
              )}
            </div>

            {/* Tier 1 Recessed Shelf */}
            <div className="qw-otium-tier" role="list" aria-label="Upper library shelf">
              <div className="qw-otium-tier__books">
                {tier1.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    role="listitem"
                    className={`qw-otium-spine ${b.isJournal ? 'qw-otium-spine--journal' : ''}`}
                    style={{
                      '--sp-w': `${Math.round(38 * b.thickness)}px`,
                      '--sp-h': `${Math.round(166 * b.heightFactor)}px`,
                      '--cloth': b.cloth,
                      '--foil': b.foil,
                      '--label-bg': b.labelBg,
                    } as React.CSSProperties}
                    aria-label={b.isJournal ? "Open Reader's Journal (Saved Stories & Achievements)" : `${b.title} by ${b.author}`}
                    onMouseEnter={() => setHoveredBook({ title: b.title, author: b.author, binding: b.binding })}
                    onMouseLeave={() => setHoveredBook(null)}
                    onClick={() => (b.isJournal ? onOpenJournal(1) : b.isUpload ? onSelectHero(b.id) : onOpenEdition(b.id))}
                  >
                    {b.isJournal && <span className="qw-otium-spine__ribbon" aria-hidden="true" />}
                    <span className="qw-otium-spine__band qw-otium-spine__band--top" aria-hidden="true" />
                    <span className="qw-otium-spine__title">{b.title.replace(/^The Adventures of /, '').replace(/^The Wonderful /, '')}</span>
                    <span className="qw-otium-spine__band qw-otium-spine__band--bot" aria-hidden="true" />
                  </button>
                ))}
                <ShelfCandle />
              </div>
              <div className="qw-otium-tier__plank" aria-hidden="true" />
            </div>

            {/* Tier 2 Recessed Shelf (with potted plant + room to grow as you buy stories!) */}
            <div className="qw-otium-tier" role="list" aria-label="Lower library shelf">
              <div className="qw-otium-tier__books">
                <ShelfPlant />
                {tier2.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    role="listitem"
                    className="qw-otium-spine"
                    style={{
                      '--sp-w': `${Math.round(38 * b.thickness)}px`,
                      '--sp-h': `${Math.round(166 * b.heightFactor)}px`,
                      '--cloth': b.cloth,
                      '--foil': b.foil,
                      '--label-bg': b.labelBg,
                    } as React.CSSProperties}
                    aria-label={`${b.title} by ${b.author}`}
                    onMouseEnter={() => setHoveredBook({ title: b.title, author: b.author, binding: b.binding })}
                    onMouseLeave={() => setHoveredBook(null)}
                    onClick={() => (b.isUpload ? onSelectHero(b.id) : onOpenEdition(b.id))}
                  >
                    <span className="qw-otium-spine__band qw-otium-spine__band--top" aria-hidden="true" />
                    <span className="qw-otium-spine__title">{b.title.replace(/^The Adventures of /, '').replace(/^The Wonderful /, '')}</span>
                    <span className="qw-otium-spine__band qw-otium-spine__band--bot" aria-hidden="true" />
                  </button>
                ))}
                <button
                  type="button"
                  className="qw-otium-empty-slot"
                  onClick={onJumpStore}
                  title="Purchase new editions in the Bookshop Store"
                >
                  <span>+ Add from Bookshop</span>
                </button>
              </div>
              <div className="qw-otium-tier__plank" aria-hidden="true" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
