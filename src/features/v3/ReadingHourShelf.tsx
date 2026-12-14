import { useMemo } from 'react';
import type { StoreEdition } from '../../fixtures/storeCatalogue';
import type { UploadedBook } from '../../state/shelf';
import { GENRE_SHORT } from '../book/series';

export interface ShelfBookItem {
  id: string;
  title: string;
  author: string;
  subtitle: string;
  cloth: string;
  foil: string;
  labelBg: string;
  coverArt?: string;
  editionNo: string;
  binding: string;
  chapters?: number;
  readTime?: string;
  isUpload?: boolean;
  thickness: number;
  heightFactor: number;
  blurb: string;
}

export function editionToShelfItem(ed: StoreEdition): ShelfBookItem {
  return {
    id: ed.id,
    title: ed.title,
    author: ed.author,
    subtitle: `${GENRE_SHORT[ed.genre]} · ${ed.year}`,
    cloth: ed.cover.cloth,
    foil: ed.cover.foil,
    labelBg: ed.spineLabelBg,
    coverArt: ed.coverArt,
    editionNo: ed.editionNo,
    binding: ed.binding,
    chapters: ed.chapters,
    readTime: ed.readTime,
    thickness: ed.thickness,
    heightFactor: ed.heightFactor,
    blurb: ed.blurb,
  };
}

export function uploadToShelfItem(u: UploadedBook): ShelfBookItem {
  return {
    id: u.id,
    title: u.title,
    author: u.author,
    subtitle: 'Personal Volume · Local Binding',
    cloth: u.cloth,
    foil: u.foil,
    labelBg: '#1A130F',
    editionNo: 'Own',
    binding: 'Custom Linen · Personal File',
    isUpload: true,
    thickness: 1.0,
    heightFactor: 0.96,
    blurb: 'Bound locally from your device—kept private in your browser and never uploaded.',
  };
}

/**
 * "The Reading Hour" Interactive 3D Bookshelf Hero.
 * Directly inspired by Motion's sunlit library reading table: true CSS-3D clothbound volumes
 * stand on a grained walnut reading ledge against a softly blurred Daylight or Candlelit Evening
 * library backdrop. Hovering or clicking any book smoothly parts its neighbours left & right
 * while swinging that volume forward to display its full collector cover in Retina detail.
 */
