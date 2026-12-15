import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import type { StoreEdition } from '../../fixtures/storeCatalogue';
import type { UploadedBook } from '../../state/shelf';
import { GENRE_SHORT } from '../book/series';
import { hasWebGL } from '../sanctuary/webgl';
import type { IndoorLampMode, StudioShelfEntry, WindowWeather } from './StudioShelfHeroCanvas';

const StudioShelfHeroCanvas = lazy(() =>
  import('./StudioShelfHeroCanvas').then((m) => ({ default: m.StudioShelfHeroCanvas })),
);

export const JOURNAL_SHELF_ID = 'readers-journal';

const WEATHER_OPTIONS: { id: WindowWeather; label: string; glyph: string }[] = [
  { id: 'sunlit', label: 'Sunlit', glyph: '☀' },
  { id: 'golden', label: 'Sunset', glyph: '◐' },
  { id: 'rain', label: 'Rain', glyph: '☂' },
  { id: 'snow', label: 'Snow', glyph: '❄' },
  { id: 'moon', label: 'Moon', glyph: '☾' },
];

const LAMP_OPTIONS: { id: IndoorLampMode; label: string }[] = [
  { id: 'warm', label: 'Warm Brass' },
  { id: 'dim', label: 'Dim Glow' },
  { id: 'off', label: 'Off' },
];

