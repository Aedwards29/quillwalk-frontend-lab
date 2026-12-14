import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import './showcase.css';

const VARIATIONS = [
  { id: 'v3', short: 'Flagship · Bookshop', label: 'Flagship: Reading Shelf, Library & Bookshop', to: '/', home: '/' },
  { id: 'v1', short: '3D Nook · Upgraded', label: '3D Nook: Curtains, Animated Window & Stone Hearth', to: '/v1/nook', home: '/v1/nook' },
  { id: 'v2', short: '2.5D · Diorama', label: '2.5D Study: Living Illustrated Diorama', to: '/v2/nook', home: '/v2/nook' },
] as const;

/**
 * Discreet floating switcher so you can jump effortlessly between the Flagship Bookshop,
 * the Upgraded 3D Nook, and the 2.5D Diorama while keeping your library & session.
 */
export function VariationSwitcher() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  // Hide inside the full-focus Reader and on /showcase.
  if (pathname === '/showcase' || pathname.startsWith('/read/')) return null;

  const current =
    pathname === '/' || pathname.startsWith('/v3')
      ? VARIATIONS[0]
      : VARIATIONS.find((v) => pathname.startsWith(`/${v.id}`));

  return (
    <aside className="qw-switcher" aria-label="Quillwalk views">
      {open ? (
        <div className="qw-switcher__panel">
          <div className="qw-switcher__head">
            <span className="qw-switcher__eyebrow">Quillwalk Views</span>
            <button type="button" className="qw-switcher__close" onClick={() => setOpen(false)} aria-label="Collapse switcher">
              ×
            </button>
          </div>
          <nav className="qw-switcher__list">
            {VARIATIONS.map((v) => {
              const active = current?.id === v.id;
              return (
                <div key={v.id} className={`qw-switcher__item ${active ? 'is-active' : ''}`}>
                  <Link to={v.home} onClick={() => setOpen(false)} className="qw-switcher__link">
                    <strong>{v.short}</strong>
                    <span>{v.label.split(': ')[1]}</span>
                  </Link>
                </div>
              );
            })}
            <Link to="/showcase" onClick={() => setOpen(false)} className="qw-switcher__gallery">
              ← Compare all variations
            </Link>
          </nav>
        </div>
      ) : (
        <button type="button" className="qw-switcher__pill" onClick={() => setOpen(true)}>
          <span className="qw-switcher__dot" aria-hidden="true" />
          <span>{current ? current.short : 'Switch view'}</span>
          <span className="qw-switcher__chev" aria-hidden="true">▴</span>
        </button>
      )}
    </aside>
  );
}
