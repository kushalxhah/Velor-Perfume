import { useState } from 'react';
import { getOddQuickViewImage, versionAssetUrl } from '../../data/products.js';

export function BoutiquePerfumeCard({ product, onQuickView, onAddToCart }) {
  const [added, setAdded] = useState(false);
  const [hoverFailed, setHoverFailed] = useState(false);

  const oddQuickViewUrl = getOddQuickViewImage(product.image);
  const hasHoverSwap = Boolean(oddQuickViewUrl && !hoverFailed);

  const accent = product.accentColor || '#c49b52';
  const soft = product.softColor || '#f5efe6';
  const deep = product.deepColor || '#38322e';

  const handleAdd = (e) => {
    e.stopPropagation();
    onAddToCart(product.id);
    setAdded(true);
    setTimeout(() => setAdded(false), 1100);
  };

  return (
    <article
      className="boutique-card"
      style={{
        '--card-accent': accent,
        '--card-soft': soft,
        '--card-deep': deep,
      }}
    >
      <div className="boutique-ticks-top" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
        <span />
      </div>
      <div className="boutique-pill-left" aria-hidden="true" />
      <div className="boutique-ring-mid" aria-hidden="true" />
      <div className="boutique-pill-right" aria-hidden="true" />
      <div className="boutique-ticks-bottom" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
        <span />
        <span />
      </div>
      <div className="boutique-pill-bottom" aria-hidden="true" />

      <div
        className="boutique-media-arch"
        onClick={() => onQuickView(product.id)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onQuickView(product.id);
          }
        }}
        aria-label={`Quick view ${product.name}`}
      >
        <img
          src={product.image}
          alt={product.name}
          className={`boutique-img${hasHoverSwap ? ' boutique-img-primary' : ''}`}
        />
        {hasHoverSwap && (
          <img
            src={versionAssetUrl(oddQuickViewUrl)}
            alt=""
            aria-hidden="true"
            className="boutique-img boutique-img-hover"
            onError={() => setHoverFailed(true)}
          />
        )}
        <span className="boutique-quickview-pill">Quick View</span>
      </div>

      <div className="boutique-body">
        <h3
          className="boutique-title"
          onClick={() => onQuickView(product.id)}
        >
          {product.name}
        </h3>

        <p className="boutique-notes">{product.notesInline || product.notes}</p>

        <div className="boutique-footer">
          <div className="boutique-price-group">
            <span className="boutique-price">
              ₹{Number(product.price).toLocaleString()}
            </span>
            <span className="boutique-original">
              ₹{Number(product.originalPrice).toLocaleString()}
            </span>
          </div>

          <button
            type="button"
            className={`boutique-add-btn${added ? ' added' : ''}`}
            onClick={handleAdd}
          >
            {added ? '✓ Added' : '+ Add'}
          </button>
        </div>
      </div>
    </article>
  );
}

const FEATURED_PREVIEW_IDS = ['velor-sakura', 'velor-noir', 'velor-amber'];

export default function SignatureCollectionSection({
  products,
  onOpenAllProducts,
  onQuickView,
  onAddToCart,
}) {
  const byId = new Map(products.map((p) => [p.id, p]));
  const featured = FEATURED_PREVIEW_IDS.map((id) => byId.get(id)).filter(Boolean);
  const displayItems = featured.length === 3 ? featured : products.slice(0, 3);

  return (
    <section id="collection" className="signature-section">
      <div className="signature-container">
        <div className="signature-top-row">
          <div className="signature-heading-col">
            <h2 className="signature-heading">Signature Collection</h2>
          </div>

          <div className="signature-controls-col">
            <div className="landing-category-links">
              <button
                type="button"
                className="btn-gold-luxury"
                onClick={() => onOpenAllProducts('all')}
              >
                All Products
              </button>
            </div>
          </div>
        </div>

        <div className="boutique-grid">
          {displayItems.map((product) => (
            <BoutiquePerfumeCard
              key={product.id}
              product={product}
              onQuickView={onQuickView}
              onAddToCart={onAddToCart}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
