import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import './showcase.css';

const VARIATIONS = [
  { id: 'v1', short: 'V1 · 3D Nook', label: 'Variation 1: Cycles-Baked 3D Nook', to: '/v1/nook', home: '/v1' },
  { id: 'v2', short: 'V2 · 2.5D Diorama', label: 'Variation 2: Living Illustrated Diorama', to: '/v2/nook', home: '/v2' },
  { id: 'v3', short: 'V3 · 3D Bookshop', label: 'Variation 3: Editorial 3D Bookshop', to: '/v3', home: '/v3' },
] as const;

/**
 * Discreet floating variation switcher so the reviewer can jump effortlessly between
 * all three complete builds (or back to the comparison gallery) while keeping their session.
 */
export function VariationSwitcher() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  // Hide on the top-level Showcase Gallery itself and inside the full-focus Reader.
  if (pathname === '/' || pathname.startsWith('/read/')) return null;

  const current = VARIATIONS.find((v) => pathname.startsWith(`/${v.id}`));

  return (
    <aside className="qw-switcher" aria-label="Frontend architecture variations">
      {open ? (
        <div className="qw-switcher__panel">
          <div className="qw-switcher__head">
            <span className="qw-switcher__eyebrow">Quillwalk Concepts</span>
            <button type="button" className="qw-switcher__close" onClick={() => setOpen(false)} aria-label="Collapse variation switcher">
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
                  {v.to !== v.home && (
                    <Link to={v.to} onClick={() => setOpen(false)} className="qw-switcher__jump" title={`Jump straight into ${v.short}`}>
                      Enter →
                    </Link>
                  )}
                </div>
              );
            })}
            <Link to="/" onClick={() => setOpen(false)} className="qw-switcher__gallery">
              ← Compare all 3 variations
            </Link>
          </nav>
        </div>
      ) : (
        <button type="button" className="qw-switcher__pill" onClick={() => setOpen(true)}>
          <span className="qw-switcher__dot" aria-hidden="true" />
          <span>{current ? current.short : 'Switch variation'}</span>
          <span className="qw-switcher__chev" aria-hidden="true">▴</span>
        </button>
      )}
    </aside>
  );
}
