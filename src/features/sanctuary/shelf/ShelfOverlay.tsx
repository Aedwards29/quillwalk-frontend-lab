import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useShelf } from '../../../state/shelf';
import type { CameraPose } from '../rooms';
// No three.js here: this file is in the initial bundle. The slot projection is loaded with the scene chunk.
import { readerRect } from './rects';

const viewport = () => ({ width: window.innerWidth, height: window.innerHeight });
const px = (r: { left: number; top: number; width: number; height: number }) =>
  ({ left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });

/** Focus a book's link (or the first one) in the Bookshelf panel once it has rendered. */
export function focusShelfBook(workId?: string, tries = 60) {
  const el = document.querySelector<HTMLElement>(workId ? `[data-work-id="${CSS.escape(workId)}"]` : '[data-work-id]');
  if (el) { el.focus(); return; }
  if (tries > 0) requestAnimationFrame(() => focusShelfBook(workId, tries - 1));
}

/** The card beside a pulled book: cover inspection for genre books, a title for decorative ones. */
export function ShelfCard() {
  const pulled = useShelf((s) => s.pulled);
  const phase = useShelf((s) => s.phase);
  const heading = useRef<HTMLHeadingElement>(null);
  const openBtn = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (phase === 'inspect') (openBtn.current ?? heading.current)?.focus(); }, [phase]);
  if (!pulled) return null;
  const busy = phase !== 'inspect';
  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <h2 id="nook-panel-title" ref={heading} tabIndex={-1} className="text-2xl">
          {pulled.kind === 'work' ? pulled.work.title : pulled.title}
        </h2>
      </div>
      {pulled.kind === 'work' ? (
        <>
          <p className="mt-1 text-sm text-parchment-dim">{pulled.work.author}, {pulled.work.year}</p>
          <p className="mt-3 text-parchment">{pulled.work.blurb}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button ref={openBtn} type="button" className="qw-btn qw-btn--ember" disabled={busy} onClick={() => useShelf.getState().open()}>Open the book</button>
            <button type="button" className="qw-btn qw-btn--brass" disabled={phase === 'in' || phase === 'open' || phase === 'morph'} onClick={() => useShelf.getState().putBack()}>Put it back</button>
          </div>
        </>
      ) : (
        <>
          <p className="mt-3 text-parchment-dim">An old volume from the nook’s own shelves. There is no story inside it yet.</p>
          <div className="mt-4">
            <button type="button" className="qw-btn qw-btn--brass" disabled={phase === 'in'} onClick={() => useShelf.getState().putBack()}>Put it back</button>
          </div>
        </>
      )}
      <p className="sr-only" role="status">{phase === 'out' ? 'Taking the book from the shelf.' : phase === 'open' ? 'Opening the book.' : ''}</p>
    </div>
  );
}

/** Morph from the open book on screen into the reader's rectangle, then hand over to the book view. */
export function ShelfMorph({ reduced }: { reduced: boolean }) {
  const navigate = useNavigate();
  const phase = useShelf((s) => s.phase);
  const from = useShelf((s) => s.fromRect);
  const pulled = useShelf((s) => s.pulled);
  const el = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (phase !== 'morph' || !from || pulled?.kind !== 'work' || !el.current) return;
    const to = readerRect(viewport());
    const id = pulled.work.id;
    const go = () => navigate(`/book/${id}`, { state: { fromShelf: id } });
    if (reduced || typeof el.current.animate !== 'function') { go(); return; }
    const anim = el.current.animate([
      { ...px(from), borderRadius: '4px', opacity: 0.9 },
      { ...px(to), borderRadius: '10px', opacity: 1 },
    ], { duration: 650, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' });
    anim.onfinish = go;
    return () => anim.cancel();
  }, [phase, from, pulled, reduced, navigate]);
  if (phase !== 'morph' || !from || pulled?.kind !== 'work') return null;
  return <div ref={el} aria-hidden="true" className="qw-morph" style={{ ...px(from), ['--cloth' as string]: pulled.work.cover.cloth }} />;
}

/** Coming back from a book: the page shrinks back into its slot on the shelf, then focus returns to that book. */
export function ShelfReturn({ workId, pose, animate, onDone }: { workId: string; pose: CameraPose; animate: boolean; onDone(): void }) {
  const el = useRef<HTMLDivElement>(null);
  const works = useShelf((s) => s.works);
  const [start] = useState(() => readerRect(viewport()));
  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => { const t = window.setTimeout(() => setTimedOut(true), 1500); return () => window.clearTimeout(t); }, []);
  useLayoutEffect(() => {
    if (!animate) { onDone(); return; }
    const slot = works.findIndex((w) => w.id === workId);
    if (slot < 0 && !timedOut) return;
    const node = el.current;
    if (!node || typeof node.animate !== 'function' || slot < 0) { onDone(); return; }
    let anim: Animation | null = null; let live = true;
    void import('./layout').then(({ slotRect }) => {
      if (!live) return;
      const to = slotRect(slot, pose, viewport());
      anim = node.animate([
      { ...px(start), opacity: 1, borderRadius: '10px' },
      { ...px(to), opacity: 0.85, borderRadius: '3px', offset: 0.85 },
      { ...px(to), opacity: 0, borderRadius: '3px' },
      ], { duration: 800, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' });
      anim.onfinish = onDone;
    });
    return () => { live = false; anim?.cancel(); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [works, timedOut, animate]);
  if (!animate) return null;
  return <div ref={el} aria-hidden="true" className="qw-morph qw-morph--return" style={px(start)} />;
}
