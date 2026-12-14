import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { HeaderLogo } from '../../design-system/Wordmark';
import { IconSound } from '../../design-system/icons';
import { STORE_EDITIONS, getStoreEdition } from '../../fixtures/storeCatalogue';
import { useSession } from '../../state/session';
import { usePreferences } from '../../state/preferences';
import { useLibrary } from '../../state/library';
import { useShelf } from '../../state/shelf';
import { useAudioMix } from '../../state/audio';
import { useBookStore } from '../../state/store';
import { audio } from '../audio/audioController';
import { ReadingHourShelf, editionToShelfItem, uploadToShelfItem, type ShelfBookItem } from './ReadingHourShelf';
import { OtiumLibrarySection } from './OtiumLibrarySection';
import { BookshopStoreSection } from './BookshopStoreSection';
import './bookshop.css';

export function EditorialBookshopPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { reader, enterAsGuest } = useSession();
  const { soundEnabled, setSoundEnabled } = usePreferences();
  const { volumes, master, muted } = useAudioMix();
  const stories = useLibrary((s) => s.stories);
  const { uploads, addUpload } = useShelf();
  const {
    ownedIds,
    cartIds,
    setCartOpen,
    recentlyShelvedId,
    clearRecentlyShelved,
    toast,
    clearToast,
  } = useBookStore();

  const [lighting, setLighting] = useState<'day' | 'evening'>('day');
  const [activeId, setActiveId] = useState<string | null>('dracula');

  useEffect(() => {
    document.title = 'Quillwalk · Living Library & Bookshop';
  }, []);

  // Returning from a book turns that volume forward cleanly
  useEffect(() => {
    const ret = (location.state as { returnBook?: string } | null)?.returnBook;
    if (ret) {
      setActiveId(ret);
      navigate(location.pathname, { replace: true, state: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Newly purchased book immediately turns forward on the 3D Reading Shelf
  useEffect(() => {
    if (!recentlyShelvedId) return;
    setActiveId(recentlyShelvedId);
    const t = window.setTimeout(() => clearRecentlyShelved(), 4500);
    return () => window.clearTimeout(t);
  }, [recentlyShelvedId, clearRecentlyShelved]);

  // Auto-dismiss celebratory toast after 4.5s
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => clearToast(), 4500);
    return () => window.clearTimeout(t);
  }, [toast, clearToast]);

  const ownedEditions = useMemo(
    () =>
      ownedIds
        .map((id) => getStoreEdition(id))
        .filter((e): e is NonNullable<typeof e> => Boolean(e)),
    [ownedIds],
  );

  const shelfBooks: ShelfBookItem[] = useMemo(
    () => [...ownedEditions.map(editionToShelfItem), ...uploads.map(uploadToShelfItem)],
    [ownedEditions, uploads],
  );

  const openEdition = async (editionId: string) => {
    if (!reader) await enterAsGuest();
    navigate(`/book/${editionId}`, { state: { returnTo: location.pathname } });
  };

  const handleOpenShelfBook = (book: ShelfBookItem) => {
    if (book.isUpload) {
      setActiveId(book.id);
      return;
    }
    void openEdition(book.id);
  };

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleShelvedJump = (id: string) => {
    setActiveId(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleSound = async () => {
    if (soundEnabled) {
      await audio.stop();
      setSoundEnabled(false);
    } else {
      await audio.start(volumes, master, muted);
      setSoundEnabled(true);
    }
  };

  return (
    <div className={`qw-v3-page qw-v3-page--${lighting}`} id="main">
      {/* FLOATING EDITORIAL HEADER */}
      <header className="qw-v3-nav">
        <div className="qw-v3-nav__inner">
          <Link to="/" className="qw-v3-nav__brand" aria-label="Quillwalk home">
            <HeaderLogo />
          </Link>

          <nav className="qw-v3-nav__pills" aria-label="Primary sections">
            <button type="button" className="qw-v3-nav__link" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
              Reading Table
            </button>
            <button type="button" className="qw-v3-nav__link" onClick={() => scrollTo('my-library')}>
              My Library ({shelfBooks.length})
            </button>
            <button type="button" className="qw-v3-nav__link" onClick={() => scrollTo('bookshop-store')}>
              Bookshop ({STORE_EDITIONS.length})
            </button>
            <Link to="/v1/nook" className="qw-v3-nav__link qw-v3-nav__link--nook">
              3D Nook
            </Link>
          </nav>

          <div className="qw-v3-nav__tools">
            {/* Daylight / Evening Library Lighting Toggle (inspired by Motion's Reading Hour) */}
            <button
              type="button"
              className="qw-mode-toggle"
              onClick={() => setLighting((m) => (m === 'day' ? 'evening' : 'day'))}
              aria-label={`Switch to ${lighting === 'day' ? 'candlelit evening' : 'sunlit daylight'} room`}
              title={lighting === 'day' ? 'Switch to Candlelit Evening' : 'Switch to Sunlit Daylight'}
            >
              <span className={`qw-mode-toggle__opt ${lighting === 'day' ? 'is-on' : ''}`}>☀ Day</span>
              <span className={`qw-mode-toggle__opt ${lighting === 'evening' ? 'is-on' : ''}`}>☾ Night</span>
            </button>

            <button
              type="button"
              className="qw-v3-icon-btn"
              onClick={() => void toggleSound()}
              aria-pressed={soundEnabled}
              title={soundEnabled ? 'Mute study ambience' : 'Play study ambience'}
            >
              <IconSound on={soundEnabled} />
              <span className="qw-v3-icon-btn__lbl">{soundEnabled ? 'Sound on' : 'Ambience'}</span>
            </button>

            <button
              type="button"
              className="qw-v3-bag-btn"
              onClick={() => setCartOpen(true)}
              aria-label={`Open bookshop bag (${cartIds.length} items)`}
            >
              <span>Bag</span>
              <span className={`qw-v3-bag-btn__count ${cartIds.length > 0 ? 'has-items' : ''}`}>
                {cartIds.length}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* LIVE TOAST NOTIFICATION */}
      {toast && (
        <div className="qw-v3-toast" role="status" aria-live="polite">
          <span>{toast}</span>
          <button type="button" onClick={clearToast} aria-label="Dismiss notification">×</button>
        </div>
      )}

      {/* 1. HERO: "THE READING HOUR" INTERACTIVE 3D BOOKSHELF */}
      <ReadingHourShelf
        books={shelfBooks}
        activeId={activeId}
        lighting={lighting}
        onSelect={setActiveId}
        onOpenBook={handleOpenShelfBook}
        onScrollToStore={() => scrollTo('bookshop-store')}
      />

      {/* 2. PERSONAL LIBRARY: CONTINUE READING OPEN SPREAD + OTIUM RECESSED WALNUT SHELF */}
      <OtiumLibrarySection
        ownedEditions={ownedEditions}
        uploads={uploads}
        stories={stories}
        onAddUpload={addUpload}
        onSelectHero={(id) => {
          setActiveId(id);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenEdition={(id) => void openEdition(id)}
        onJumpStore={() => scrollTo('bookshop-store')}
      />

      {/* 3. BOOKSHOP STORE: COLLECTOR SPOTLIGHT, FILTERS, CATALOGUE & INSTANT SHELVING */}
      <BookshopStoreSection
        onOpenEdition={(id) => void openEdition(id)}
        onShelvedJump={handleShelvedJump}
      />

      {/* 4. ROADMAP / INTERACTIVE PREVIEW: THE 3D READING NOOK */}
      <section className="qw-nook-teaser" aria-labelledby="nook-teaser-title">
        <div className="qw-v3-container">
          <div className="qw-nook-teaser__card">
            <div className="qw-nook-teaser__media">
              <img src="/art/variations/v1-render-check.jpg" alt="Inside the 3D Reading Nook" />
            </div>
            <div className="qw-nook-teaser__body">
              <p className="qw-v3-kicker">COMING SOON · INTERACTIVE 3D SANCTUARY PREVIEW</p>
              <h2 id="nook-teaser-title" className="qw-v3-h2">
                Step inside the <em>3D Reading Nook.</em>
              </h2>
              <p className="qw-nook-teaser__copy">
                Explore our upgraded three-dimensional Edwardian study—complete with smoothly closing pleated velvet curtains, live animated weather and worlds outside the Gothic window, carved Cotswold limestone hearth, raised-hub collector spines, and five illuminated miniature book-nook worlds.
              </p>
              <div className="qw-nook-teaser__btns">
                <Link to="/v1/nook" className="qw-v3-gold-btn">
                  Enter Upgraded 3D Nook →
                </Link>
                <Link to="/v2/nook" className="qw-v3-outline-btn">
                  Explore 2.5D Illustrated Study
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="qw-v3-footer">
        <div className="qw-v3-container qw-v3-footer__inner">
          <span>Quillwalk · Living Novels, Personal Library &amp; Collector Bookshop</span>
          <span>Demo storefront · Purchases and uploaded books stay private on your device.</span>
        </div>
      </footer>
    </div>
  );
}
