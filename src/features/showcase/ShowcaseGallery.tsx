import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router';
import { Wordmark } from '../../design-system/Wordmark';
import { useSession } from '../../state/session';
import './showcase.css';

interface VariationCard {
  id: 'v1' | 'v3';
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
    id: 'v3',
    num: '01',
    tag: 'Flagship · 3D Studio Bookshelf & Storefront',
    title: 'The Editorial 3D Bookshop & Library',
    subtitle: 'Studio-lit Three.js bookshelf with volumetric glass ambience, tactile Sketchbook Journal, Otium library shelf, and Collector Bookshop.',
    preview: '/art/variations/reading-hour-day.webp',
    accent: '#C87046',
    entryTo: '/',
    directTo: '/',
    directLabel: 'Open the Flagship Bookshop',
    highlights: [
      'Real-time Three.js hardcover bookshelf with illustrated boards, foil tooling & 5 Studio Glass ambience presets',
      'Interactive Sketchbook Reader’s Journal with Saved Stories, curled page turns & Coming Soon Achievements',
      'Otium-inspired recessed walnut personal library & 14-edition Collector Bookshop with instant shelving',
      'Direct handoff into marbled-endpaper setup sheets & OpenPageFlip literary reader',
    ],
  },
  {
    id: 'v1',
    num: '02',
    tag: 'Blender PBR + React Three Fiber',
    title: 'The Architectural 3D Reading Nook',
    subtitle: 'A true-geometry Edwardian study with carved limestone hearth, smoothly closing velvet curtains, live window weather, and illuminated shelf portals.',
    preview: '/art/variations/v1-render-check.jpg',
    accent: '#D4A84B',
    entryTo: '/v1',
    directTo: '/v1/nook',
    directLabel: 'Enter 3D Nook directly',
    highlights: [
      'True 90° camera swing from armchair to floor-to-ceiling walnut bookcase with non-clashing brass rolling ladder',
      'Volumetric window light shafts, real pleated curtains & live animated worlds/weather outside the mullions',
      '5 recessed 3D miniature book-nook worlds nestled inside the walnut shelf bays',
      'Interactive desk lamp, flipping hourglass, spinning armillary, Sketchbook journal & crackling limestone hearth',
    ],
  },
];

export function ShowcaseGallery() {
  const navigate = useNavigate();
  const { reader, enterAsGuest } = useSession();

  useEffect(() => {
    document.title = 'Quillwalk · Flagship Bookshop & 3D Reading Nook';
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
          <span className="qw-gallery__badge">2 Flagship Experiences</span>
        </div>
      </header>

      <main id="main" className="qw-gallery__main">
        <section className="qw-gallery__hero">
          <p className="qw-gallery__kicker">Quillwalk Frontend Lab · Architecture Showcase</p>
          <h1 className="qw-gallery__title">
            Two refined ways to step inside a <em>living novel</em>.
          </h1>
          <p className="qw-gallery__lede">
            Explore the Flagship Editorial 3D Bookshop &amp; Personal Library alongside the Architectural 3D Reading Nook—sharing
            your owned volumes, Sketchbook Journal, saved stories, and OpenPageFlip reader.
          </p>
        </section>

        <section className="qw-gallery__grid" aria-label="Two frontend experiences" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))' }}>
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
