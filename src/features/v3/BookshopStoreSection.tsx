import { useMemo, useState } from 'react';
import {
  STORE_EDITIONS,
  STORE_FILTERS,
  formatPrice,
  getStoreEdition,
  type StoreEdition,
} from '../../fixtures/storeCatalogue';
import { useBookStore } from '../../state/store';
import { GENRE_SHORT } from '../book/series';

/** Tactile 3D-angled illustrated collector book jacket for store cards & spotlight. */
function CollectorJacket({ edition, large = false }: { edition: StoreEdition; large?: boolean }) {
  return (
    <div
      className={`qw-jacket ${large ? 'qw-jacket--lg' : ''}`}
      style={{
        '--cloth': edition.cover.cloth,
        '--foil': edition.cover.foil,
      } as React.CSSProperties}
      aria-hidden="true"
    >
      <div className="qw-jacket__pages" />
      <div className="qw-jacket__cover">
        <img src={edition.coverArt} alt="" className="qw-jacket__art" loading="lazy" />
        <div className="qw-jacket__scrim" />
        <div className="qw-jacket__hinge" />
        <div className="qw-jacket__border" />
        <div className="qw-jacket__copy">
          <div className="qw-jacket__top">
            <span>{edition.editionNo}</span>
            <span>{GENRE_SHORT[edition.genre].toUpperCase()}</span>
          </div>
          <div className="qw-jacket__mid">
            <strong className="qw-jacket__title">{edition.title}</strong>
            <span className="qw-jacket__author">{edition.author}</span>
          </div>
          <span className="qw-jacket__imprint">QUILLWALK</span>
        </div>
      </div>
    </div>
  );
}

