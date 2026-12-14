import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import type { Genre, GenreId, WorkSummary } from '../../adapters/contracts';
import { adapters } from '../../adapters';
import { HeaderLogo } from '../../design-system/Wordmark';
import { IconSound } from '../../design-system/icons';
import { useSession } from '../../state/session';
import { usePreferences, prefersReducedMotion } from '../../state/preferences';
import { useLibrary } from '../../state/library';
import { useShelf } from '../../state/shelf';
import { useAudioMix } from '../../state/audio';
import { audio } from '../audio/audioController';
import { BookCover } from '../book/BookCover';
import { GENRE_COLOUR, GENRE_SHORT, seriesNumber } from '../book/series';
import { hasWebGL } from '../sanctuary/webgl';
import './bookshop.css';

const BookshopShelf3D = lazy(() => import('./BookshopShelf3D').then((m) => ({ default: m.BookshopShelf3D })));

export function EditorialBookshopPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { reader, enterAsGuest } = useSession();
  const { motion, soundEnabled, setSoundEnabled } = usePreferences();
  const { volumes, master, muted } = useAudioMix();
  const reduced = prefersReducedMotion(motion);
  const stories = useLibrary((s) => s.stories);
  const { uploads, addUpload } = useShelf();

  const [works, setWorks] = useState<WorkSummary[]>([]);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [activeGenre, setActiveGenre] = useState<GenreId | 'all'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [uploadNote, setUploadNote] = useState<string | null>(null);
  const [webgl] = useState(hasWebGL);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.title = 'Quillwalk · The Editorial 3D Bookshop';
    void adapters.catalogue.works().then(setWorks);
    void adapters.catalogue.genres().then(setGenres);
  }, []);

  // Returning from a book pulls that volume cleanly forward
  useEffect(() => {
    const ret = (location.state as { returnBook?: string } | null)?.returnBook;
    if (ret) {
      setSelectedId(ret);
      navigate('/v3', { replace: true, state: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(
    () => (activeGenre === 'all' ? works : works.filter((w) => w.genre === activeGenre)),
    [works, activeGenre],
  );

  const activeWork = useMemo(
    () => works.find((w) => w.id === (selectedId ?? hoveredId)) ?? works[0] ?? null,
    [works, selectedId, hoveredId],
  );

  const openBook = async (workId: string, express = false) => {
    if (!reader) await enterAsGuest();
    navigate(`/book/${workId}`, { state: { returnTo: '/v3', fromShelf: express ? undefined : undefined } });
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

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    const added = addUpload(f.name);
    setUploadNote(added ? `Bound “${added.title}” as a custom linen edition.` : 'Shelf limit reached.');
  };

  const latestStory = stories[0];

  return (
    <div className="qw-v3">
      <header className="qw-v3__header">
        <div className="qw-v3__header-inner">
          <HeaderLogo />
          <div className="qw-v3__header-actions">
            {latestStory && (
              <Link to={`/read/${latestStory.id}`} state={{ returnTo: '/v3' }} className="qw-v3__resume">
                Resume reading →
              </Link>
            )}
            <button type="button" className="qw-v3__icon-btn" aria-pressed={soundEnabled} onClick={() => void toggleSound()}>
              <IconSound on={soundEnabled} />
              <span>{soundEnabled ? 'Hearth on' : 'Hearth ambience'}</span>
            </button>
          </div>
        </div>
      </header>

      <main id="main">
        {/* Hero: Editorial Threshold + Studio-Lit 3D Interactive Bookshelf */}
        <section className="qw-v3__hero">
          <div className="qw-v3__hero-intro">
            <p className="qw-v3__eyebrow">The Quillwalk Library · Clothbound Living Editions</p>
            <h1 className="qw-v3__headline">
              Audiobooks you hear. Comics you see. <em>Living novels you live.</em>
            </h1>
            <p className="qw-v3__sub">
              Pull any volume from the walnut shelf to inspect the edition in 3D, step inside as a character of your own making, and choose where every chapter turns.
            </p>

            {/* Genre Curation Rail */}
            <div className="qw-v3__genres" role="group" aria-label="Curate by genre">
              <button type="button" className="qw-v3__genre-btn" aria-pressed={activeGenre === 'all'} onClick={() => setActiveGenre('all')}>
                All editions ({works.length})
              </button>
              {genres.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  className="qw-v3__genre-btn"
                  aria-pressed={activeGenre === g.id}
                  onClick={() => setActiveGenre(g.id)}
                >
                  <span className="qw-v3__swatch" style={{ background: GENRE_COLOUR[g.id] }} aria-hidden="true" />
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          {/* 3D Bookshelf Stage + Live Edition Inspector */}
          <div className="qw-v3__stage-grid">
            <div className="qw-v3__stage-box">
              {webgl && works.length > 0 ? (
                <Suspense fallback={<div className="qw-v3__loading">Arranging the walnut shelf…</div>}>
                  <BookshopShelf3D
                    works={works}
                    selectedId={selectedId}
                    hoveredId={hoveredId}
                    activeGenre={activeGenre}
                    reduced={reduced}
                    onHover={setHoveredId}
                    onSelect={setSelectedId}
                  />
                </Suspense>
              ) : (
                <div className="qw-v3__loading">Interactive 3D shelf requires WebGL — browse the complete index below.</div>
              )}
            </div>

            {activeWork && (
              <aside className="qw-v3__inspector" style={{ ['--band' as string]: GENRE_COLOUR[activeWork.genre] }}>
                <div className="qw-v3__inspector-top">
                  <span className="qw-v3__inspector-no">No. {seriesNumber(activeWork.id)}</span>
                  <span className="qw-v3__inspector-genre">{GENRE_SHORT[activeWork.genre]} · {activeWork.year}</span>
                </div>
                <h2 className="qw-v3__inspector-title">{activeWork.title}</h2>
                <p className="qw-v3__inspector-author">After {activeWork.author}</p>
                <p className="qw-v3__inspector-blurb">{activeWork.blurb}</p>

                <div className="qw-v3__inspector-actions">
                  <button type="button" className="qw-btn qw-btn--ember w-full" onClick={() => void openBook(activeWork.id)}>
                    Open this edition
                  </button>
                  <button
                    type="button"
                    className="qw-btn qw-btn--brass w-full"
                    onClick={() => setSelectedId(selectedId === activeWork.id ? null : activeWork.id)}
                  >
                    {selectedId === activeWork.id ? 'Return volume to shelf' : 'Pull off shelf to inspect'}
                  </button>
                </div>

                <div className="qw-v3__byob">
                  <input ref={fileInput} type="file" accept=".txt,.md,.epub,.pdf,.docx" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={onFile} />
                  <button type="button" className="qw-v3__byob-btn" onClick={() => fileInput.current?.click()}>
                    + Bring your own book (EPUB / PDF / TXT)
                  </button>
                  <p className="qw-v3__byob-note">{uploadNote ?? 'Simulated: binds a personal cloth volume locally.'}</p>
                  {uploads.length > 0 && (
                    <div className="qw-v3__uploads">
                      {uploads.map((u) => (
                        <span key={u.id} className="qw-v3__upload-chip" style={{ borderColor: u.foil }}>{u.title}</span>
                      ))}
                    </div>
                  )}
                </div>
              </aside>
            )}
          </div>
        </section>

        {/* Below-the-fold: Tactile Complete Editions Catalogue */}
        <section className="qw-v3__catalogue" aria-labelledby="v3-cat-title">
          <div className="qw-v3__catalogue-inner">
            <div className="qw-v3__cat-head">
              <div>
                <p className="qw-v3__eyebrow">Complete First Series</p>
                <h2 id="v3-cat-title" className="qw-v3__cat-title">Every volume, open to your choices.</h2>
              </div>
              <p className="qw-v3__cat-note">Click any edition to step straight into its title page and Ex libris bookplate.</p>
            </div>

            <ul className="qw-v3__grid">
              {filtered.map((w) => (
                <li key={w.id} className="qw-v3__card">
                  <button
                    type="button"
                    className="qw-v3__card-btn"
                    onMouseEnter={() => setHoveredId(w.id)}
                    onClick={() => void openBook(w.id)}
                    aria-label={`Open ${w.title} by ${w.author}`}
                  >
                    <BookCover work={w} size="md" />
                    <div className="qw-v3__card-meta">
                      <span className="qw-v3__card-no">No. {seriesNumber(w.id)} · {GENRE_SHORT[w.genre]}</span>
                      <strong>{w.title}</strong>
                      <small>{w.author} · {w.year}</small>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
    </div>
  );
}
