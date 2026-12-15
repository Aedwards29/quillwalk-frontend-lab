import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { HeaderLogo } from '../../design-system/Wordmark';
import { IconSound } from '../../design-system/icons';
import { STORE_EDITIONS, getStoreEdition } from '../../fixtures/storeCatalogue';
import { useSession } from '../../state/session';
import { usePreferences, prefersReducedMotion } from '../../state/preferences';
import { useLibrary } from '../../state/library';
import { useShelf } from '../../state/shelf';
import { useAudioMix } from '../../state/audio';
import { useBookStore } from '../../state/store';
import { audio } from '../audio/audioController';
import { StudioShelfHero } from './StudioShelfHero';
import type { WindowWeather } from './StudioShelfHeroCanvas';
import { OtiumLibrarySection } from './OtiumLibrarySection';
import { BookshopStoreSection } from './BookshopStoreSection';
import { SketchbookJournalModal } from './SketchbookJournalModal';
import './bookshop.css';

export function EditorialBookshopPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { reader, enterAsGuest } = useSession();
  const { motion, soundEnabled, setSoundEnabled } = usePreferences();
  const reduced = prefersReducedMotion(motion);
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

  const [weather, setWeather] = useState<WindowWeather>('sunlit');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [journalOpen, setJournalOpen] = useState(false);
  const [journalSpread, setJournalSpread] = useState(1);

  useEffect(() => {
    document.title = 'Quillwalk · Living Library & Collector Bookshop';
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

  // Newly purchased book immediately pulls forward on the 3D Studio Shelf
  useEffect(() => {
    if (!recentlyShelvedId) return;
    setActiveId(recentlyShelvedId);
    const t = window.setTimeout(() => clearRecentlyShelved(), 4500);
    return () => window.clearTimeout(t);
  }, [recentlyShelvedId, clearRecentlyShelved]);

  // Auto-dismiss toast after 4.5s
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

  const openEdition = async (editionId: string) => {
    if (!reader) await enterAsGuest();
    navigate(`/book/${editionId}`, { state: { returnTo: location.pathname } });
  };

  const openJournalAt = (spread = 1) => {
    setJournalSpread(spread);
    setJournalOpen(true);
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

  const pageTheme = weather === 'sunlit' || weather === 'golden' ? 'day' : 'evening';

  return (
    <div className={`qw-v3-page qw-v3-page--${pageTheme}`} id="main">
      {/* REFRACTIVE STUDIO GLASS FLOATING HEADER */}
      <header className="qw-v3-nav">
        <div className="qw-v3-nav__inner qw-v3-nav__inner--glass">
          <Link to="/" className="qw-v3-nav__brand" aria-label="Quillwalk home">
            <HeaderLogo />
          </Link>

          <nav className="qw-v3-nav__pills" aria-label="Primary sections">
            <button type="button" className="qw-v3-nav__link" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
              Studio Shelf
            </button>
            <button type="button" className="qw-v3-nav__link" onClick={() => openJournalAt(1)}>
              Journal ({stories.length})
            </button>
            <button type="button" className="qw-v3-nav__link" onClick={() => scrollTo('my-library')}>
              My Library ({ownedEditions.length + uploads.length})
            </button>
            <button type="button" className="qw-v3-nav__link" onClick={() => scrollTo('bookshop-store')}>
              Bookshop ({STORE_EDITIONS.length})
            </button>
            <Link to="/v1/nook" className="qw-v3-nav__link qw-v3-nav__link--nook">
              3D Nook
            </Link>
          </nav>

          <div className="qw-v3-nav__tools">
            <button
              type="button"
              className="qw-v3-icon-btn"
              onClick={() => void toggleSound()}
              aria-pressed={soundEnabled}
              title={soundEnabled ? 'Mute study ambience' : 'Play study ambience'}
            >
              <IconSound on={soundEnabled} />
              <span className="qw-v3-icon-btn__lbl">{soundEnabled ? 'Sound on' : 'Audio'}</span>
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

      {/* 1. HERO: 3D ARCHITECTURAL STUDY ROOM (WINDOW, BLINDS, WEATHER & EXTENDABLE SHELF) */}
      <StudioShelfHero
        ownedEditions={ownedEditions}
        uploads={uploads}
        savedStoriesCount={stories.length}
        weather={weather}
        onWeatherChange={setWeather}
        activeId={activeId}
        onSelect={setActiveId}
        onOpenEdition={(id) => void openEdition(id)}
        onOpenJournal={() => openJournalAt(1)}
        onScrollToStore={() => scrollTo('bookshop-store')}
        reduced={reduced}
      />

      {/* 2. PERSONAL LIBRARY: CONTINUE READING SPREAD + OTIUM RECESSED WALNUT SHELF (WITH JOURNAL) */}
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
        onOpenJournal={(spread) => openJournalAt(spread ?? 1)}
        onJumpStore={() => scrollTo('bookshop-store')}
      />

      {/* 3. BOOKSHOP STORE: COLLECTOR SPOTLIGHT, FILTERS, CATALOGUE & INSTANT SHELVING */}
      <BookshopStoreSection
        onOpenEdition={(id) => void openEdition(id)}
        onShelvedJump={handleShelvedJump}
      />

      {/* 4. OPTIONAL 3D READING NOOKS & ACHIEVEMENTS DISPLAY SANCTUARY */}
      <section className="qw-nook-teaser" aria-labelledby="nook-teaser-title">
        <div className="qw-v3-container">
          <div className="qw-v3-sec-head">
            <div>
              <p className="qw-v3-kicker">OPTIONAL 3D SANCTUARY · DISPLAY YOUR ACHIEVEMENTS</p>
              <h2 id="nook-teaser-title" className="qw-v3-h2">
                Enter your Reading Nook. <em>More themes coming soon.</em>
              </h2>
              <p className="qw-nook-themes__lede">
                Whenever you want a quiet room of your own, step inside an interactive 3D sanctuary where your earned literary achievements, wax seals, and collector trophies stand physically on the mantelpiece beside crackling hearth light and live window weather.
              </p>
            </div>
            <div className="qw-otium__head-actions">
              <button type="button" className="qw-v3-outline-btn" onClick={() => openJournalAt(2)}>
                View Achievements Journal
              </button>
              <Link to="/v1/nook" className="qw-v3-gold-btn">
                Enter Edwardian Study →
              </Link>
            </div>
          </div>

          <div className="qw-nook-themes-grid">
            {/* Available Now: The Edwardian Study */}
            <article className="qw-theme-card qw-theme-card--live">
              <div className="qw-theme-card__media">
                <img src="/art/variations/v1-render-check.jpg" alt="The Edwardian Study 3D Reading Nook" />
                <span className="qw-theme-card__badge qw-theme-card__badge--live">Available Now · 3D Room</span>
              </div>
              <div className="qw-theme-card__body">
                <h3>The Edwardian Study</h3>
                <p>
                  Hand-rubbed walnut bookcases, heavy emerald velvet drapes, carved Cotswold limestone hearth with your 3D Achievement Trophy Mantel, and live animated window worlds.
                </p>
                <div className="qw-theme-card__foot">
                  <span className="qw-theme-card__meta">Trophy Mantel · 5 Portals · 9 Worlds</span>
                  <Link to="/v1/nook" className="qw-v3-gold-btn qw-theme-card__btn">
                    Enter Nook →
                  </Link>
                </div>
              </div>
            </article>

            {/* Coming Soon: Kyoto Rain Tea-Loft */}
            <article className="qw-theme-card">
              <div className="qw-theme-card__media">
                <img src="/art/variations/themes/kyoto.webp" alt="Kyoto Rain Tea-Loft Nook Theme" loading="lazy" />
                <span className="qw-theme-card__badge">Coming Soon</span>
              </div>
              <div className="qw-theme-card__body">
                <h3>Kyoto Rain Tea-Loft</h3>
                <p>
                  Cedar shoji screens overlooking a rain-swept bamboo courtyard, low floor-lantern light, and a warm tokonoma alcove for displaying ceramic story relics.
                </p>
                <div className="qw-theme-card__foot">
                  <span className="qw-theme-card__meta">Tokonoma Relic Display · Bamboo Rain</span>
                </div>
              </div>
            </article>

            {/* Coming Soon: Botanical Observatory */}
            <article className="qw-theme-card">
              <div className="qw-theme-card__media">
                <img src="/art/variations/themes/conservatory.webp" alt="Victorian Glass Conservatory Nook Theme" loading="lazy" />
                <span className="qw-theme-card__badge">Coming Soon</span>
              </div>
              <div className="qw-theme-card__body">
                <h3>Starlit Botanical Conservatory</h3>
                <p>
                  Arched Victorian glass dome glistening in twilight rain, antique brass telescope, leather reading armchair, and a glass-fronted walnut vitrine for your earned honours.
                </p>
                <div className="qw-theme-card__foot">
                  <span className="qw-theme-card__meta">Glass Trophy Vitrine · Night Rain Dome</span>
                </div>
              </div>
            </article>

            {/* Coming Soon: Alpine Fireside Chalet */}
            <article className="qw-theme-card">
              <div className="qw-theme-card__media">
                <img src="/art/variations/themes/alpine.webp" alt="Alpine Fireside Chalet Nook Theme" loading="lazy" />
                <span className="qw-theme-card__badge">Coming Soon</span>
              </div>
              <div className="qw-theme-card__body">
                <h3>Alpine Fireside Chalet</h3>
                <p>
                  Dark mountain timber beams, panoramic snowfall over blue-hour alpine peaks, and a rough-stone hearth lined with engraved brass literary trophies.
                </p>
                <div className="qw-theme-card__foot">
                  <span className="qw-theme-card__meta">Stone Trophy Hearth · Alpine Snowfall</span>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      <footer className="qw-v3-footer">
        <div className="qw-v3-container qw-v3-footer__inner">
          <span>Quillwalk · Living Novels, Reader’s Journal &amp; Collector Bookshop</span>
          <span>Demo storefront · Purchases, saved stories, and uploaded books stay private on your device.</span>
        </div>
      </footer>

      {/* TACTILE SKETCHBOOK READER'S JOURNAL (SAVED STORIES + COMING SOON ACHIEVEMENTS) */}
      <SketchbookJournalModal
        open={journalOpen}
        initialSpread={journalSpread}
        readerName={reader?.displayName ?? 'Traveller'}
        stories={stories}
        ownedEditions={ownedEditions}
        onClose={() => setJournalOpen(false)}
        onOpenEdition={(id) => void openEdition(id)}
      />
    </div>
  );
}