export function BookshopStoreSection({
  onOpenEdition,
  onShelvedJump,
}: {
  onOpenEdition: (id: string) => void;
  onShelvedJump: (id: string) => void;
}) {
  const { ownedIds, cartIds, cartOpen, setCartOpen, addToCart, removeFromCart, buyNow, checkoutCart } = useBookStore();
  const [filter, setFilter] = useState<(typeof STORE_FILTERS)[number]['id']>('all');
  const [query, setQuery] = useState('');
  const [previewEdition, setPreviewEdition] = useState<StoreEdition | null>(null);

  const featured = STORE_EDITIONS.find((e) => e.id === 'clockmaker-of-prague') ?? STORE_EDITIONS[0]!;
  const featuredOwned = ownedIds.includes(featured.id);

  const visibleEditions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return STORE_EDITIONS.filter((ed) => {
      if (filter === 'originals' && !ed.isOriginal) return false;
      if (filter === 'classics' && ed.isOriginal) return false;
      if (filter !== 'all' && filter !== 'originals' && filter !== 'classics' && ed.genre !== filter) return false;
      if (q && !ed.title.toLowerCase().includes(q) && !ed.author.toLowerCase().includes(q) && !ed.blurb.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [filter, query]);

  const cartItems = useMemo(
    () => cartIds.map((id) => getStoreEdition(id)).filter((e): e is StoreEdition => Boolean(e)),
    [cartIds],
  );
  const subtotal = cartItems.reduce((sum, e) => sum + e.priceGbp, 0);

  const handleBuyNow = (id: string) => {
    buyNow(id);
    setPreviewEdition(null);
    onShelvedJump(id);
  };

  const handleCheckout = () => {
    const bought = checkoutCart();
    if (bought[0]) onShelvedJump(bought[0]);
  };

  return (
    <section id="bookshop-store" className="qw-v3-section qw-store-wrap" aria-labelledby="store-heading">
      <div className="qw-v3-container">
        <div className="qw-v3-sec-head">
          <div>
            <p className="qw-v3-kicker">THE QUILLWALK BOOKSHOP · STORY STORE</p>
            <h2 id="store-heading" className="qw-v3-h2">
              Collect new worlds for <em>your shelf.</em>
            </h2>
          </div>
          <p className="qw-store__demo-pill">
            Simulated Bookshop · Instant demo checkout adds editions straight to your 3D shelf
          </p>
        </div>

        {/* FEATURED COLLECTOR EDITION BANNER */}
        <article className="qw-store-spotlight">
          <div className="qw-store-spotlight__art">
            <CollectorJacket edition={featured} large />
          </div>
          <div className="qw-store-spotlight__body">
            <div className="qw-store-spotlight__tags">
              <span className="qw-tag qw-tag--gold">{featured.badge ?? 'Featured Edition'}</span>
              <span className="qw-tag">{featured.editionNo} · {featured.binding}</span>
            </div>
            <h3 className="qw-store-spotlight__title">{featured.title}</h3>
            <p className="qw-store-spotlight__by">
              By {featured.author} · {featured.chapters} interactive chapters · {featured.readTime}
            </p>
            <p className="qw-store-spotlight__blurb">{featured.blurb}</p>
            <blockquote className="qw-store-spotlight__excerpt">{featured.excerpt}</blockquote>
            <div className="qw-store-spotlight__cta">
              <span className="qw-store-spotlight__price">
                {featuredOwned ? 'Owned' : formatPrice(featured.priceGbp)}
              </span>
              {featuredOwned ? (
                <button type="button" className="qw-v3-gold-btn" onClick={() => onOpenEdition(featured.id)}>
                  ✓ On your shelf · Read now →
                </button>
              ) : (
                <>
                  <button type="button" className="qw-v3-gold-btn" onClick={() => handleBuyNow(featured.id)}>
                    Buy &amp; add to shelf · {formatPrice(featured.priceGbp)}
                  </button>
                  <button type="button" className="qw-v3-outline-btn" onClick={() => addToCart(featured.id)}>
                    {cartIds.includes(featured.id) ? 'In bag · View bag' : '+ Add to bag'}
                  </button>
                </>
              )}
              <button type="button" className="qw-v3-text-btn" onClick={() => setPreviewEdition(featured)}>
                Read excerpt
              </button>
            </div>
          </div>
        </article>

        {/* FILTER RAIL + SEARCH BAR */}
        <div className="qw-store-controls">
          <div className="qw-store-tabs" role="tablist" aria-label="Filter bookshop catalogue">
            {STORE_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={filter === f.id}
                className={`qw-store-tab ${filter === f.id ? 'is-active' : ''}`}
                onClick={() => setFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>

          <label className="qw-store-search">
            <span className="sr-only">Search stories by title or author</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search titles, authors, worlds…"
              className="qw-store-search__input"
            />
          </label>
        </div>

        {/* BOOKSHOP EDITION CATALOGUE GRID */}
        <div className="qw-store-grid">
          {visibleEditions.map((ed) => {
            const owned = ownedIds.includes(ed.id);
            const inBag = cartIds.includes(ed.id);
            return (
              <article key={ed.id} className={`qw-store-card ${owned ? 'is-owned' : ''}`}>
                <button
                  type="button"
                  className="qw-store-card__visual"
                  onClick={() => setPreviewEdition(ed)}
                  aria-label={`Preview ${ed.title}`}
                >
                  <CollectorJacket edition={ed} />
                  {ed.badge && <span className="qw-store-card__badge">{ed.badge}</span>}
                </button>

                <div className="qw-store-card__info">
                  <div className="qw-store-card__meta">
                    <span>{ed.editionNo} · {GENRE_SHORT[ed.genre]}</span>
                    <span className="qw-store-card__price">
                      {owned ? 'In Library' : formatPrice(ed.priceGbp)}
                    </span>
                  </div>
                  <h3 className="qw-store-card__title">{ed.title}</h3>
                  <p className="qw-store-card__author">{ed.author} · {ed.chapters} ch</p>
                  <p className="qw-store-card__blurb">{ed.blurb}</p>

                  <div className="qw-store-card__actions">
                    {owned ? (
                      <button
                        type="button"
                        className="qw-store-btn qw-store-btn--owned"
                        onClick={() => onOpenEdition(ed.id)}
                      >
                        ✓ On your shelf · Read
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="qw-store-btn qw-store-btn--buy"
                          onClick={() => handleBuyNow(ed.id)}
                        >
                          Buy &amp; shelve
                        </button>
                        <button
                          type="button"
                          className={`qw-store-btn qw-store-btn--bag ${inBag ? 'is-in' : ''}`}
                          onClick={() => (inBag ? setCartOpen(true) : addToCart(ed.id))}
                        >
                          {inBag ? 'In bag' : '+ Bag'}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {visibleEditions.length === 0 && (
          <div className="qw-store-empty">
            <p>No stories matched “{query}”.</p>
            <button type="button" className="qw-v3-outline-btn" onClick={() => { setQuery(''); setFilter('all'); }}>
              Clear filters
            </button>
          </div>
        )}
      </div>

      {/* EDITION EXCERPT PREVIEW MODAL */}
      {previewEdition && (
        <div className="qw-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="preview-title" onClick={() => setPreviewEdition(null)}>
          <div className="qw-modal-card" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="qw-modal-close" aria-label="Close preview" onClick={() => setPreviewEdition(null)}>
              ×
            </button>
            <div className="qw-modal-grid">
              <div className="qw-modal-art">
                <CollectorJacket edition={previewEdition} large />
              </div>
              <div className="qw-modal-body">
                <span className="qw-tag qw-tag--gold">{previewEdition.editionNo} · {previewEdition.binding}</span>
                <h3 id="preview-title" className="qw-modal-title">{previewEdition.title}</h3>
                <p className="qw-modal-author">
                  By {previewEdition.author} · {previewEdition.year} · {previewEdition.chapters} chapters ({previewEdition.readTime})
                </p>
                <p className="qw-modal-blurb">{previewEdition.blurb}</p>
                <div className="qw-modal-excerpt">
                  <span className="qw-modal-excerpt__lbl">Opening Passage</span>
                  <p>{previewEdition.excerpt}</p>
                </div>
                <div className="qw-modal-actions">
                  {ownedIds.includes(previewEdition.id) ? (
                    <button type="button" className="qw-v3-gold-btn" onClick={() => { setPreviewEdition(null); onOpenEdition(previewEdition.id); }}>
                      ✓ On your shelf · Open living novel →
                    </button>
                  ) : (
                    <>
                      <button type="button" className="qw-v3-gold-btn" onClick={() => handleBuyNow(previewEdition.id)}>
                        Buy &amp; add to shelf · {formatPrice(previewEdition.priceGbp)}
                      </button>
                      <button type="button" className="qw-v3-outline-btn" onClick={() => { addToCart(previewEdition.id); setPreviewEdition(null); setCartOpen(true); }}>
                        + Add to bag
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SLIDE-OVER BOOKSHOP BAG & SIMULATED DEMO CHECKOUT DRAWER */}
      {cartOpen && (
        <div className="qw-drawer-backdrop" role="dialog" aria-modal="true" aria-labelledby="bag-heading" onClick={() => setCartOpen(false)}>
          <aside className="qw-bag-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="qw-bag-drawer__head">
              <div>
                <p className="qw-v3-kicker">QUILLWALK BOOKSHOP</p>
                <h3 id="bag-heading" className="qw-bag-drawer__title">Your Bookshop Bag ({cartItems.length})</h3>
              </div>
              <button type="button" className="qw-modal-close" aria-label="Close bag" onClick={() => setCartOpen(false)}>×</button>
            </div>

            {cartItems.length === 0 ? (
              <div className="qw-bag-drawer__empty">
                <p>Your bookshop bag is empty.</p>
                <p className="qw-bag-drawer__hint">Add any Quillwalk Original or Collector Classic to place it straight onto your 3D reading shelf.</p>
              </div>
            ) : (
              <>
                <ul className="qw-bag-list">
                  {cartItems.map((item) => (
                    <li key={item.id} className="qw-bag-item">
                      <img src={item.coverArt} alt="" className="qw-bag-item__thumb" />
                      <div className="qw-bag-item__meta">
                        <strong>{item.title}</strong>
                        <span>{item.author} · {item.binding}</span>
                        <span className="qw-bag-item__price">{formatPrice(item.priceGbp)}</span>
                      </div>
                      <button
                        type="button"
                        className="qw-bag-item__rm"
                        aria-label={`Remove ${item.title}`}
                        onClick={() => removeFromCart(item.id)}
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>

                <div className="qw-bag-drawer__foot">
                  <div className="qw-bag-subtotal">
                    <span>Demo Total</span>
                    <strong>£{subtotal.toFixed(2)}</strong>
                  </div>
                  <p className="qw-bag-disclaimer">
                    Simulated storefront for preview — no payment card or real billing is used. Purchased books appear immediately on your 3D Reading Shelf.
                  </p>
                  <button type="button" className="qw-v3-gold-btn w-full" onClick={handleCheckout}>
                    Complete demo purchase &amp; shelve ({cartItems.length}) →
                  </button>
                </div>
              </>
            )}
          </aside>
        </div>
      )}
    </section>
  );
}