export function StudioShelfHero({
  ownedEditions,
  uploads,
  savedStoriesCount,
  weather,
  onWeatherChange,
  activeId,
  onSelect,
  onOpenEdition,
  onOpenJournal,
  onScrollToStore,
  reduced,
}: {
  ownedEditions: StoreEdition[];
  uploads: UploadedBook[];
  savedStoriesCount: number;
  weather: WindowWeather;
  onWeatherChange: (mode: WindowWeather) => void;
  activeId: string | null;
  onSelect: (id: string | null) => void;
  onOpenEdition: (id: string) => void;
  onOpenJournal: () => void;
  onScrollToStore: () => void;
  reduced: boolean;
}) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [blinds, setBlinds] = useState(0.16);
  const [lampMode, setLampMode] = useState<IndoorLampMode>('warm');
  const [menuOpen, setMenuOpen] = useState(false);
  const [webgl] = useState(hasWebGL);

  const stageRef = useRef<HTMLDivElement>(null);
  const menuWrapRef = useRef<HTMLDivElement>(null);
  // Continuous unbounded scroll offset for the endless 3D bookshelf belt (centered on owned volumes)
  const scrollTargetRef = useRef(2.4);

  const dragRot = useRef({ x: 0, y: 0 });
  const dragState = useRef<{
    mode: 'none' | 'inspect' | 'shelf';
    sx: number;
    sy: number;
    ox: number;
    oy: number;
    startScroll: number;
    moved: boolean;
  }>({
    mode: 'none',
    sx: 0,
    sy: 0,
    ox: 0,
    oy: 0,
    startScroll: 0,
    moved: false,
  });

  // Close the floating Scene dropdown on outside click or Escape
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: PointerEvent) => {
      if (menuWrapRef.current && !menuWrapRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  // Continuous endless wheel scrolling over the bookshelf band (or horizontal trackpad swipe anywhere on stage)
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (activeId) return; // Don't hijack scroll while inspecting a pulled book
      const rect = el.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
      const relY = (e.clientY - rect.top) / Math.max(1, rect.height);

      const isHorizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.15;
      const inShelfBand = relX >= 0.26 && relY >= 0.34 && relY <= 0.90;

      if (!isHorizontal && !e.shiftKey && !inShelfBand) {
        return; // Allow normal vertical page scroll outside the bookshelf zone
      }

      const raw = isHorizontal ? e.deltaX : e.deltaY;
      if (Math.abs(raw) < 0.8) return;
      e.preventDefault();
      scrollTargetRef.current += raw * 0.0042;
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [activeId]);

  const entries = useMemo<StudioShelfEntry[]>(() => {
    const journal: StudioShelfEntry = {
      kind: 'journal',
      id: JOURNAL_SHELF_ID,
      title: "Reader's Journal",
      author: 'Ex Libris · Personal Ledger',
      subtitle: `${savedStoriesCount} saved ${savedStoriesCount === 1 ? 'story' : 'stories'} · Achievements coming soon`,
      cloth: '#4E2418',
      foil: '#E8BE6A',
      thickness: 1.16,
      heightFactor: 1.02,
    };
    const editions: StudioShelfEntry[] = ownedEditions.map((ed) => ({
      kind: 'edition',
      id: ed.id,
      title: ed.title,
      author: ed.author,
      subtitle: `${GENRE_SHORT[ed.genre]} · ${ed.year} · ${ed.binding}`,
      edition: ed,
      cloth: ed.cover.cloth,
      foil: ed.cover.foil,
      thickness: ed.thickness,
      heightFactor: ed.heightFactor,
    }));
    const personal: StudioShelfEntry[] = uploads.map((u) => ({
      kind: 'upload',
      id: u.id,
      title: u.title,
      author: u.author,
      subtitle: 'Personal Volume · Local Binding',
      upload: u,
      cloth: u.cloth,
      foil: u.foil,
      thickness: 0.96,
      heightFactor: 0.95,
    }));
    return [journal, ...editions, ...personal];
  }, [ownedEditions, uploads, savedStoriesCount]);

  const activeEntry = entries.find((e) => e.id === activeId) ?? null;
  const hoveredEntry = entries.find((e) => e.id === hoveredId) ?? null;
  const activeWeather = WEATHER_OPTIONS.find((w) => w.id === weather) ?? WEATHER_OPTIONS[0]!;

  const handleSelect = (id: string | null) => {
    dragRot.current = { x: 0, y: 0 };
    if (id) {
      // Smoothly bring the selected volume near the center of the endless shelf if chosen from menu
      const idx = entries.findIndex((e) => e.id === id);
      if (idx >= 0) {
        scrollTargetRef.current = idx;
      }
    }
    onSelect(id);
  };

  const nudgeShelf = (deltaSlots: number) => {
    scrollTargetRef.current += deltaSlots;
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activeId) {
      dragState.current = {
        mode: 'inspect',
        sx: e.clientX,
        sy: e.clientY,
        ox: dragRot.current.y,
        oy: dragRot.current.x,
        startScroll: scrollTargetRef.current,
        moved: false,
      };
    } else {
      dragState.current = {
        mode: 'shelf',
        sx: e.clientX,
        sy: e.clientY,
        ox: 0,
        oy: 0,
        startScroll: scrollTargetRef.current,
        moved: false,
      };
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragState.current;
    if (d.mode === 'none') return;
    if (d.mode === 'inspect') {
      const dx = (e.clientX - d.sx) * 0.0065;
      const dy = (e.clientY - d.sy) * 0.0045;
      dragRot.current = {
        x: Math.max(-0.32, Math.min(0.32, d.oy + dy)),
        y: Math.max(-0.85, Math.min(0.85, d.ox + dx)),
      };
    } else if (d.mode === 'shelf') {
      const dx = e.clientX - d.sx;
      if (Math.abs(dx) > 5) d.moved = true;
      if (d.moved) {
        scrollTargetRef.current = d.startScroll - dx * 0.011;
      }
    }
  };

  const onPointerUp = () => {
    dragState.current.mode = 'none';
  };

  return (
    <section className={`qw-studio-hero qw-studio-hero--${weather}`} aria-label="Interactive 3D Reading Room and Bookshelf">
      {/* Quiet Editorial Masthead positioned cleanly above the 3D window & shelf */}
      <div className="qw-studio-hero__head">
        <p className="qw-studio-hero__kicker">
          THE QUILLWALK STUDY · {ownedEditions.length + uploads.length} VOLUMES &amp; READER’S JOURNAL
        </p>
        <h1 className="qw-studio-hero__title">
          The Living <em>Shelf</em>
        </h1>
        <p className="qw-studio-hero__sub">
          Scroll or drag across the walnut shelf to browse endlessly, click any hardcover to open, or adjust weather &amp; blinds in <strong>Scene</strong>.
        </p>
      </div>

      {/* Full-bleed Real-Time 3D Study Room (Window + Blinds + Outside Weather + Endless Bookshelf) */}
      <div
        ref={stageRef}
        className={`qw-studio-hero__stage ${activeId ? 'is-inspecting' : ''}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
      >
        {webgl ? (
          <Suspense
            fallback={
              <div className="qw-studio-hero__loading">
                <span>Preparing the reading room…</span>
              </div>
            }
          >
            <StudioShelfHeroCanvas
              entries={entries}
              selectedId={activeId}
              hoveredId={hoveredId}
              weather={weather}
              lampMode={lampMode}
              blinds={blinds}
              scrollTargetRef={scrollTargetRef}
              reduced={reduced}
              dragRot={dragRot}
              onHover={setHoveredId}
              onSelect={handleSelect}
            />
          </Suspense>
        ) : (
          <div className="qw-studio-hero__fallback">
            {entries.map((item) => (
              <button
                key={item.id}
                type="button"
                className="qw-studio-fallback-spine"
                style={{ background: item.cloth, borderColor: item.foil }}
                onClick={() => (item.kind === 'journal' ? onOpenJournal() : handleSelect(item.id))}
              >
                <span>{item.title}</span>
              </button>
            ))}
          </div>
        )}

        {/* Whisper-quiet hover caption when pointing at a book on the endless shelf */}
        {!activeEntry && hoveredEntry && (
          <div className="qw-glass-caption" aria-live="polite">
            <span className="qw-glass-caption__tag">
              {hoveredEntry.kind === 'journal'
                ? 'HEIRLOOM JOURNAL'
                : hoveredEntry.edition
                  ? hoveredEntry.edition.editionNo.toUpperCase()
                  : 'PERSONAL'}
            </span>
            <strong>{hoveredEntry.title}</strong>
            <span className="qw-glass-caption__sub">{hoveredEntry.author}</span>
          </div>
        )}

        {/* Floating Refractive Studio Glass Inspector Card when a book or Journal is pulled forward */}
        {activeEntry && (
          <aside className="qw-glass-inspector" aria-label={`Inspecting ${activeEntry.title}`}>
            <div className="qw-glass-inspector__top">
              <span className="qw-glass-inspector__kicker">
                {activeEntry.kind === 'journal'
                  ? 'EX LIBRIS · READER’S JOURNAL'
                  : activeEntry.edition
                    ? `EDITION ${activeEntry.edition.editionNo.toUpperCase()} · ${GENRE_SHORT[activeEntry.edition.genre].toUpperCase()}`
                    : 'PERSONAL BINDING'}
              </span>
              <button
                type="button"
                className="qw-glass-inspector__close"
                onClick={() => handleSelect(null)}
                aria-label="Return volume to shelf"
                title="Return to shelf"
              >
                ×
              </button>
            </div>

            <h2 className="qw-glass-inspector__title">{activeEntry.title}</h2>
            <p className="qw-glass-inspector__author">{activeEntry.author}</p>

            {activeEntry.kind === 'journal' ? (
              <>
                <p className="qw-glass-inspector__blurb">
                  Your stitched parchment field-book—housing every saved chapter in progress alongside the upcoming heraldic seal collection.
                </p>
                <div className="qw-glass-inspector__chips">
                  <span>{savedStoriesCount} Saved {savedStoriesCount === 1 ? 'Story' : 'Stories'}</span>
                  <span>8 Achievements · Coming Soon</span>
                </div>
                <div className="qw-glass-inspector__actions">
                  <button type="button" className="qw-v3-gold-btn" onClick={onOpenJournal}>
                    Open Reader’s Journal →
                  </button>
                  <button type="button" className="qw-v3-outline-btn" onClick={() => handleSelect(null)}>
                    Shelve
                  </button>
                </div>
              </>
            ) : activeEntry.edition ? (
              <>
                <p className="qw-glass-inspector__blurb">{activeEntry.edition.blurb}</p>
                <blockquote className="qw-glass-inspector__quote">
                  {activeEntry.edition.excerpt.replace(/^[“"]+|[”"]+$/g, '')}
                </blockquote>
                <div className="qw-glass-inspector__chips">
                  <span>{activeEntry.edition.binding}</span>
                  <span>{activeEntry.edition.chapters} chapters · {activeEntry.edition.readTime}</span>
                </div>
                <div className="qw-glass-inspector__actions">
                  <button
                    type="button"
                    className="qw-v3-gold-btn"
                    onClick={() => onOpenEdition(activeEntry.edition!.id)}
                  >
                    Step into this book →
                  </button>
                  <button type="button" className="qw-v3-outline-btn" onClick={() => handleSelect(null)}>
                    Return to shelf
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="qw-glass-inspector__blurb">
                  Locally bound personal manuscript resting privately on your shelf.
                </p>
                <div className="qw-glass-inspector__actions">
                  <button type="button" className="qw-v3-outline-btn" onClick={() => handleSelect(null)}>
                    Return to shelf
                  </button>
                </div>
              </>
            )}

            <p className="qw-glass-inspector__hint">Drag gently across the book to catch the foil in studio light.</p>
          </aside>
        )}
      </div>

      {/* Subtle corner shelf-glide arrows & hidden-until-needed Scene Dropdown Menu */}
      <div className="qw-scene-hud">
        {!activeId && (
          <div className="qw-shelf-nav" aria-label="Scroll bookshelf">
            <button
              type="button"
              className="qw-shelf-nav__btn"
              onClick={() => nudgeShelf(-2)}
              aria-label="Scroll shelf left"
              title="Scroll shelf left"
            >
              ‹
            </button>
            <button
              type="button"
              className="qw-shelf-nav__btn"
              onClick={() => nudgeShelf(2)}
              aria-label="Scroll shelf right"
              title="Scroll shelf right"
            >
              ›
            </button>
          </div>
        )}

        <div ref={menuWrapRef} className={`qw-scene-menu ${menuOpen ? 'is-open' : ''}`}>
          {menuOpen && (
            <div className="qw-scene-popover" role="dialog" aria-label="Scene and atmosphere settings">
              <div className="qw-scene-popover__head">
                <span>Study Atmosphere</span>
                <button
                  type="button"
                  className="qw-scene-popover__close"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close scene menu"
                >
                  ×
                </button>
              </div>

              {/* Outside Window Weather */}
              <div className="qw-scene-field">
                <span className="qw-scene-field__lbl">Window Weather</span>
                <div className="qw-scene-weather-grid" role="group" aria-label="Outside window weather">
                  {WEATHER_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`qw-scene-chip ${weather === opt.id ? 'is-active' : ''}`}
                      aria-pressed={weather === opt.id}
                      onClick={() => onWeatherChange(opt.id)}
                    >
                      <span aria-hidden="true">{opt.glyph}</span>
                      <span>{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Physical 3D Venetian Blinds */}
              <label className="qw-scene-field">
                <div className="qw-scene-field__row">
                  <span className="qw-scene-field__lbl">Venetian Blinds</span>
                  <span className="qw-scene-field__val">{Math.round(blinds * 100)}%</span>
                </div>
                <input
                  type="range"
                  className="qw-scene-range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={blinds}
                  onChange={(e) => setBlinds(parseFloat(e.target.value))}
                  aria-label="Close or open 3D window blinds"
                />
              </label>

              {/* Indoor Brass Picture Lamps */}
              <div className="qw-scene-field">
                <span className="qw-scene-field__lbl">Indoor Lamps</span>
                <div className="qw-scene-seg" role="group" aria-label="Indoor lamp brightness">
                  {LAMP_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`qw-scene-chip ${lampMode === opt.id ? 'is-active' : ''}`}
                      aria-pressed={lampMode === opt.id}
                      onClick={() => setLampMode(opt.id)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Accessible Volume Dropdown (replaces cluttered bottom book strip) */}
              <label className="qw-scene-field">
                <span className="qw-scene-field__lbl">Pull a Volume</span>
                <select
                  className="qw-scene-select"
                  value={activeId ?? ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    handleSelect(val || null);
                    if (val) setMenuOpen(false);
                  }}
                >
                  <option value="">Browse shelf freely…</option>
                  {entries.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.kind === 'journal' ? '❖ ' : ''}
                      {item.title}
                    </option>
                  ))}
                </select>
              </label>

              <div className="qw-scene-popover__foot">
                <button
                  type="button"
                  className="qw-scene-foot-btn qw-scene-foot-btn--journal"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenJournal();
                  }}
                >
                  ❖ Reader’s Journal
                </button>
                <button
                  type="button"
                  className="qw-scene-foot-btn"
                  onClick={() => {
                    setMenuOpen(false);
                    onScrollToStore();
                  }}
                >
                  Bookshop ↓
                </button>
              </div>
            </div>
          )}

          <button
            type="button"
            className="qw-scene-trigger"
            aria-expanded={menuOpen}
            aria-haspopup="dialog"
            onClick={() => setMenuOpen((o) => !o)}
          >
            <span className="qw-scene-trigger__glyph" aria-hidden="true">{activeWeather.glyph}</span>
            <span>Scene</span>
            <span className="qw-scene-trigger__meta">{activeWeather.label}</span>
            <span className="qw-scene-trigger__chev" aria-hidden="true">{menuOpen ? '▴' : '▾'}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
