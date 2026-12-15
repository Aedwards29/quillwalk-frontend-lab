import { Suspense, lazy, useMemo, useRef, useState } from 'react';
import type { StoreEdition } from '../../fixtures/storeCatalogue';
import type { UploadedBook } from '../../state/shelf';
import { GENRE_SHORT } from '../book/series';
import { hasWebGL } from '../sanctuary/webgl';
import type { StudioAmbience, StudioShelfEntry } from './StudioShelfHeroCanvas';

const StudioShelfHeroCanvas = lazy(() =>
  import('./StudioShelfHeroCanvas').then((m) => ({ default: m.StudioShelfHeroCanvas })),
);

export const JOURNAL_SHELF_ID = 'readers-journal';

const AMBIENCE_OPTIONS: { id: StudioAmbience; label: string; glyph: string }[] = [
  { id: 'sunlit', label: 'Sunlit', glyph: '☀' },
  { id: 'golden', label: 'Golden', glyph: '◐' },
  { id: 'rain', label: 'Rain', glyph: '☂' },
  { id: 'candle', label: 'Candle', glyph: '✦' },
  { id: 'moon', label: 'Moon', glyph: '☾' },
];

export function StudioShelfHero({
  ownedEditions,
  uploads,
  savedStoriesCount,
  ambience,
  onAmbienceChange,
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
  ambience: StudioAmbience;
  onAmbienceChange: (mode: StudioAmbience) => void;
  activeId: string | null;
  onSelect: (id: string | null) => void;
  onOpenEdition: (id: string) => void;
  onOpenJournal: () => void;
  onScrollToStore: () => void;
  reduced: boolean;
}) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [blinds, setBlinds] = useState(0.24);
  const [webgl] = useState(hasWebGL);
  const dragRot = useRef({ x: 0, y: 0 });
  const dragging = useRef<{ active: boolean; sx: number; sy: number; ox: number; oy: number }>({
    active: false,
    sx: 0,
    sy: 0,
    ox: 0,
    oy: 0,
  });

  // Build ordered shelf entries: Embossed Leather Reader's Journal stands first alongside all owned & uploaded books!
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
    <section className={`qw-studio-hero qw-studio-hero--${ambience}`} aria-label="Interactive 3D Studio Bookshelf">
      {/* Subtle Studio Glass top masthead */}
      <div className="qw-studio-hero__head">
        <p className="qw-studio-hero__kicker">
          THE QUILLWALK PRESS · {ownedEditions.length + uploads.length} VOLUMES &amp; READER’S JOURNAL
        </p>
        <h1 className="qw-studio-hero__title">
          The Living <em>Shelf</em>
        </h1>
        <p className="qw-studio-hero__sub">
          Pull any hardcover forward to inspect its binding and step inside—or open your leather{' '}
          <button type="button" className="qw-studio-hero__inline-link" onClick={onOpenJournal}>
            Reader’s Journal
          </button>{' '}
          for saved stories &amp; upcoming seals.
        </p>
      </div>

      {/* Real-time Three.js Architectural Bookshelf + Studio Glass Light Shafts */}
      <div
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
                <span>Lighting the studio shelf…</span>
              </div>
            }
          >
            <StudioShelfHeroCanvas
              entries={entries}
              selectedId={activeId}
              hoveredId={hoveredId}
              ambience={ambience}
              blinds={blinds}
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

        {/* Whisper-quiet hover caption when browsing spines */}
        {!activeEntry && hoveredEntry && (
          <div className="qw-glass-caption" aria-live="polite">
            <span className="qw-glass-caption__tag">
              {hoveredEntry.kind === 'journal' ? 'HEIRLOOM JOURNAL' : hoveredEntry.edition ? `NO. ${hoveredEntry.edition.editionNo}` : 'PERSONAL'}
            </span>
            <strong>{hoveredEntry.title}</strong>
            <span className="qw-glass-caption__sub">{hoveredEntry.author}</span>
          </div>
        )}

        {/* Refractive Studio Glass Inspector Card when any book or Journal is pulled forward */}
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

      {/* REFRACTIVE STUDIO GLASS DOCK (Ambience Presets + Interactive Blinds + Volume Quick-Bar) */}
      <div className="qw-studio-dock-wrap">
        <div className="qw-studio-dock" role="region" aria-label="Studio Glass ambience and shelf controls">
          {/* 5 Studio Glass Ambience Lighting Presets */}
          <div className="qw-studio-dock__group" role="group" aria-label="Studio ambience presets">
            <span className="qw-studio-dock__lbl">Ambience</span>
            <div className="qw-studio-dock__pills">
              {AMBIENCE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`qw-studio-pill ${ambience === opt.id ? 'is-active' : ''}`}
                  aria-pressed={ambience === opt.id}
                  onClick={() => onAmbienceChange(opt.id)}
                >
                  <span aria-hidden="true">{opt.glyph}</span>
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          <span className="qw-studio-dock__sep" aria-hidden="true" />

          {/* Interactive Window Blinds Slider (controls live GLSL light shaft slats) */}
          <label className="qw-studio-blinds">
            <span className="qw-studio-dock__lbl">Blinds</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={blinds}
              onChange={(e) => setBlinds(parseFloat(e.target.value))}
              aria-label="Adjust architectural window blinds"
            />
          </label>

          <span className="qw-studio-dock__sep" aria-hidden="true" />

          {/* Quick Actions: Open Journal directly or Browse Bookshop */}
          <div className="qw-studio-dock__cta">
            <button type="button" className="qw-studio-pill qw-studio-pill--journal" onClick={onOpenJournal}>
              <span aria-hidden="true">❖</span>
              <span>Journal</span>
            </button>
            <button type="button" className="qw-studio-pill qw-studio-pill--store" onClick={onScrollToStore}>
              <span>Bookshop →</span>
            </button>
          </div>
        </div>

        {/* Clean Volume Index Strip below dock for 1-click accessibility & keyboard navigation */}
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
                <span>{item.kind === 'journal' ? 'Journal' : item.title.replace(/^The Adventures of /, '').replace(/^The Wonderful /, '')}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
