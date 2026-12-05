import { useEffect, useMemo, useRef, useState } from 'react';
import { versionAssetUrl } from '../data/products.js';
import { formatStars, getProductReviews } from '../data/reviews.js';
import { BoutiquePerfumeCard } from '../components/home/SignatureCollectionSection.jsx';
import UserAvatar from '../components/common/UserAvatar.jsx';

export default function ProductDetailPage({
  product,
  products = [],
  cartCount = 0,
  user = null,
  onOpenCart,
  onOpenAccount,
  onOpenAuth,
  onBack,
  onOpenAllProducts,
  onSelectProduct,
  onAddToCart,
  onBuyNow,
}) {
  const [qty, setQty] = useState(1);
  const [activeImg, setActiveImg] = useState('');
  const [hiddenGalleryUrls, setHiddenGalleryUrls] = useState(() => new Set());
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [spotlightIdx, setSpotlightIdx] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const searchWrapRef = useRef(null);

  useEffect(() => {
    if (product) {
      setActiveImg(product.image);
      setHiddenGalleryUrls(new Set());
      setQty(1);
      setAddedFeedback(false);
      setSpotlightIdx(0);
    }
  }, [product]);

  useEffect(() => {
    if (!searchFocused) return undefined;
    const onOutside = (e) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [searchFocused]);

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => p.id !== 'velor-deal-5');
    if (!q) return [];
    return list
      .filter((p) => {
        const haystack = [
          p.name,
          p.notes,
          p.notesInline,
          p.topNotes,
          p.heartNotes,
          p.baseNotes,
          p.flavorTone,
          p.category,
          p.categoryTag,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      })
      .slice(0, 6);
  }, [searchQuery, products]);

  if (!product) return null;

  const bottleNumMatch = /\/bottles\/(\d+)\.png/i.exec(String(product.image || ''));
  const bottleIdx = bottleNumMatch ? parseInt(bottleNumMatch[1], 10) : 0;
  const quickViewUrls =
    bottleIdx >= 1 && bottleIdx <= 15
      ? [
          `/assets/quick%20view/${bottleIdx * 2 - 1}.png`,
          `/assets/quick%20view/${bottleIdx * 2}.png`,
        ]
      : [];

  const gallery = Array.from(
    new Set([product.image, ...quickViewUrls, product.heroImage].filter(Boolean))
  ).filter((url) => !hiddenGalleryUrls.has(url));
  const savePercent = Math.round(100 - (product.price / product.originalPrice) * 100);
  const reviews = getProductReviews(product);
  const avgRating = reviews.length
    ? (reviews.reduce((sum, r) => sum + Number(r.rating || 5), 0) / reviews.length).toFixed(1)
    : '4.6';

  const relatedProducts = useMemo(() => {
    const others = products.filter(
      (p) => p.id !== product.id && p.id !== 'velor-deal-5'
    );
    const shuffled = [...others].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 6);
  }, [products, product.id]);

  const handleAdd = () => {
    for (let i = 0; i < qty; i++) {
      onAddToCart(product.id);
    }
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  const handleBuy = () => {
    onBuyNow(product.id, qty);
  };

  const accent = product.accentColor || '#c49b52';
  const softBg = product.softColor || '#f5efe6';
  const deep = product.deepColor || '#38322e';
  const savings = Math.max(0, Number(product.originalPrice || 0) - Number(product.price || 0));

  const formatNoteLine = (raw) =>
    String(raw || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .join(' · ');

  return (
    <section
      className="pdp-page"
      aria-label={product.name}
      style={{ '--pdp-accent': accent, '--pdp-soft': softBg, '--pdp-deep': deep }}
    >
      <div className="home-curve-arch-top pdp-top-curve" aria-hidden="true">
        <svg viewBox="0 0 1440 72" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M0,72 Q360,0 720,16 Q1080,32 1440,0 L1440,72 Z" fill="rgba(250, 247, 242, 0.72)" />
          <path d="M0,72 Q360,0 720,16 Q1080,32 1440,0" fill="none" stroke="rgba(196,155,82,0.28)" strokeWidth="1.3" />
        </svg>
      </div>
      <div className="pdp-container">
        {/* Compact Utility Bar: Brand + Searchbar + Profile + Cart */}
        <div className="pdp-utility-bar">
          <button
            type="button"
            className="pdp-util-brand"
            onClick={onBack}
            aria-label="Back to VELOR Boutique"
          >
            <svg viewBox="0 0 36 30" width="22" height="18" fill="none" aria-hidden="true">
              <path
                d="M4 5L18 26L32 5M9.5 5L18 18.5L26.5 5"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>VELOR</span>
          </button>

          <div className="pdp-util-actions">
            <div className="pdp-util-search-wrap" ref={searchWrapRef}>
              <div className="pdp-util-search">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  type="search"
                  value={searchQuery}
                  onFocus={() => setSearchFocused(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchFocused(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && searchMatches[0] && onSelectProduct) {
                      onSelectProduct(searchMatches[0].id);
                      setSearchFocused(false);
                    }
                  }}
                  placeholder="Search fragrances..."
                  aria-label="Search VELOR fragrances"
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="home-search-clear"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                  >
                    ×
                  </button>
                )}
              </div>

              {searchFocused && searchQuery.trim() !== '' && (
                <div className="nav-search-popover pdp-util-dropdown">
                  <div className="nav-search-results">
                    {searchMatches.length > 0 ? (
                      searchMatches.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          className="nav-search-item"
                          onClick={() => {
                            onSelectProduct?.(item.id);
                            setSearchFocused(false);
                          }}
                        >
                          <img src={versionAssetUrl(item.image)} alt={item.name} />
                          <div className="nav-search-item-info">
                            <strong>{item.name}</strong>
                            <span>{item.notesInline || item.notes}</span>
                          </div>
                          <span className="nav-search-item-price">
                            ₹{Number(item.price).toLocaleString()}
                          </span>
                        </button>
                      ))
                    ) : (
                      <div className="nav-search-empty">
                        No perfumes found for &ldquo;{searchQuery.trim()}&rdquo;
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {user ? (
              <button
                type="button"
                className="nav-user-pill pdp-util-profile"
                onClick={onOpenAccount}
                aria-label="Open Profile"
              >
                <UserAvatar
                  src={user.avatar}
                  name={user.name}
                  email={user.email}
                  imgClassName="nav-user-avatar"
                  fallbackClassName="nav-user-monogram"
                />
                <span className="nav-user-name">
                  {(user.name || 'Member').split(' ')[0]}
                </span>
              </button>
            ) : (
              <button
                type="button"
                className="nav-auth-btn pdp-util-signin"
                onClick={onOpenAuth}
              >
                SIGN IN
              </button>
            )}

            <button
              type="button"
              className="nav-icon-btn pdp-util-cart"
              onClick={onOpenCart}
              title="View Cart"
              aria-label="Open Shopping Cart"
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 0 1-8 0" />
              </svg>
              <span className="cart-counter">{cartCount}</span>
            </button>
          </div>
        </div>

        {/* 3-Column VELOR Editorial Product View */}
        <div className="pdp-main-grid">
          {/* 1. Left: Square Architectural Image Stage + Bottom Thumbnail Slider */}
          <div className="pdp-gallery-col">
            <div className="pdp-main-img-box">
              <img
                src={versionAssetUrl(activeImg || product.image)}
                alt=""
                aria-hidden="true"
                className="pdp-box-blur-bg"
              />
              <div className="pdp-box-blur-veil" aria-hidden="true" />
              <img
                src={versionAssetUrl(activeImg || product.image)}
                alt={product.name}
                className="pdp-main-img"
              />
            </div>

            {gallery.length > 1 && (
              <div className="pdp-thumbs" role="tablist" aria-label="Product gallery images">
                {gallery.map((imgUrl, idx) => (
                  <button
                    key={imgUrl}
                    type="button"
                    role="tab"
                    aria-selected={activeImg === imgUrl}
                    className={`pdp-thumb-btn${activeImg === imgUrl ? ' active' : ''}`}
                    onClick={() => setActiveImg(imgUrl)}
                    aria-label={`View image ${idx + 1}`}
                  >
                    <img
                      src={versionAssetUrl(imgUrl)}
                      alt={`${product.name} angle ${idx + 1}`}
                      onError={() => {
                        setHiddenGalleryUrls((prev) => {
                          const next = new Set(prev);
                          next.add(imgUrl);
                          return next;
                        });
                        if (activeImg === imgUrl) setActiveImg(product.image);
                      }}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 2. Center: Creative Product Info & Fragrance Architecture */}
          <div className="pdp-info-col">
            <h1 className="pdp-title">{product.name}</h1>

            <a href="#pdp-reviews" className="pdp-rating-badge" aria-label={`Rated ${avgRating} out of 5`}>
              <span className="pdp-rating-pill-num">★ {avgRating}</span>
              <span className="pdp-rating-pill-stars" aria-hidden="true">{formatStars(avgRating)}</span>
            </a>

            <div className="pdp-price-card">
              <div className="pdp-price-line">
                <span className="pdp-discount-pct">-{savePercent}%</span>
                <span className="pdp-price-now">₹{Number(product.price).toLocaleString()}</span>
                {savings > 0 && (
                  <span className="pdp-save-chip">Save ₹{savings.toLocaleString()}</span>
                )}
              </div>
              <div className="pdp-mrp-line">
                M.R.P.: <span>₹{Number(product.originalPrice).toLocaleString()}</span>
              </div>
            </div>

            <div className="pdp-notes-studio">
              <div className="pdp-notes-studio-head">
                <h2 className="pdp-subhead">Scent Notes</h2>
              </div>

              <div className="pdp-notes-rows">
                <div className="pdp-note-tier-row">
                  <span className="pdp-tier-label">Opening</span>
                  <span className="pdp-tier-text">{formatNoteLine(product.topNotes)}</span>
                </div>
                <div className="pdp-note-tier-row">
                  <span className="pdp-tier-label">Heart</span>
                  <span className="pdp-tier-text">{formatNoteLine(product.heartNotes)}</span>
                </div>
                <div className="pdp-note-tier-row">
                  <span className="pdp-tier-label">Dry Down</span>
                  <span className="pdp-tier-text">{formatNoteLine(product.baseNotes)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Right: Luxury Buy Box */}
          <aside className="pdp-buy-col">
            <div className="pdp-buy-card">
              <div className="pdp-buy-header">
                <svg width="20" height="16" viewBox="0 0 36 30" fill="none" aria-hidden="true">
                  <path d="M4 4L18 26L32 4" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M11 4L18 16L25 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.7" />
                </svg>
                <span>ATELIER EDITION</span>
              </div>

              <div className="pdp-buy-price">
                ₹{(Number(product.price) * qty).toLocaleString()}
              </div>

              <div className="pdp-stock-txt">In Stock · Ready to Ship</div>

              <div className="pdp-qty-row">
                <label htmlFor="pdp-qty-input">Quantity:</label>
                <div className="pdp-qty-stepper">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                  >
                    −
                  </button>
                  <input
                    id="pdp-qty-input"
                    type="number"
                    min={1}
                    value={qty}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      setQty(Number.isFinite(val) && val >= 1 ? val : 1);
                    }}
                    className="pdp-qty-input"
                  />
                  <button
                    type="button"
                    onClick={() => setQty((q) => q + 1)}
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>
              </div>

              <button
                type="button"
                className="btn-gold-luxury pdp-add-btn"
                onClick={handleAdd}
              >
                {addedFeedback ? 'Added to Cart' : 'Add to Cart'}
              </button>

              <button
                type="button"
                className="pdp-buy-now-btn"
                onClick={handleBuy}
              >
                Buy Now
              </button>
            </div>
          </aside>
        </div>

        {/* Sweeping Curve into Customer Reviews Studio */}
        <svg
          className="home-arch-svg pdp-mid-curve"
          viewBox="0 0 1440 72"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0,0 Q720,72 1440,0" fill="none" stroke="rgba(196, 155, 82, 0.28)" strokeWidth="1.4" />
        </svg>

        {/* Customer Reviews Studio */}
        <div id="pdp-reviews" className="pdp-reviews-section">
          <div className="pdp-reviews-studio">
            {/* Left: Score & Breakdown */}
            <div className="pdp-rating-panel">
              <h2 className="pdp-reviews-heading">Customer Reviews</h2>
              <div className="pdp-big-score-row">
                <span className="pdp-big-score">{avgRating}</span>
                <div>
                  <div className="pdp-stars" aria-hidden="true">{formatStars(avgRating)}</div>
                  <div className="pdp-total-lbl">Based on {reviews.length} verified reviews</div>
                </div>
              </div>

              <div className="pdp-dist-bars">
                {[
                  { star: '5 ★', pct: 88 },
                  { star: '4 ★', pct: 12 },
                  { star: '3 ★', pct: 0 },
                  { star: '2 ★', pct: 0 },
                  { star: '1 ★', pct: 0 },
                ].map((row) => (
                  <div key={row.star} className="pdp-dist-row">
                    <span>{row.star}</span>
                    <div className="pdp-dist-track">
                      <div className="pdp-dist-fill" style={{ width: `${row.pct}%` }} />
                    </div>
                    <span>{row.pct}%</span>
                  </div>
                ))}
              </div>

              <div className="pdp-highlight-tags">
                <span>Long-Lasting</span>
                <span>Rich Sillage</span>
                <span>Crystal Flacon</span>
                <span>Gift-Worthy</span>
              </div>
            </div>

            {/* Right: Spotlight + Interactive Cards */}
            <div className="pdp-reviews-right">
              {reviews[spotlightIdx] && (
                <div className="pdp-spotlight-card">
                  <div className="pdp-spotlight-quote-mark" aria-hidden="true">&ldquo;</div>
                  <p className="pdp-spotlight-text">{reviews[spotlightIdx].text}</p>
                  <div className="pdp-spotlight-footer">
                    <div className="pdp-review-user">
                      <span className="pdp-review-avatar">{reviews[spotlightIdx].author[0]}</span>
                      <div>
                        <div className="pdp-review-name">{reviews[spotlightIdx].author}</div>
                        <div className="pdp-review-city">
                          Verified Purchase · {reviews[spotlightIdx].city}
                        </div>
                      </div>
                    </div>
                    <span className="pdp-review-stars">
                      {formatStars(reviews[spotlightIdx].rating)} ({reviews[spotlightIdx].rating})
                    </span>
                  </div>
                </div>
              )}

              <div className="pdp-reviews-mini-grid">
                {reviews.map((rev, idx) => (
                  <button
                    key={rev.id}
                    type="button"
                    className={`pdp-review-tab-card${idx === spotlightIdx ? ' active' : ''}`}
                    onClick={() => setSpotlightIdx(idx)}
                  >
                    <div className="pdp-review-tab-top">
                      <span className="pdp-review-name">{rev.author}</span>
                      <span className="pdp-review-stars">
                      {formatStars(reviews[spotlightIdx].rating)} ({reviews[spotlightIdx].rating})
                    </span>
                    </div>
                    <div className="pdp-review-city">{rev.city}</div>
                    <p className="pdp-review-tab-snippet">{rev.text}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Random / Recommended Products (matching Boutique card theme) */}
        {relatedProducts.length > 0 && (
          <div className="pdp-related-section">
            <h2 className="pdp-reviews-heading" style={{ marginBottom: '1.5rem' }}>
              You May Also Like
            </h2>
            <div className="boutique-grid pdp-related-boutique-grid">
              {relatedProducts.map((item) => (
                <BoutiquePerfumeCard
                  key={item.id}
                  product={item}
                  onQuickView={onSelectProduct}
                  onAddToCart={onAddToCart}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
