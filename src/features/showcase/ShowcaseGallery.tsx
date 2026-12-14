import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router';
import { Wordmark } from '../../design-system/Wordmark';
import { useSession } from '../../state/session';
import './showcase.css';

interface VariationCard {
  id: 'v1' | 'v2' | 'v3';
  num: string;
  tag: string;
  title: string;
  subtitle: string;
  preview: string;
  accent: string;
  entryTo: string;
  directTo: string;
  directLabel: string;
  highlights: string[];
}

const CARDS: VariationCard[] = [
  {
    id: 'v1',
    num: '01',
    tag: 'Blender Cycles + React Three Fiber',
    title: 'The Baked-Light 3D Nook',
    subtitle: 'A single true-geometry Edwardian study modeled & ray-traced in Blender—no depth-map warping, no blurred seams.',
    preview: '/art/variations/v1-render-check.jpg',
    accent: '#D4A84B',
    entryTo: '/v1',
    directTo: '/v1/nook',
    directLabel: 'Enter 3D Nook directly',
    highlights: [
      'True 90° camera swing from armchair to floor-to-ceiling walnut bookcase',
      'Procedural 3D hardcover volumes with crisp spine typography & pull-out inspection',
      '5 recessed 3D miniature book-nook worlds nestled inside the walnut shelf arches',
      'Interactive desk lamp, flipping hourglass, spinning armillary, rolling ladder & live fire',
    ],
  },
  {
    id: 'v2',
    num: '02',
    tag: 'Painterly 2.5D Illustrated Sanctuary',
    title: 'The Living Illustrated Diorama',
    subtitle: 'Cohesive oil-and-gouache vignettes inspired by Strange Horticulture & Book of Hours—zero gibberish text, zero stretching.',
    preview: '/art/variations/diorama-study.webp',
    accent: '#2E6F52',
    entryTo: '/v2',
    directTo: '/v2/nook',
    directLabel: 'Enter Illustrated Study',
    highlights: [
      'Five unified painterly vignettes (Study, Bookshelf, Desk, Window, Hearth)',
      'Real-time Canvas atmospheric engine: hearth glow, rising embers, dust motes, rain & snow',
      'Interactive bookshelf alcoves, live open-book desk journal & ambient WebAudio mixer',
      'Silky smooth on every laptop & phone—no heavy 3D shader compromises',
    ],
  },
  {
    id: 'v3',
    num: '03',
    tag: 'Folio Society / Penguin Classics Flagship',
    title: 'The Editorial 3D Bookshop',
    subtitle: 'Reading-first luxury publishing house centered on a tactile, studio-lit 3D interactive hardcover bookshelf.',
    preview: '/art/variations/landing-doors.webp',
    accent: '#8C2336',
    entryTo: '/v3',
    directTo: '/v3',
    directLabel: 'Open the 3D Bookshop',
    highlights: [
      'Full-bleed studio-lit 3D hardcover library with rounded cloth spines & gold tooling',
      'Smooth Casebound-style peek-lift, pull-out & interactive 3D cover inspection',
      'Instant genre curation, Bring-Your-Own-Book linen volume & ambient hearth soundscape',
      'Direct handoff into marbled-endpaper setup sheets & OpenPageFlip literary reader',
    ],
  },
];

export function ShowcaseGallery() {
  const navigate = useNavigate();
  const { reader, enterAsGuest } = useSession();

  useEffect(() => {
    document.title = 'Quillwalk · Three Frontend Architecture Variations';
  }, []);

  const openDirect = async (to: string) => {
    if (!reader) await enterAsGuest();
    navigate(to);
  };

  return (
    <div className="qw-gallery">
      <div className="qw-gallery__grain" aria-hidden="true" />
      <header className="qw-gallery__header">
        <div className="qw-gallery__header-inner">
          <Wordmark className="qw-gallery__logo" />
          <span className="qw-gallery__badge">3 Complete Builds · Zero AI Slop</span>
        </div>
      </header>

      <main id="main" className="qw-gallery__main">
        <section className="qw-gallery__hero">
          <p className="qw-gallery__kicker">Quillwalk Frontend Lab · Architecture Showcase</p>
          <h1 className="qw-gallery__title">
            Three complete ways to step inside a <em>living novel</em>.
          </h1>
          <p className="qw-gallery__lede">
            Each variation below is a full, playable website sharing the upgraded Penguin-inspired Book Setup
            (fixed marbled endpaper flip) and OpenPageFlip Reader (now with Night Ink, Sepia, and typography settings)—using
            clean Dark Academia editorial panels and zero gibberish background art.
          </p>
        </section>

        <section className="qw-gallery__grid" aria-label="Three frontend variations">
          {CARDS.map((card) => (
            <article key={card.id} className="qw-vcard" style={{ ['--card-accent' as string]: card.accent }}>
              <div className="qw-vcard__media">
                <img
                  src={card.preview}
                  alt={card.title}
                  loading="eager"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = '/art/variations/landing-doors.webp';
                  }}
                />
                <div className="qw-vcard__scrim" aria-hidden="true" />
                <span className="qw-vcard__num">Variation {card.num}</span>
                <span className="qw-vcard__tag">{card.tag}</span>
              </div>

              <div className="qw-vcard__body">
                <h2 className="qw-vcard__title">{card.title}</h2>
                <p className="qw-vcard__sub">{card.subtitle}</p>
                <ul className="qw-vcard__list">
                  {card.highlights.map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ul>

                <div className="qw-vcard__actions">
                  <Link to={card.entryTo} className="qw-btn qw-btn--ember qw-vcard__primary">
                    Launch {card.id.toUpperCase()} Experience
                  </Link>
                  {card.directTo !== card.entryTo && (
                    <button
                      type="button"
                      className="qw-btn qw-btn--brass qw-vcard__secondary"
                      onClick={() => void openDirect(card.directTo)}
                    >
                      {card.directLabel}
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </section>

        <section className="qw-gallery__footer-note">
          <div>
            <h3>Shared upgrades across all three builds</h3>
            <p>
              Every variation removes the 9-sliced wooden PNG borders, eliminates AI-gibberish book spines, fixes the backwards
              mirrored cover flip with marbled endpapers, adds a full Reader Settings drawer (Parchment / Sepia / Night Ink +
              typeface &amp; line spacing), and connects cleanly to the branching Chapter One story engine.
            </p>
          </div>
          <p className="qw-gallery__hint">
            Tip: Once inside any variation, use the discreet <strong>Switch variation</strong> pill in the bottom-left corner
            to compare all three side-by-side without losing your reader session.
          </p>
        </section>
      </main>
    </div>
  );
}
