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

const LAMP_CYCLE: IndoorLampMode[] = ['warm', 'dim', 'off'];
const LAMP_LABEL: Record<IndoorLampMode, string> = {
  warm: 'Lamp: Warm',
  dim: 'Lamp: Dim',
  off: 'Lamp: Off',
};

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
  const [shelfExtend, setShelfExtend] = useState(0);
  const [webgl] = useState(hasWebGL);
  const stageRef = useRef<HTMLDivElement>(null);
  const extendRef = useRef(0);
  extendRef.current = shelfExtend;

  const dragRot = useRef({ x: 0, y: 0 });
  const dragging = useRef<{ active: boolean; sx: number; sy: number; ox: number; oy: number }>({
    active: false,
    sx: 0,
    sy: 0,
    ox: 0,
    oy: 0,
  });

  // Mouse-wheel scroll over the 3D room physically extends & glides the walnut bookshelf (hands off smoothly to page scroll at 0% / 100%)
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (activeId) return; // Don't hijack scroll while inspecting a pulled book
      // Use horizontal delta if present, otherwise vertical wheel delta
      const raw = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(raw) < 1) return;
      const cur = extendRef.current;
      // Hand off cleanly to normal page scroll once at either end
      if (raw > 0 && cur >= 0.995) return;
      if (raw < 0 && cur <= 0.005) return;

      e.preventDefault();
      const next = Math.max(0, Math.min(1, cur + raw * 0.0014));
      extendRef.current = next;
      setShelfExtend(next);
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

  const handleSelect = (id: string | null) => {
    dragRot.current = { x: 0, y: 0 };
    onSelect(id);
  };

  const cycleLamp = () => {
    setLampMode((cur) => LAMP_CYCLE[(LAMP_CYCLE.indexOf(cur) + 1) % LAMP_CYCLE.length]!);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!activeId) return;
    dragging.current = {
      active: true,
      sx: e.clientX,
      sy: e.clientY,
      ox: dragRot.current.y,
      oy: dragRot.current.x,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current.active) return;
    const dx = (e.clientX - dragging.current.sx) * 0.0065;
    const dy = (e.clientY - dragging.current.sy) * 0.0045;
    dragRot.current = {
      x: Math.max(-0.32, Math.min(0.32, dragging.current.oy + dy)),
      y: Math.max(-0.85, Math.min(0.85, dragging.current.ox + dx)),
    };
  };

  const onPointerUp = () => {
    dragging.current.active = false;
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
          Close the blinds, change the weather outside the window, click any hardcover to step inside, or{' '}
          <strong>scroll the wheel</strong> to extend your walnut shelf.
        </p>
      </div>

      {/* Full-bleed Real-Time 3D Study Room (Window + Blinds + Outside Weather + Extendable Bookshelf) */}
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
              shelfExtend={shelfExtend}
              reduced={reduced}
              dragRot={dragRot}
              onHover={setHoveredId}
              onSelect={handleSelect}
              onScrollToStore={onScrollToStore}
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

        {/* Whisper-quiet hover caption for books or extended shelf bays */}
        {!activeEntry && hoveredId === '__store_bay__' && (
          <div className="qw-glass-caption" aria-live="polite">
            <span className="qw-glass-caption__tag">EXTENDED BAY</span>
            <strong>Open Collector Shelf</strong>
            <span className="qw-glass-caption__sub">Click to browse the Bookshop →</span>
          </div>
        )}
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

      {/* REFRACTIVE STUDIO GLASS DOCK: Window Weather · 3D Blinds · Indoor Lamp · Shelf Scroll/Extend */}
      <div className="qw-studio-dock-wrap">
        <div className="qw-studio-dock" role="region" aria-label="Window weather, blinds, indoor lighting, and shelf extension controls">
          {/* Outside Window Weather */}
          <div className="qw-studio-dock__group" role="group" aria-label="Outside window weather">
            <span className="qw-studio-dock__lbl">Window</span>
            <div className="qw-studio-dock__pills">
              {WEATHER_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`qw-studio-pill ${weather === opt.id ? 'is-active' : ''}`}
                  aria-pressed={weather === opt.id}
                  onClick={() => onWeatherChange(opt.id)}
                >
                  <span aria-hidden="true">{opt.glyph}</span>
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          <span className="qw-studio-dock__sep" aria-hidden="true" />

          {/* Physical 3D Venetian Blinds Slider */}
          <label className="qw-studio-blinds" title="Lower and tilt the 3D Venetian window blinds">
            <span className="qw-studio-dock__lbl">Blinds</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={blinds}
              onChange={(e) => setBlinds(parseFloat(e.target.value))}
              aria-label="Close or open 3D window blinds"
            />
          </label>

          {/* Independent Indoor Brass Shelf Lamp */}
          <button
            type="button"
            className={`qw-studio-pill ${lampMode !== 'off' ? 'is-active' : ''}`}
            onClick={cycleLamp}
            title="Cycle indoor brass shelf lighting (Warm / Dim / Off)"
          >
            <span aria-hidden="true">✦</span>
            <span>{LAMP_LABEL[lampMode]}</span>
          </button>

          <span className="qw-studio-dock__sep" aria-hidden="true" />

          {/* Mouse-Scroll Shelf Extension Slider */}
          <label className="qw-studio-blinds" title="Scroll wheel over the room or drag to extend the walnut bookshelf">
            <span className="qw-studio-dock__lbl">Extend</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={shelfExtend}
              onChange={(e) => setShelfExtend(parseFloat(e.target.value))}
              aria-label="Extend and scroll along the 3D walnut bookshelf"
            />
          </label>

          <div className="qw-studio-dock__cta">
            <button type="button" className="qw-studio-pill qw-studio-pill--journal" onClick={onOpenJournal}>
              <span aria-hidden="true">❖</span>
              <span>Journal</span>
            </button>
          </div>
        </div>

        {/* Clean Volume Quick-Index Strip */}
        <div className="qw-studio-index" role="tablist" aria-label="Volumes on your shelf">
          {entries.map((item) => {
            const isSel = activeId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isSel}
                className={`qw-studio-index__item ${isSel ? 'is-active' : ''} ${item.kind === 'journal' ? 'is-journal' : ''}`}
                onClick={() => handleSelect(isSel ? null : item.id)}
              >
                <span className="qw-studio-index__swatch" style={{ background: item.cloth, borderColor: item.foil }} />
                <span>
                  {item.kind === 'journal'
                    ? 'Journal'
                    : item.title.replace(/^The Adventures of /, '').replace(/^The Wonderful /, '')}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
