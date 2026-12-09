import { useEffect, useRef, useState } from 'react';
import { IconBack, IconNext } from '../../design-system/icons';
import { useLibrary } from '../../state/library';
import { useSession } from '../../state/session';
import { adapters } from '../../adapters';
import { SAMPLE_MILESTONES, SAMPLE_PLAYTHROUGHS } from '../../fixtures/journal';
import { Flipbook, type BookPhase } from './flipbook/flipbook';
import { SPREADS, drawJournal } from './pages';

/**
 * The desk journal as a real book: it sleeps on the desk until you come near, stirs and glows, and
 * opens with light spilling from its pages. Drag across a page, or use the arrows, to turn it.
 * Built on the Book of Qbject flipbook (MIT, see flipbook/NOTICE.md). Everything it shows is also in
 * the list view ("Read as a list"), which is what screen readers are pointed to.
 */
export default function JournalBook({ reduced, onClose, onList }: { reduced: boolean; onClose: () => void; onList: () => void }) {
  const host = useRef<HTMLDivElement>(null);
  const openBtn = useRef<HTMLButtonElement>(null);
  const bookRef = useRef<Flipbook | null>(null);
  const kickRef = useRef<() => void>(() => {});
  const [phase, setPhase] = useState<BookPhase>('asleep');
  const [spread, setSpread] = useState(0);
  const [failed, setFailed] = useState(false);
  const stories = useLibrary((s) => s.stories);
  const readerName = useSession((s) => s.reader?.displayName ?? 'a Reader');
  const onListRef = useRef(onList); onListRef.current = onList;

  useEffect(() => {
    const el = host.current; if (!el) return;
    let disposed = false; let raf = 0; let last = performance.now();
    let book: Flipbook | null = null;
    const kick = () => { if (!raf && !disposed) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    const tick = (now: number) => {
      raf = 0; if (!book || disposed) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (book.frame(dt)) raf = requestAnimationFrame(tick);
    };
    kickRef.current = kick;
    const ro = new ResizeObserver(() => { if (book) { book.resize(el.clientWidth, el.clientHeight); kick(); } });
    (async () => {
      const titles = await Promise.all(stories.map((s) => adapters.catalogue.work(s.workId).then((w) => w?.title ?? 'Your story')));
      const when = (t: number) => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
      const faces = await drawJournal({
        readerName,
        saved: stories.map((s, i) => ({ title: titles[i] ?? 'Your story', as: s.character.name, lastRead: when(s.updatedAt) })),
        playthroughs: SAMPLE_PLAYTHROUGHS.map((p) => ({ title: p.title, as: p.as, ending: p.ending })),
        moments: SAMPLE_MILESTONES.map((m) => ({ title: m.title, detail: m.detail, workTitle: m.workTitle })),
      });
      if (disposed) { faces.faces.forEach((t) => t.dispose()); return; }
      book = new Flipbook(faces, reduced);
      bookRef.current = book;
      book.canvas.className = 'absolute inset-0 h-full w-full touch-none';
      book.canvas.setAttribute('aria-hidden', 'true');
      el.prepend(book.canvas);
      book.onPhase = (p) => { setPhase(p); kick(); };
      book.onSpread = (s) => setSpread(s);
      const resize = () => { book!.resize(el.clientWidth, el.clientHeight); kick(); };
      resize();
      ro.observe(el);
      // On touch there is no hover: the book stirs by itself after a moment.
      if (window.matchMedia('(pointer: coarse)').matches || reduced) window.setTimeout(() => { book?.setNear(true); }, reduced ? 0 : 600);
      kick();
    })().catch(() => { if (!disposed) { setFailed(true); onListRef.current(); } });

    let drag: { id: number; x: number; sx: number } | null = null;
    const onMove = (e: PointerEvent) => {
      if (!book) return;
      if (drag && drag.id === e.pointerId) { book.dragBy(e.clientX - drag.sx); kick(); return; }
      // Coming near the book wakes it.
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - r.left) / r.width - 0.5, dy = (e.clientY - r.top) / r.height - 0.5;
      book.setNear(Math.hypot(dx, dy * 1.2) < 0.38); kick();
    };
    const onDown = (e: PointerEvent) => {
      if (!book) return;
      if (book.phase !== 'open') return;
      drag = { id: e.pointerId, x: e.clientX, sx: e.clientX }; book.dragStart();
    };
    const onUp = (e: PointerEvent) => {
      if (!book) return;
      if (drag && drag.id === e.pointerId) {
        const moved = Math.abs(e.clientX - drag.sx) > 8; drag = null;
        if (moved) book.dragEnd();
        else { book.dragEnd(); const r = el.getBoundingClientRect(); book.turn(e.clientX - r.left > r.width / 2 ? 1 : -1); }
        kick(); return;
      }
      if (book.phase === 'asleep' || book.phase === 'awake') { book.open(); kick(); }
    };
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', () => { drag = null; book?.dragEnd(); kick(); });
    return () => {
      disposed = true; cancelAnimationFrame(raf); ro.disconnect();
      el.removeEventListener('pointermove', onMove); el.removeEventListener('pointerdown', onDown); el.removeEventListener('pointerup', onUp);
      book?.canvas.remove(); book?.dispose(); bookRef.current = null;
    };
  }, [reduced, readerName, stories]);

  useEffect(() => { openBtn.current?.focus(); }, []);

  const turn = (d: 1 | -1) => { bookRef.current?.turn(d); kickRef.current(); };
  const open = () => { bookRef.current?.open(); kickRef.current(); };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); onClose(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); if (phase === 'open') turn(1); else open(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); turn(-1); }
  };
  const isOpen = phase === 'open';

  return (
    <div role="dialog" aria-modal="true" aria-label="Your journal book" onKeyDown={onKey}
      className="fixed inset-0 z-40 flex flex-col bg-[radial-gradient(ellipse_at_50%_45%,rgb(60_34_20/0.55),rgb(8_5_10/0.92)_70%)] backdrop-blur-sm">
      <div ref={host} className={`relative flex-1 ${isOpen ? 'cursor-grab' : 'cursor-pointer'}`}>
        {!isOpen && !failed && (
          <p className="pointer-events-none absolute inset-x-0 bottom-6 text-center font-display text-lg italic text-parchment-dim" aria-hidden="true">
            {phase === 'asleep' ? 'Your journal rests on the desk…' : phase === 'awake' ? 'Tap the journal to open it' : ''}
          </p>
        )}
      </div>
      <p className="sr-only" aria-live="polite">{isOpen ? `Showing: ${SPREADS[spread] ?? ''}.` : ''}</p>
      <div className="flex flex-wrap items-center justify-center gap-2 bg-night/70 px-3 py-3">
        {!isOpen ? (
          <button ref={openBtn} type="button" className="qw-btn qw-btn--ember min-h-11 rounded-[2px] px-5" onClick={open}>Open the journal</button>
        ) : (
          <>
            <button type="button" className="qw-btn qw-btn--quiet min-h-11 rounded-[2px] px-4" onClick={() => turn(-1)} disabled={spread <= 1} aria-label="Previous page"><IconBack /> <span aria-hidden="true">Back</span></button>
            <span className="min-w-[9rem] text-center font-display text-sm text-parchment-dim" aria-hidden="true">{SPREADS[spread]}</span>
            <button type="button" className="qw-btn qw-btn--quiet min-h-11 rounded-[2px] px-4" onClick={() => turn(1)} disabled={spread >= SPREADS.length - 2} aria-label="Next page"><span aria-hidden="true">Next</span> <IconNext /></button>
          </>
        )}
        <button type="button" className="qw-btn qw-btn--quiet min-h-11 rounded-[2px] px-4" onClick={onList}>Read as a list</button>
        <button type="button" className="qw-btn qw-btn--quiet min-h-11 rounded-[2px] px-4" onClick={onClose}>Return to my chair</button>
      </div>
    </div>
  );
}
