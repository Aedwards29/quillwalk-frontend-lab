import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router';
import type { StoryPrefs, WorkSummary } from '../../adapters/contracts';
import { adapters } from '../../adapters';
import { worldFor, type Option } from '../../fixtures/worlds';
import { DEFAULT_PREFS, useLibrary, type CharacterDraft } from '../../state/library';
import { useSession } from '../../state/session';
import { usePreferences, prefersReducedMotion } from '../../state/preferences';
import { RoomBackdrop } from '../../design-system/RoomBackdrop';
import { BookCover } from './BookCover';
import './book.css';

const PAGES = ['Title', 'The world', 'Who you are', 'How you read', 'Prologue'] as const;
/** Gold dust: left %, delay s, duration s (fixed so it looks the same every time). */
const MOTES = [[12, 0, 3.4], [24, 1.1, 2.8], [33, 0.4, 3.9], [41, 2, 3.1], [52, 0.8, 3.6], [60, 1.6, 2.9], [68, 0.2, 4.2], [77, 1.3, 3.3], [86, 2.4, 3.7], [46, 2.9, 3.2], [18, 2.2, 4], [72, 3.1, 2.7]] as const;
const PORTRAIT_TINTS = ['#5a2e22', '#2f4f4f', '#3b3561', '#6b4f1d', '#4a5a2a', '#5c2a4a'];

export function BookPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const reader = useSession((s) => s.reader);
  const reduced = prefersReducedMotion(usePreferences((s) => s.motion));
  const saved = useLibrary((s) => s.drafts[id]);
  const saveDraft = useLibrary((s) => s.saveDraft);
  const createStory = useLibrary((s) => s.createStory);

  const [work, setWork] = useState<WorkSummary | null | undefined>(undefined);
  const location = useLocation();
  // Opened on the 3D shelf already: the cover has been inspected there, so go straight to the pages.
  const fromShelf = (location.state as { fromShelf?: string } | null)?.fromShelf === id;
  const [phase, setPhase] = useState<'cover' | 'opening' | 'pages'>(fromShelf ? 'pages' : 'cover');
  const [page, setPage] = useState(0);
  const [dir, setDir] = useState<'next' | 'prev'>('next');
  const [character, setCharacter] = useState<CharacterDraft | null>(saved?.character ?? null);
  const [prefs, setPrefs] = useState<StoryPrefs>(saved?.prefs ?? DEFAULT_PREFS);
  const [nameError, setNameError] = useState('');
  const [starting, setStarting] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const openBtn = useRef<HTMLButtonElement>(null);
  // The book rests until you come near, then stirs: it lifts, warms and sheds a little gold dust.
  const [awake, setAwake] = useState(false);
  const coverRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (reduced || phase !== 'cover') return;
    if (window.matchMedia('(pointer: coarse)').matches) { const t = window.setTimeout(() => setAwake(true), 600); return () => window.clearTimeout(t); }
    const onMove = (e: PointerEvent) => {
      const r = coverRef.current?.getBoundingClientRect(); if (!r) return;
      const dx = (e.clientX - (r.left + r.width / 2)) / r.width, dy = (e.clientY - (r.top + r.height / 2)) / r.height;
      setAwake(Math.hypot(dx, dy) < 1.4);
    };
    window.addEventListener('pointermove', onMove);
    return () => window.removeEventListener('pointermove', onMove);
  }, [reduced, phase]);

  useEffect(() => { void adapters.catalogue.work(id).then(setWork); }, [id]);
  const world = useMemo(() => (work ? worldFor(work.id, work.genre) : null), [work]);

  useEffect(() => {
    if (!work || !world) return;
    document.title = `Quillwalk · ${work.title}`;
    setCharacter((c) => c ?? { name: reader?.kind === 'demo-account' ? reader.displayName : '', background: world.backgrounds[0]!.id, location: world.locations[0]!.id, relationship: world.relationships[0]!.id, portrait: 0 });
  }, [work, world, reader]);

  const ready = !!(work && world && character);
  useEffect(() => { if (ready && phase === 'cover') openBtn.current?.focus(); }, [phase, ready]);
  useEffect(() => { if (phase === 'pages') headingRef.current?.focus(); }, [phase, page]);

  // Keep the draft as the reader goes, so leaving and returning resumes where they were.
  useEffect(() => { if (work && character) saveDraft(work.id, { character, prefs }); }, [work, character, prefs, saveDraft]);

  if (!reader) return <Navigate to="/" replace />;
  if (work === null) return <Navigate to="/nook" replace />;

  const openBook = (startAt = 0) => {
    setPage(startAt); setDir('next');
    if (reduced) { setPhase('pages'); return; }
    setPhase('opening'); setAwake(true);
    window.setTimeout(() => setPhase('pages'), 1300);
  };

  const go = (to: number) => {
    if (page === 2 && to > page && !character?.name.trim()) { setNameError('Give your character a name to continue.'); return; }
    setNameError('');
    setDir(to > page ? 'next' : 'prev');
    setPage(Math.max(0, Math.min(PAGES.length - 1, to)));
  };

  const begin = async () => {
    if (!work || starting) return;
    setStarting(true);
    try { const story = await createStory(work.id); navigate(`/read/${story.id}`, { state: { intro: true } }); } finally { setStarting(false); }
  };

  return (
    <>
      <RoomBackdrop art="nook" dim focus />
      <header className="fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-3 bg-gradient-to-b from-night/90 to-transparent px-4 py-3">
        <Link to="/nook" state={{ returnBook: id }} className="qw-btn qw-btn--quiet">← Back to the shelf</Link>
        {phase === 'pages' && <p className="hidden text-sm text-parchment-dim sm:block" aria-live="polite">Page {page + 1} of {PAGES.length}: {PAGES[page]}</p>}
      </header>
      <main id="main" className="qw-book">
        {!work || !world || !character ? (
          <p className="text-parchment-dim" role="status">Taking the book down from the shelf…</p>
        ) : phase !== 'pages' ? (
          <div className="qw-book__opening">
            <h1 className="sr-only">{work.title}</h1>
            <div ref={coverRef} className={`qw-book__stage ${awake ? 'qw-book__stage--awake' : ''} ${phase === 'opening' ? 'qw-book__stage--opening' : ''}`}
              onFocus={() => setAwake(true)} onClick={() => phase === 'cover' && openBook(0)} aria-hidden="true">
              <div className="qw-book__inner" />
              <div className="qw-book__spill" />
              <div className={`qw-book__cover-wrap ${phase === 'opening' ? 'qw-book__cover-wrap--open' : ''}`}>
                <BookCover work={work} size="lg" />
              </div>
              {!reduced && (
                <div className="qw-book__motes">
                  {MOTES.map((m, i) => <span key={i} style={{ left: `${m[0]}%`, animationDelay: `${m[1]}s`, animationDuration: `${m[2]}s` }} />)}
                </div>
              )}
            </div>
            <div className="max-w-md">
              <p className="font-display text-xl text-parchment">{work.title}</p>
              <p className="text-parchment-dim">{work.author}, {work.year}</p>
              <p className="mt-3 text-pretty text-parchment-dim">{work.blurb}</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <button ref={openBtn} type="button" className="qw-btn qw-btn--ember" onClick={() => openBook(0)} disabled={phase === 'opening'}>Open the book</button>
              <button type="button" className="qw-btn qw-btn--brass" onClick={() => openBook(PAGES.length - 1)} disabled={phase === 'opening'}>
                Express setup <span className="sr-only">: use suggested character and settings, go straight to the prologue</span>
              </button>
            </div>
          </div>
        ) : (
          <article key={page} className={`qw-page qw-page--enter-${dir}`} aria-labelledby="page-heading">
            <PageBody page={page} work={work} world={world} character={character} setCharacter={setCharacter} prefs={prefs} setPrefs={setPrefs} headingRef={headingRef} nameError={nameError} />
            <nav className="qw-page__folio" aria-label="Pages">
              {page > 0 ? <button type="button" className="qw-ink-btn" onClick={() => go(page - 1)}>← Previous page</button> : <span />}
              <span className="qw-page__count" aria-hidden="true">{page + 1} / {PAGES.length}</span>
              {page < PAGES.length - 1
                ? <button type="button" className="qw-ink-btn qw-ink-btn--primary" onClick={() => go(page + 1)}>Turn the page →</button>
                : <button type="button" className="qw-ink-btn qw-ink-btn--primary" onClick={() => void begin()} disabled={starting} aria-busy={starting}>{starting ? 'Dipping the pen…' : 'Begin Chapter One'}</button>}
            </nav>
          </article>
        )}
      </main>
    </>
  );
}

