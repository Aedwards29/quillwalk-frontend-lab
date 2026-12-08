import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import type { Choice, Passage } from '../../adapters/contracts';
import { adapters } from '../../adapters';
import { FAIL_FLAG } from '../../adapters/mock/story';
import { useLibrary } from '../../state/library';
import { useSession } from '../../state/session';
import { RoomBackdrop } from '../../design-system/RoomBackdrop';
import '../book/book.css';
import './reader.css';

type Request = { beatId: string; choiceId?: string; customText?: string; idempotencyKey: string };
const FONT_KEY = 'qwlab.reader.fontScale';
const SCALES = [0.9, 1, 1.12, 1.25, 1.4];

export function ReaderPage() {
  const { storyId = '' } = useParams();
  const reader = useSession((s) => s.reader);
  const story = useLibrary((s) => s.stories.find((x) => x.id === storyId));
  const touch = useLibrary((s) => s.touch);

  const [title, setTitle] = useState('');
  const [passages, setPassages] = useState<Passage[] | null>(null);
  const [page, setPage] = useState(0);
  const [dir, setDir] = useState<'next' | 'prev'>('next');
  const [streaming, setStreaming] = useState<string[] | null>(null);
  const [error, setError] = useState<{ message: string; retry?: Request } | null>(null);
  const [custom, setCustom] = useState('');
  const [scale, setScale] = useState(() => Number(localStorage.getItem(FONT_KEY) ?? 1) || 1);
  const [failNext, setFailNext] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const busy = streaming !== null;

  const send = useCallback(async (req: Request) => {
    setError(null);
    setStreaming([]);
    setDir('next');
    setPage((p) => p); // stay; the streaming page renders after the last passage
    try {
      for await (const chunk of adapters.story.decide(storyId, req)) {
        if (chunk.type === 'paragraph') setStreaming((s) => [...(s ?? []), chunk.text]);
        else if (chunk.type === 'error') { setError({ message: chunk.message, ...(chunk.retryable ? { retry: req } : {}) }); setStreaming(null); return; }
      }
      const h = await adapters.story.history(storyId);
      setPassages(h);
      setPage(h.length - 1);
      setCustom('');
    } catch {
      setError({ message: 'The page could not be written.', retry: req });
    } finally {
      setStreaming(null);
    }
  }, [storyId]);

  // Load history; a brand-new story writes its first page.
  useEffect(() => {
    if (!story) return;
    let live = true;
    void adapters.catalogue.work(story.workId).then((w) => live && setTitle(w?.title ?? ''));
    void adapters.story.history(storyId).then((h) => {
      if (!live) return;
      setPassages(h);
      if (h.length === 0) void send({ beatId: 'start', idempotencyKey: `${storyId}:start` });
      else setPage(Math.min(story.page ?? h.length - 1, h.length - 1));
    }).catch(() => live && setError({ message: 'This story could not be found on this device.' }));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storyId]);

  useEffect(() => { if (title) document.title = `Quillwalk · ${title}`; }, [title]);
  useEffect(() => { if (passages?.length) touch(storyId, page); }, [page, passages, storyId, touch]);
  useEffect(() => { if (!busy) headingRef.current?.focus(); }, [page, busy]);
  useEffect(() => { localStorage.setItem(FONT_KEY, String(scale)); }, [scale]);

  const turn = useCallback((to: number) => {
    if (!passages) return;
    const next = Math.max(0, Math.min(passages.length - 1, to));
    if (next === page) return;
    setDir(next > page ? 'next' : 'prev'); setPage(next);
  }, [passages, page]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (busy || t.closest('input, textarea, select')) return;
      if (e.key === 'ArrowRight') turn(page + 1);
      if (e.key === 'ArrowLeft') turn(page - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, page, turn]);

  if (!reader) return <Navigate to="/" replace />;
  if (!story) return <Navigate to="/nook" replace />;

  const current = passages?.[page];
  const isLatest = !!passages && page === passages.length - 1;
  const total = (passages?.length ?? 0) + (busy ? 1 : 0);

  const decide = (choice?: Choice) => {
    if (!current || busy) return;
    if (failNext) { localStorage.setItem(FAIL_FLAG, '1'); setFailNext(false); }
    const req: Request = choice
      ? { beatId: current.id, choiceId: choice.id, idempotencyKey: `${storyId}:${current.id}:${choice.id}` }
      : { beatId: current.id, customText: custom.trim(), idempotencyKey: `${storyId}:${current.id}:custom:${custom.trim().toLowerCase()}` };
    void send(req);
  };
  const onCustom = (e: FormEvent) => { e.preventDefault(); if (custom.trim()) decide(); };

  return (
    <>
      <RoomBackdrop art="nook" dim focus />
      <header className="fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-3 bg-gradient-to-b from-night/90 to-transparent px-4 py-3">
        <Link to="/nook" className="qw-btn qw-btn--quiet">← Back to the nook</Link>
        <div className="flex items-center gap-2" role="group" aria-label="Text size">
          <button type="button" className="qw-btn qw-btn--quiet !px-3" onClick={() => setScale(SCALES[Math.max(0, SCALES.indexOf(scale) - 1)] ?? 1)} disabled={scale <= SCALES[0]!}>A<span className="sr-only">: smaller text</span><span aria-hidden="true">−</span></button>
          <button type="button" className="qw-btn qw-btn--quiet !px-3 text-lg" onClick={() => setScale(SCALES[Math.min(SCALES.length - 1, SCALES.indexOf(scale) + 1)] ?? 1)} disabled={scale >= SCALES.at(-1)!}>A<span className="sr-only">: larger text</span><span aria-hidden="true">+</span></button>
        </div>
      </header>

      <main id="main" className="qw-book">
        <article key={busy ? 'streaming' : page} className={`qw-page qw-reader qw-page--enter-${dir}`} style={{ ['--reader-scale' as string]: scale }} aria-labelledby="reader-heading">
          <p className="qw-reader__running">{title}{story.character.name ? ` · ${story.character.name}` : ''}</p>
          <h1 id="reader-heading" ref={headingRef} tabIndex={-1} className="qw-reader__chapter outline-none">
            Chapter One<span className="sr-only">, page {busy ? total : page + 1} of {total}</span>
          </h1>

          {busy ? (
            <div aria-live="polite" aria-busy="true">
              {streaming.map((t, i) => <p key={i} className="qw-reader__para qw-reader__para--new">{t}</p>)}
              <p className="qw-reader__ink" role="status">The ink is still drying…</p>
            </div>
          ) : current ? (
            <>
              {current.decision && <p className="qw-reader__decision">{current.decision.chosen}</p>}
              {current.paragraphs.filter((t) => !t.startsWith('You decide:')).map((t, i) => <p key={i} className="qw-reader__para">{t}</p>)}

              {isLatest && current.choices && current.choices.length > 0 && (
                <section className="qw-reader__choices" aria-labelledby="choices-heading">
                  <h2 id="choices-heading" className="qw-reader__choices-title">What do you do?</h2>
                  <ul>
                    {current.choices.map((c) => (
                      <li key={c.id}><button type="button" className="qw-reader__choice" onClick={() => decide(c)}>{c.text}</button></li>
                    ))}
                  </ul>
                  <form onSubmit={onCustom} className="mt-3">
                    <label htmlFor="custom-action" className="block font-display text-[#4a2a1a]">Or write your own action</label>
                    <div className="mt-1 flex flex-col gap-2 sm:flex-row">
                      <input id="custom-action" className="qw-input" maxLength={200} autoComplete="off" value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="I ask the clerk what he saw…" />
                      <button type="submit" className="qw-ink-btn qw-ink-btn--primary shrink-0" disabled={!custom.trim()}>Write it</button>
                    </div>
                  </form>
                  <label className="mt-3 flex items-center gap-2 text-sm text-[#5c4a38]">
                    <input type="checkbox" checked={failNext} onChange={(e) => setFailNext(e.target.checked)} />
                    Prototype: simulate a lost connection on the next page
                  </label>
                </section>
              )}
              {current.end && (
                <section className="qw-reader__end" aria-label="End of chapter">
                  <p className="font-display text-lg">~ End of Chapter One ~</p>
                  <Link to="/nook" className="qw-ink-btn qw-ink-btn--primary mt-3">Close the book</Link>
                </section>
              )}
            </>
          ) : !error ? (
            <p role="status">Finding your page…</p>
          ) : null}

          {error && (
            <div role="alert" className="qw-reader__error">
              <p>{error.message}</p>
              {error.retry && <button type="button" className="qw-ink-btn mt-2" onClick={() => void send(error.retry!)}>Try again</button>}
            </div>
          )}

          <nav className="qw-page__folio" aria-label="Pages">
            <button type="button" className="qw-ink-btn" onClick={() => turn(page - 1)} disabled={busy || page === 0}>← Previous page</button>
            <span className="qw-page__count" aria-hidden="true">{busy ? total : page + 1} / {Math.max(total, 1)}</span>
            <button type="button" className="qw-ink-btn" onClick={() => turn(page + 1)} disabled={busy || isLatest}>Next page →</button>
          </nav>
        </article>
      </main>
    </>
  );
}
