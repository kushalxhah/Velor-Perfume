import { useEffect, useState } from 'react';
import { CATEGORY_THEMES, getOddQuickViewImage, versionAssetUrl } from '../data/products.js';

const CATEGORY_ORDER = ['her', 'him', 'unisex'];
const BUNDLE_STORAGE_KEY = 'velor_bundle_selection';

function loadSavedBundleIds() {
  try {
    const raw = window.sessionStorage.getItem(BUNDLE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 5) : [];
  } catch {
    return [];
  }
}

export default function BundleBuilderPage({
  products,
  onBack,
  onAddBundleToCart,
  onBuyBundleNow,
}) {
  const [selectedIds, setSelectedIds] = useState(loadSavedBundleIds);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [buyNotice, setBuyNotice] = useState('');

  useEffect(() => {
    try {
      window.sessionStorage.setItem(BUNDLE_STORAGE_KEY, JSON.stringify(selectedIds));
    } catch {
      // Ignore storage failures
    }
  }, [selectedIds]);

  const availablePerfumes = products.filter((p) => p.id !== 'velor-deal-5');

  const addPerfume = (id) => {
    if (selectedIds.length >= 5) return;
    setSelectedIds((prev) => [...prev, id]);
  };

  const removeOneById = (id) => {
    const idx = selectedIds.lastIndexOf(id);
    if (idx === -1) return;
    setSelectedIds((prev) => prev.filter((_, i) => i !== idx));
  };

  const removeSlot = (slotIndex) => {
    setSelectedIds((prev) => prev.filter((_, idx) => idx !== slotIndex));
  };

  const clearSelection = () => {
    setSelectedIds([]);
  };

  const countForId = (id) => selectedIds.filter((x) => x === id).length;

  const selectedPerfumes = selectedIds
    .map((id) => availablePerfumes.find((p) => p.id === id))
    .filter(Boolean);

  const progressPct = (selectedIds.length / 5) * 100;

  const handleAddBox = () => {
    if (selectedIds.length !== 5) return;
    onAddBundleToCart(selectedPerfumes);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  const handleBuyNowClick = () => {
    if (selectedIds.length !== 5) {
      const remaining = 5 - selectedIds.length;
      setBuyNotice(`Select ${remaining} more fragrance${remaining === 1 ? '' : 's'} to continue to payment.`);
      const picker = document.getElementById('bundle-fragrances');
      if (picker) {
        picker.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      setTimeout(() => setBuyNotice(''), 3000);
      return;
    }
    setBuyNotice('');
    if (onBuyBundleNow) {
      onBuyBundleNow(selectedPerfumes);
    } else {
      onAddBundleToCart(selectedPerfumes);
    }
  };

  return (
    <section
      className="pdp-page bbp-pdp-page"
      aria-label="Custom 5-Perfume Box"
      style={{
        '--pdp-accent': '#c49b52',
        '--pdp-soft': '#f5efe6',
        '--pdp-deep': '#38322e',
      }}
    >
      {/* Hero Banner — uploaded velvet box on right with R->L transparency fade */}
      <div className="bbp-hero-band">
        <div className="bbp-hero-bg" aria-hidden="true">
          <img
            src={versionAssetUrl('/assets/images/bundle_hero_box.jpg')}
            alt=""
            className="bbp-hero-bg-img"
          />
          <div className="bbp-hero-bg-veil" />
        </div>

        <div className="pdp-container bbp-hero-inner">
          <div className="bbp-hero-left-col">
            <div className="bbp-hero-summary">
              <h1 className="pdp-title">Custom 5-Perfume Box</h1>

              <div className="pdp-rating-badge bbp-water-glass" aria-label="Rated 4.9 out of 5">
                <span className="pdp-rating-pill-num">★ 4.9</span>
                <span className="pdp-rating-pill-stars" aria-hidden="true">★★★★★</span>
              </div>

              <div className="pdp-price-card bbp-hero-price-card bbp-water-glass">
                <div className="pdp-price-line">
                  <span className="pdp-discount-pct">-27%</span>
                  <span className="pdp-price-now">₹3,999</span>
                </div>
                <div className="pdp-mrp-line">
                  M.R.P.: <span>₹5,499</span>
                </div>
              </div>

              {/* Progress Bar Selection Card on Left */}
              <div className="bbp-progress-card bbp-water-glass" aria-label="5-Pack Selection Progress">
                <div className="bbp-buy-slots-head">
                  <span className="bbp-hbar-count">{selectedIds.length} / 5 Fragrances Selected</span>
                  {selectedIds.length > 0 && (
                    <button type="button" className="bbp-clear-btn" onClick={clearSelection}>
                      Clear All
                    </button>
                  )}
                </div>

                <div
                  className="bbp-progress-track"
                  role="progressbar"
                  aria-valuenow={selectedIds.length}
                  aria-valuemin={0}
                  aria-valuemax={5}
                >
                  <div
                    className="bbp-progress-fill"
                    style={{ width: `${progressPct}%` }}
                  />
                  <div className="bbp-progress-steps" aria-hidden="true">
                    {[1, 2, 3, 4, 5].map((step) => (
                      <span
                        key={step}
                        className={`bbp-progress-dot${selectedIds.length >= step ? ' active' : ''}`}
                      />
                    ))}
                  </div>
                </div>

                {selectedPerfumes.length > 0 && (
                  <div className="bbp-selected-chips">
                    {selectedPerfumes.map((item, idx) => (
                      <span key={`${item.id}-${idx}`} className="bbp-selected-chip">
                        <span>{item.name.replace('Velor ', '')}</span>
                        <button
                          type="button"
                          onClick={() => removeSlot(idx)}
                          aria-label={`Remove ${item.name}`}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <div className="bbp-water-actions">
                  <button
                    type="button"
                    className="btn-gold-luxury pdp-add-btn"
                    disabled={selectedIds.length !== 5}
                    onClick={handleAddBox}
                  >
                    {addedFeedback
                      ? 'Added to Cart'
                      : selectedIds.length === 5
                        ? 'Add 5-Pack Box'
                        : `Select ${5 - selectedIds.length} More`}
                  </button>

                  <button
                    type="button"
                    className="pdp-buy-now-btn bbp-water-buy-btn"
                    onClick={handleBuyNowClick}
                  >
                    Buy Now
                  </button>
                </div>
                {buyNotice && (
                  <p style={{ marginTop: '10px', fontSize: '0.88rem', color: '#8a5a19', fontWeight: 500 }}>
                    {buyNotice}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Concave sweeping curve matching Home Page hero transition */}
      <div className="home-curve-arch-top bbp-curve-arch" aria-hidden="true">
        <svg viewBox="0 0 1440 90" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M0,90 Q360,0 720,20 Q1080,40 1440,0 L1440,90 Z" fill="rgba(250, 247, 242, 0.72)" />
          <path d="M0,90 Q360,0 720,20 Q1080,40 1440,0" fill="none" stroke="rgba(196,155,82,0.28)" strokeWidth="1.3" />
        </svg>
      </div>

      {/* Main Content: Full-Width 3-Column Fragrance Picker matching AllProductsPage */}
      <div className="pdp-container bbp-main-container">
        <div id="bundle-fragrances" className="bbp-catalog-col">
          <div className="signature-top-row bbp-catalog-head">
            <div className="signature-heading-col">
              <h2 className="signature-heading">Get Any 5 Fragrances</h2>
            </div>
          </div>

          <div className="collection-groups-stack">
            {CATEGORY_ORDER.map((catKey) => {
              const theme = CATEGORY_THEMES[catKey];
              const items = availablePerfumes.filter((p) => p.category === catKey);
              if (!theme || items.length === 0) return null;

              return (
                <div
                  key={catKey}
                  className="collection-color-group bbp-color-group"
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
                    {items.map((perfume) => {
                      const qty = countForId(perfume.id);
                      const isFull = selectedIds.length >= 5;
                      const accent = perfume.accentColor || '#c49b52';
                      const soft = perfume.softColor || '#f5efe6';
                      const deep = perfume.deepColor || '#38322e';

                      return (
                        <article
                          key={perfume.id}
                          className={`boutique-card bbp-card${qty > 0 ? ' active' : ''}`}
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

                          <div className="boutique-media-arch bbp-media-arch">
                            {(() => {
                              const oddHoverUrl = getOddQuickViewImage(perfume.image);
                              return (
                                <>
                                  <img
                                    src={versionAssetUrl(perfume.image)}
                                    alt={perfume.name}
                                    className={`boutique-img${oddHoverUrl ? ' boutique-img-primary' : ''}`}
                                  />
                                  {oddHoverUrl && (
                                    <img
                                      src={versionAssetUrl(oddHoverUrl)}
                                      alt=""
                                      aria-hidden="true"
                                      className="boutique-img boutique-img-hover"
                                    />
                                  )}
                                </>
                              );
                            })()}
                            {qty > 0 && <span className="bbp-qty-badge">{qty}</span>}
                          </div>

                          <div className="boutique-body bbp-card-body">
                            <h4 className="boutique-title bbp-card-name">{perfume.name}</h4>
                            <p className="boutique-notes bbp-card-notes">
                              {perfume.notesInline || perfume.notes}
                            </p>

                            <div className="bbp-card-action">
                              {qty === 0 ? (
                                <button
                                  type="button"
                                  className="bbp-add-btn"
                                  onClick={() => addPerfume(perfume.id)}
                                  disabled={isFull}
                                >
                                  {isFull ? 'Box Full' : '+ Add to Box'}
                                </button>
                              ) : (
                                <div className="bbp-qty-controls">
                                  <button
                                    type="button"
                                    onClick={() => removeOneById(perfume.id)}
                                    aria-label={`Remove one ${perfume.name}`}
                                  >
                                    −
                                  </button>
                                  <span>{qty} in box</span>
                                  <button
                                    type="button"
                                    onClick={() => addPerfume(perfume.id)}
                                    disabled={isFull}
                                    aria-label={`Add another ${perfume.name}`}
                                  >
                                    +
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      {false && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="5-Perfume Box Payment"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1200,
            background: 'rgba(24, 19, 15, 0.65)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
          onClick={() => setIsPaymentOpen(false)}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '520px',
              maxHeight: '90vh',
              overflowY: 'auto',
              background: '#faf7f2',
              borderRadius: '18px',
              border: '1px solid rgba(196, 155, 82, 0.35)',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.28)',
              padding: '24px',
              color: '#38322e',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 600 }}>
                {orderPlaced ? 'Order Confirmed' : 'Complete Your 5-Pack Order'}
              </h2>
              <button
                type="button"
                aria-label="Close payment modal"
                onClick={() => setIsPaymentOpen(false)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  fontSize: '1.4rem',
                  cursor: 'pointer',
                  color: '#38322e',
                }}
              >
                ×
              </button>
            </div>

            {orderPlaced ? (
              <div style={{ textAlign: 'center', padding: '16px 0' }}>
                <p style={{ fontSize: '1.05rem', fontWeight: 600, marginBottom: '8px', color: '#2e6f40' }}>
                  Thank you, {customerName || 'Valued Guest'}! Your Custom 5-Perfume Box is confirmed.
                </p>
                <p style={{ fontSize: '0.92rem', color: '#6b625b', marginBottom: '16px' }}>
                  Total Paid: <strong>₹3,999</strong> via <strong>{paymentMethod.toUpperCase()}</strong>
                </p>
                <div style={{ textAlign: 'left', background: '#f5efe6', padding: '12px 14px', borderRadius: '10px', marginBottom: '18px', fontSize: '0.88rem' }}>
                  <strong>Selected Fragrances:</strong>
                  <ul style={{ margin: '6px 0 0 18px', padding: 0 }}>
                    {selectedPerfumes.map((p, idx) => (
                      <li key={`${p.id}-${idx}`}>{p.name}</li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  className="btn-gold-luxury"
                  onClick={() => {
                    setIsPaymentOpen(false);
                    setOrderPlaced(false);
                    clearSelection();
                  }}
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handlePlaceBundleOrder} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ background: '#f5efe6', padding: '12px 14px', borderRadius: '10px', fontSize: '0.88rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, marginBottom: '6px' }}>
                    <span>Custom 5-Perfume Box</span>
                    <span>₹3,999</span>
                  </div>
                  <div style={{ color: '#6b625b' }}>
                    {selectedPerfumes.map((p) => p.name.replace('Velor ', '')).join(' · ')}
                  </div>
                </div>

                <input
                  type="text"
                  required
                  placeholder="Full Name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid #d8cfc2', background: '#fff' }}
                />
                <input
                  type="tel"
                  required
                  placeholder="Phone Number"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid #d8cfc2', background: '#fff' }}
                />
                <input
                  type="text"
                  required
                  placeholder="Delivery Address"
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid #d8cfc2', background: '#fff' }}
                />
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <input
                    type="text"
                    required
                    placeholder="City"
                    value={customerCity}
                    onChange={(e) => setCustomerCity(e.target.value)}
                    style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid #d8cfc2', background: '#fff' }}
                  />
                  <input
                    type="text"
                    required
                    placeholder="Pincode"
                    value={customerPincode}
                    onChange={(e) => setCustomerPincode(e.target.value)}
                    style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid #d8cfc2', background: '#fff' }}
                  />
                </div>

                <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                  {[
                    { id: 'upi', label: 'UPI' },
                    { id: 'card', label: 'Card' },
                    { id: 'cod', label: 'Cash on Delivery' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPaymentMethod(m.id)}
                      style={{
                        flex: 1,
                        padding: '9px 10px',
                        borderRadius: '8px',
                        border: paymentMethod === m.id ? '1.5px solid #c49b52' : '1px solid #d8cfc2',
                        background: paymentMethod === m.id ? '#f5efe6' : '#fff',
                        fontWeight: paymentMethod === m.id ? 600 : 400,
                        cursor: 'pointer',
                        fontSize: '0.85rem',
                      }}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                <button
                  type="submit"
                  className="btn-gold-luxury"
                  style={{ marginTop: '6px', width: '100%', padding: '12px' }}
                >
                  Pay ₹3,999 &amp; Place Order
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