interface BodyProps {
  page: number; work: WorkSummary; world: ReturnType<typeof worldFor>;
  character: CharacterDraft; setCharacter: (c: CharacterDraft) => void;
  prefs: StoryPrefs; setPrefs: (p: StoryPrefs) => void;
  headingRef: React.RefObject<HTMLHeadingElement | null>; nameError: string;
}

function PageBody({ page, work, world, character, setCharacter, prefs, setPrefs, headingRef, nameError }: BodyProps) {
  const H = ({ children }: { children: ReactNode }) => <h2 id="page-heading" ref={headingRef} tabIndex={-1} className="outline-none">{children}</h2>;
  const set = <K extends keyof CharacterDraft>(k: K, v: CharacterDraft[K]) => setCharacter({ ...character, [k]: v });
  const setP = <K extends keyof StoryPrefs>(k: K, v: StoryPrefs[K]) => setPrefs({ ...prefs, [k]: v });

  switch (page) {
    case 0:
      return (
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <p className="text-sm uppercase tracking-[0.2em] text-[#6b5640]">A living novel</p>
          <H>{work.title}</H>
          <p className="mt-1 italic">after {work.author} ({work.year})</p>
          <p className="mt-8 max-w-sm italic text-[#5c4a38]">&ldquo;{world.epigraph}&rdquo;</p>
          <p className="mt-10 max-w-sm text-sm text-[#6b5640]">{work.rightsNote}</p>
        </div>
      );
    case 1:
      return (<div><H>The world</H>{world.intro.map((p, i) => <p key={i} className="mt-4">{p}</p>)}</div>);
    case 2:
      return (
        <div>
          <H>Who you are</H>
          <p className="mt-2">You enter the story as someone new. The famous characters remain themselves.</p>
          <label className="mt-4 block font-display text-lg text-[#4a2a1a]" htmlFor="char-name">Your character&rsquo;s name</label>
          <input id="char-name" className="qw-input mt-1" maxLength={40} autoComplete="off" value={character.name}
            aria-invalid={!!nameError} aria-describedby={nameError ? 'char-name-error' : undefined}
            onChange={(e) => set('name', e.target.value)} />
          {nameError && <p id="char-name-error" role="alert" className="mt-1 text-[0.95rem] text-[#8a1f1f]">{nameError}</p>}
          <fieldset className="qw-fieldset">
            <legend>Portrait</legend>
            <div className="qw-portraits">
              {PORTRAIT_TINTS.map((tint, i) => (
                <label key={tint} className="qw-choice !rounded-full !p-1">
                  <input type="radio" name="portrait" className="sr-only" checked={character.portrait === i} onChange={() => set('portrait', i)} />
                  <span className="qw-portrait" style={{ background: tint }} aria-hidden="true">{(character.name.trim()[0] ?? '?').toUpperCase()}</span>
                  <span className="sr-only">Seal {i + 1}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <Choices legend="Background" name="background" options={world.backgrounds} value={character.background} onChange={(v) => set('background', v)} />
          <Choices legend="Where you begin" name="location" options={world.locations} value={character.location} onChange={(v) => set('location', v)} />
          <Choices legend="Your place in the story" name="relationship" options={world.relationships} value={character.relationship} onChange={(v) => set('relationship', v)} />
        </div>
      );
    case 3:
      return (
        <div>
          <H>How you read</H>
          <p className="mt-2">You can change these later from the reader&rsquo;s settings.</p>
          <Choices legend="Pace" name="pace" value={prefs.pace} onChange={(v) => setP('pace', v as StoryPrefs['pace'])}
            options={[{ id: 'reading', label: 'Reading', detail: 'Longer passages, fewer decisions.' }, { id: 'adventure', label: 'Adventure', detail: 'Shorter passages, more decisions.' }]} />
          <Choices legend="Tone" name="tone" value={prefs.tone} onChange={(v) => setP('tone', v as StoryPrefs['tone'])}
            options={[{ id: 'dramatic', label: 'Dramatic', detail: 'Period prose, rich description.' }, { id: 'casual', label: 'Casual', detail: 'Plainer, lighter language.' }]} />
          <Choices legend="Faithfulness to the original" name="departure" value={prefs.departure} onChange={(v) => setP('departure', v as StoryPrefs['departure'])}
            options={[{ id: 'faithful', label: 'Faithful', detail: 'Stay close to the book’s events.' }, { id: 'balanced', label: 'Balanced', detail: 'Familiar shape, room to wander.' }, { id: 'free', label: 'Free', detail: 'Your choices can change everything.' }]} />
          <div className="qw-fieldset">
            <label htmlFor="creativity" className="font-display text-lg text-[#4a2a1a]">Creativity: {['Restrained', 'Measured', 'Balanced', 'Inventive', 'Wild'][prefs.creativity]}</label>
            <input id="creativity" type="range" min={0} max={4} step={1} value={prefs.creativity} className="mt-2 w-full accent-[#5a2e22]"
              aria-valuetext={['Restrained', 'Measured', 'Balanced', 'Inventive', 'Wild'][prefs.creativity]}
              onChange={(e) => setP('creativity', Number(e.target.value) as StoryPrefs['creativity'])} />
          </div>
          <label className="qw-choice mt-4">
            <input type="checkbox" checked={prefs.narration} onChange={(e) => setP('narration', e.target.checked)} />
            <span>Read aloud<small>Narration is simulated in this prototype and stays silent.</small></span>
          </label>
        </div>
      );
    default: {
      const bg = world.backgrounds.find((b) => b.id === character.background);
      const loc = world.locations.find((l) => l.id === character.location);
      return (
        <div>
          <H>Prologue</H>
          <p className="mt-2 text-[0.95rem] italic text-[#5c4a38]">{character.name.trim() || 'You'}, {bg?.label.toLowerCase()}, {loc?.label.toLowerCase()}.</p>
          {world.prologue.map((p, i) => <p key={i} className="mt-4">{p}</p>)}
        </div>
      );
    }
  }
}

function Choices({ legend, name, options, value, onChange }: { legend: string; name: string; options: Option[]; value: string; onChange: (v: string) => void }) {
  return (
    <fieldset className="qw-fieldset">
      <legend>{legend}</legend>
      <div className="qw-choices">
        {options.map((o) => (
          <label key={o.id} className="qw-choice">
            <input type="radio" name={name} value={o.id} checked={value === o.id} onChange={() => onChange(o.id)} />
            <span>{o.label}<small>{o.detail}</small></span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
