import { CATEGORY_THEMES, versionAssetUrl } from '../data/products.js';
import { BoutiquePerfumeCard } from '../components/home/SignatureCollectionSection.jsx';
import CurveArch from '../components/layout/CurveArch.jsx';

const CATEGORY_ORDER = ['her', 'him', 'unisex'];

export default function AllProductsPage({
  products,
  onNavigateHome,
  onQuickView,
  onAddToCart,
}) {
  const visibleCategories = CATEGORY_ORDER;

  return (
    <div className="all-products-page">
      {/* Full-Width Product Hero Banner matching Landing Page Hero */}
      <section className="hero-section">
        <div className="hero-stage">
          <div className="hero-media-backdrop">
            <img
              src={versionAssetUrl('/assets/images/product_hero_image.png')}
              alt="VELOR Noir, Sakura & Ice Triangular Perfumes on Marble"
              className="hero-img-backdrop"
            />
            <div className="hero-rtl-fade" aria-hidden="true" />
          </div>

          <div className="hero-written-overlay">
            <div className="hero-content-box">
              <h1 className="hero-title">
                Sculpted Crystal.
                <br />
                Signature <em className="hero-title-accent">Collection</em>
              </h1>
            </div>
          </div>
        </div>
      </section>

      {/* Concave arch bridges hero → catalog */}
      <CurveArch height={80} />

      {/* Full Color-Separated Catalog */}
      <section id="all-products-catalog" className="signature-section">
        <div className="signature-container">
          <div className="signature-top-row">
            <div className="signature-heading-col">
              <h2 className="signature-heading">All VELOR Perfumes</h2>
            </div>
          </div>

          <div className="collection-groups-stack">
            {visibleCategories.map((catKey) => {
              const theme = CATEGORY_THEMES[catKey];
              const items = products.filter((p) => p.category === catKey);
              if (!theme || items.length === 0) return null;

              return (
                <div
                  key={catKey}
                  className="collection-color-group"
                  style={{
                    '--group-accent': theme.accent,
                    '--group-soft': theme.softBg,
                    '--group-border': theme.border,
                  }}
                >
                  <div className="collection-group-header">
                    <div className="collection-group-title-wrap">
                      <span className="collection-group-swatch" aria-hidden="true" />
                      <div>
                        <h3 className="collection-group-title">{theme.title}</h3>
                      </div>
                    </div>
                  </div>

                  <div className="boutique-grid">
                    {items.map((product) => (
                      <BoutiquePerfumeCard
                        key={product.id}
                        product={product}
                        onQuickView={onQuickView}
                        onAddToCart={onAddToCart}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
