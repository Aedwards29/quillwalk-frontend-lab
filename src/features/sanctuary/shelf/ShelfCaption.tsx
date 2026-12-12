import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { useShelf } from '../../../state/shelf';
import { SPINE_TITLE } from '../../book/series';
import { FIGURES, WORLDS } from './layout';
import './shelf.css';

/** The words that go with the shelf when it is square on: what the pointer is over, and the caption
 *  (with its way in) for a world, figure or book you have chosen. */
export default function ShelfCaption({ front }: { front: boolean }) {
  const { focus, pulled, hover, books, pull } = useShelf();
  const tip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const move = (e: PointerEvent) => { if (tip.current) tip.current.style.transform = `translate(${e.clientX + 16}px, ${e.clientY + 18}px)`; };
    window.addEventListener('pointermove', move);
    return () => window.removeEventListener('pointermove', move);
  }, []);
  if (!front) return null;
  const world = focus?.kind === 'world' ? WORLDS.find((w) => w.id === focus.id) : null;
  const figure = focus?.kind === 'figure' ? FIGURES.find((f) => f.id === focus.id) : null;
  const held = pulled ? books.find((b) => b.id === pulled) : null;
  const work = world?.work ?? figure?.work ?? (held?.kind === 'work' ? held.id : null);
  const label = world?.label ?? figure?.label ?? held?.title ?? '';
  return (
    <>
      <div ref={tip} aria-hidden="true" className="qw-room-tip qw-shelfview__tip" style={{ opacity: hover ? 1 : 0 }}>{hover}</div>
      {(focus || held) && (
        <div className="qw-shelfview__caption" role="status">
          <p className="qw-shelfview__label">{label}</p>
          {held?.kind === 'upload' && <p className="qw-shelfview__note">Added by you. Reading your own books isn&rsquo;t connected in this prototype.</p>}
          {figure && !figure.work && <p className="qw-shelfview__note">A bronze keepsake of the shelf. It has no story of its own.</p>}
          <div className="qw-shelfview__actions">
            {work && <Link to={`/book/${work}`} className="qw-btn qw-btn--ember">{figure ? `Open ${SPINE_TITLE[work] ?? 'the book'}` : 'Open this book'}</Link>}
            <button type="button" className="qw-btn qw-btn--quiet" onClick={() => { useShelf.setState({ focus: null }); pull(null); }}>{held ? 'Put it back' : 'Back to the shelf'}</button>
          </div>
        </div>
      )}
    </>
  );
}