export function ReadingHourShelf({
  books,
  activeId,
  lighting,
  onSelect,
  onOpenBook,
  onScrollToStore,
}: {
  books: ShelfBookItem[];
  activeId: string | null;
  lighting: 'day' | 'evening';
  onSelect: (id: string) => void;
  onOpenBook: (book: ShelfBookItem) => void;
  onScrollToStore: () => void;
}) {
  const activeIndex = useMemo(() => {
    if (!activeId) return Math.min(2, Math.max(0, books.length - 1));
    const idx = books.findIndex((b) => b.id === activeId);
    return idx >= 0 ? idx : 0;
  }, [books, activeId]);

  const activeBook = books[activeIndex] ?? books[0] ?? null;

  return (
    <section
      className={`qw-rh-hero qw-rh-hero--${lighting}`}
      aria-label="Your 3D Reading Shelf"
    >
      {/* Photorealistic shallow-DOF library backdrop (Daylight / Candlelit Evening) */}
      <div className="qw-rh-hero__bg" aria-hidden="true">
        <img
          src="/art/variations/reading-hour-day.webp"
          alt=""
          className={`qw-rh-hero__photo ${lighting === 'day' ? 'is-visible' : ''}`}
        />
        <img
          src="/art/variations/reading-hour-evening.webp"
          alt=""
          className={`qw-rh-hero__photo ${lighting === 'evening' ? 'is-visible' : ''}`}
        />
        <div className="qw-rh-hero__veil" />
      </div>

      {/* Editorial floating headline nestled cleanly in the upper sunlit plaster/walnut space */}
      <div className="qw-rh-hero__head">
        <p className="qw-rh-hero__kicker">THE QUILLWALK LIBRARY · LIVING NOVELS</p>
        <h1 className="qw-rh-hero__title">
          The Reading <em>Hour</em>
        </h1>
        <p className="qw-rh-hero__sub">
          Your owned living novels, standing spine-to-spine. Pull any edition forward to step inside—or browse the Bookshop below to shelve a new story.
        </p>

        {activeBook && (
          <div className="qw-rh-hero__spotlight" aria-live="polite">
            <span className="qw-rh-hero__spot-rule" aria-hidden="true" />
            <span className="qw-rh-hero__spot-title">{activeBook.title}</span>
            <span className="qw-rh-hero__spot-sep" aria-hidden="true">·</span>
            <span className="qw-rh-hero__spot-author">{activeBook.author}</span>
            <span className="qw-rh-hero__spot-rule" aria-hidden="true" />
          </div>
        )}
      </div>

      {/* True 3D Interactive Book Row on Grained Walnut Ledge */}
      <div className="qw-rh-stage">
        <div className="qw-rh-books" role="list" aria-label="Owned volumes on your reading shelf">
          {books.map((book, idx) => {
            const isActive = idx === activeIndex;
            const offset = idx - activeIndex;
            const spineW = Math.round(48 * book.thickness);
            const coverW = 208;
            const bookH = Math.round(298 * book.heightFactor);
            const shortSpine = book.title
              .replace(/^The Adventures of /, '')
              .replace(/^The Wonderful /, '')
              .replace(/^Alice's Adventures in /, 'Alice in ');

            return (
              <div
                key={book.id}
                role="listitem"
                className={`qw-rh-book-slot ${isActive ? 'is-active' : ''}`}
                style={{
                  width: isActive ? `${coverW + 24}px` : `${spineW + 12}px`,
                  zIndex: isActive ? 30 : 20 - Math.abs(offset),
                }}
              >
                <button
                  type="button"
                  className={`qw-rh-book ${isActive ? 'is-active' : ''}`}
                  style={{
                    '--book-w': `${coverW}px`,
                    '--book-h': `${bookH}px`,
                    '--book-d': `${spineW}px`,
                    '--cloth': book.cloth,
                    '--foil': book.foil,
                    '--label-bg': book.labelBg,
                  } as React.CSSProperties}
                  aria-pressed={isActive}
                  aria-label={`${book.title} by ${book.author}${isActive ? ' — click to open' : ' — turn cover forward'}`}
                  onMouseEnter={() => onSelect(book.id)}
                  onFocus={() => onSelect(book.id)}
                  onClick={() => {
                    if (isActive) onOpenBook(book);
                    else onSelect(book.id);
                  }}
                >
                  {/* 1. FRONT COVER (Full collector illustrated jacket) */}
                  <span className="qw-rh-book__front">
                    {book.coverArt && (
                      <img src={book.coverArt} alt="" className="qw-rh-book__art" />
                    )}
                    <span className="qw-rh-book__art-scrim" aria-hidden="true" />
                    <span className="qw-rh-book__frame" aria-hidden="true" />
                    <span className="qw-rh-book__front-inner">
                      <span className="qw-rh-book__front-top">
                        <span>{book.editionNo}</span>
                        <span>QUILLWALK</span>
                      </span>
                      <span className="qw-rh-book__front-mid">
                        <strong className="qw-rh-book__front-title">{book.title}</strong>
                        <span className="qw-rh-book__front-author">{book.author}</span>
                      </span>
                      <span className="qw-rh-book__front-foot">{book.binding}</span>
                    </span>
                  </span>

                  {/* 2. SPINE (Rich collector spine with raised hubs & gold foil) */}
                  <span className="qw-rh-book__spine" aria-hidden="true">
                    <span className="qw-rh-book__hub qw-rh-book__hub--top" />
                    <span className="qw-rh-book__spine-no">{book.editionNo.replace(/^No\.\s*|^Orig\.\s*/, '')}</span>
                    <span className="qw-rh-book__spine-title">{shortSpine}</span>
                    <span className="qw-rh-book__spine-author">{book.author.split(' ').at(-1)}</span>
                    <span className="qw-rh-book__hub qw-rh-book__hub--bot" />
                  </span>

                  {/* 3. TOP CREAM PAGE BLOCK */}
                  <span className="qw-rh-book__top" aria-hidden="true" />

                  {/* 4. RIGHT FORE-EDGE PAGES */}
                  <span className="qw-rh-book__pages" aria-hidden="true" />

                  {/* 5. REALISTIC CAST TABLE SHADOW */}
                  <span className="qw-rh-book__shadow" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Grained Walnut Reading Table Surface */}
        <div className="qw-rh-ledge" aria-hidden="true">
          <div className="qw-rh-ledge__top" />
          <div className="qw-rh-ledge__front" />
        </div>

        {/* Clean Floating Action Dock below the Walnut Ledge */}
        {activeBook && (
          <div className="qw-rh-action-bar">
            <div className="qw-rh-action-bar__meta">
              <span className="qw-rh-action-bar__eyebrow">{activeBook.subtitle} · {activeBook.binding}</span>
              <p className="qw-rh-action-bar__blurb">{activeBook.blurb}</p>
            </div>
            <div className="qw-rh-action-bar__btns">
              <button
                type="button"
                className="qw-rh-btn qw-rh-btn--primary"
                onClick={() => onOpenBook(activeBook)}
              >
                {activeBook.isUpload ? 'Inspect personal volume' : 'Open living novel →'}
              </button>
              <button
                type="button"
                className="qw-rh-btn qw-rh-btn--ghost"
                onClick={onScrollToStore}
              >
                Browse Bookshop ({14 - books.filter((b) => !b.isUpload).length} more)
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
