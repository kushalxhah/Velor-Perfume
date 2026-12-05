import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { addAddressApi, editAddressAtApi } from '../services/api.js';
import { versionAssetUrl } from '../data/products.js';

export default function CheckoutPage({
  user,
  cart,
  products = [],
  isSubmitting,
  onChangeQty,
  onAddMoreItem,
  onBack,
  onUserUpdate,
  onConfirmOrder,
  onContinueShopping,
  onViewOrders,
}) {
  const [addressMode, setAddressMode] = useState('new');
  const [selectedAddress, setSelectedAddress] = useState('');
  const [editingIndex, setEditingIndex] = useState(0);
  const [addressText, setAddressText] = useState('');
  const [savingAddress, setSavingAddress] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState('card');
  const [cardName, setCardName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [upiId, setUpiId] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [placedOrder, setPlacedOrder] = useState(null);
  const [addMoreOpen, setAddMoreOpen] = useState(false);
  const [previewBottle, setPreviewBottle] = useState(null);

  useEffect(() => {
    if (!addMoreOpen && !previewBottle) return undefined;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    const onEsc = (e) => {
      if (e.key === 'Escape') {
        setAddMoreOpen(false);
        setPreviewBottle(null);
      }
    };
    window.addEventListener('keydown', onEsc);
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.removeEventListener('keydown', onEsc);
    };
  }, [addMoreOpen, previewBottle]);

  const savedAddresses =
    Array.isArray(user?.addresses) && user.addresses.length > 0
      ? user.addresses
      : user?.address
        ? [user.address]
        : [];

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const deliveryFee = subtotal > 3000 ? 0 : 199;
  const total = subtotal + deliveryFee;
  const itemCount = cart.reduce((sum, item) => sum + item.qty, 0);

  useEffect(() => {
    setErrorMsg('');
    const list =
      Array.isArray(user?.addresses) && user.addresses.length > 0
        ? user.addresses
        : user?.address
          ? [user.address]
          : [];

    if (list.length === 0) {
      setAddressMode('new');
      setSelectedAddress('');
      setAddressText('');
    } else if (list.length === 1) {
      setAddressMode('saved');
      setSelectedAddress(list[0]);
      setAddressText(list[0]);
    } else {
      // Mandatory selection when more than 1 address exists
      setAddressMode('saved');
      setSelectedAddress('');
      setAddressText('');
    }
    setCardName(user?.name || '');
  }, [user]);

  const formatCardNumber = (val) => {
    const digits = val.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(.{4})/g, '$1 ').trim();
  };

  const formatExpiry = (val) => {
    const digits = val.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return digits;
  };

  const handleSaveAddressInline = async () => {
    const trimmed = addressText.trim();
    if (trimmed.length < 8) {
      setErrorMsg('Please enter a complete delivery address.');
      return;
    }
    setErrorMsg('');
    setSavingAddress(true);
    try {
      const res =
        addressMode === 'edit'
          ? await editAddressAtApi({ index: editingIndex, address: trimmed })
          : await addAddressApi({ address: trimmed });
      if (res.user && onUserUpdate) {
        onUserUpdate(res.user);
      }
      setSelectedAddress(trimmed);
      setAddressMode('saved');
    } catch (err) {
      setErrorMsg(err.message || 'Unable to save address.');
    } finally {
      setSavingAddress(false);
    }
  };

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (cart.length === 0) {
      setErrorMsg('Your bag is empty.');
      return;
    }

    let finalAddress = '';
    if (addressMode === 'saved') {
      finalAddress = selectedAddress.trim();
      if (!finalAddress) {
        setErrorMsg('Please select a delivery address to continue.');
        return;
      }
    } else {
      finalAddress = addressText.trim();
      if (finalAddress.length < 8) {
        setErrorMsg('Please enter a complete delivery address.');
        return;
      }
    }

    let paymentSummary = 'Cash on Delivery';

    if (paymentMethod === 'card') {
      const digits = cardNumber.replace(/\D/g, '');
      if (!cardName.trim()) {
        setErrorMsg('Please enter the cardholder name.');
        return;
      }
      if (digits.length < 12) {
        setErrorMsg('Please enter a valid card number.');
        return;
      }
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry)) {
        setErrorMsg('Please enter a valid expiry date (MM/YY).');
        return;
      }
      if (cardCvv.replace(/\D/g, '').length < 3) {
        setErrorMsg('Please enter a valid CVV.');
        return;
      }
      paymentSummary = `Card ending ${digits.slice(-4)}`;
    } else if (paymentMethod === 'upi') {
      const cleanUpi = upiId.trim();
      if (!cleanUpi.includes('@') || cleanUpi.length < 5) {
        setErrorMsg('Please enter a valid UPI ID (e.g. name@okaxis).');
        return;
      }
      paymentSummary = `UPI: ${cleanUpi}`;
    }

    if (addressMode === 'new' || addressMode === 'other') {
      try {
        const res = await addAddressApi({ address: finalAddress });
        if (res.user && onUserUpdate) onUserUpdate(res.user);
      } catch {
        // Continue with order
      }
    } else if (addressMode === 'edit') {
      try {
        const res = await editAddressAtApi({ index: editingIndex, address: finalAddress });
        if (res.user && onUserUpdate) onUserUpdate(res.user);
      } catch {
        // Continue with order
      }
    }

    try {
      const order = await onConfirmOrder({
        shippingAddress: finalAddress,
        paymentMethod,
        paymentSummary,
      });
      setPlacedOrder({
        orderCode: order?.orderCode || `VLR-${Date.now().toString().slice(-6)}`,
        total: order?.total ?? total,
        shippingAddress: order?.shippingAddress || finalAddress,
        paymentSummary: order?.paymentSummary || paymentSummary,
        itemCount,
      });
    } catch (err) {
      setErrorMsg(err.message || 'Unable to complete your order. Please try again.');
    }
  };

  if (placedOrder) {
    return (
      <section className="cop-page cop-success-page" aria-label="Order Placed Confirmation">
        <div className="cop-success-bg" aria-hidden="true">
          <img
            src={versionAssetUrl('/assets/images/payment.png')}
            alt=""
            className="cop-success-bg-img"
          />
          <div className="cop-success-bg-veil" />
        </div>

        <div className="cop-success-card">
          <div className="cop-success-seal" aria-hidden="true">
            <span className="cop-success-ring cop-success-ring-1" />
            <span className="cop-success-ring cop-success-ring-2" />
            <span className="cop-spark cop-spark-1" />
            <span className="cop-spark cop-spark-2" />
            <span className="cop-spark cop-spark-3" />
            <span className="cop-spark cop-spark-4" />
            <svg className="cop-check-svg" viewBox="0 0 80 80" fill="none">
              <circle className="cop-check-circle" cx="40" cy="40" r="34" />
              <path
                className="cop-check-mark"
                d="M25 41.5L35.5 52L56 30"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <h1 className="cop-success-title">
            Thank You
            <br />
            Order Placed
          </h1>

          <div className="cop-success-details">
            <div className="cop-success-row">
              <span>Order Reference</span>
              <strong>{placedOrder.orderCode}</strong>
            </div>
            <div className="cop-success-row">
              <span>Payment Method</span>
              <strong>{placedOrder.paymentSummary}</strong>
            </div>
            <div className="cop-success-row">
              <span>Delivery Address</span>
              <strong>{placedOrder.shippingAddress}</strong>
            </div>
            <div className="cop-success-row cop-success-row-total">
              <span>Total Paid</span>
              <strong>₹{Number(placedOrder.total).toLocaleString()}</strong>
            </div>
          </div>

          <div className="cop-success-actions">
            <button
              type="button"
              className="btn-gold-luxury"
              onClick={onContinueShopping || onBack}
            >
              Continue Shopping
            </button>
            {onViewOrders && (
              <button
                type="button"
                className="btn-secondary-luxury"
                onClick={onViewOrders}
              >
                View My Orders
              </button>
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="cop-page" aria-label="Checkout & Payment">
      <div className="home-curve-arch-top pdp-top-curve" aria-hidden="true">
        <svg viewBox="0 0 1440 72" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M0,72 Q360,0 720,16 Q1080,32 1440,0 L1440,72 Z" fill="rgba(250, 247, 242, 0.72)" />
          <path d="M0,72 Q360,0 720,16 Q1080,32 1440,0" fill="none" stroke="rgba(196,155,82,0.28)" strokeWidth="1.3" />
        </svg>
      </div>
      <div className="cop-container">
        <div className="cop-header">
          <button type="button" className="auth-back-btn" onClick={onBack}>
            Back
          </button>
          <h1 className="cop-title">Checkout</h1>
        </div>

        <form className="cop-grid" onSubmit={handleSubmitOrder}>
          {/* Left Column: Payment Method (top) & Delivery Address */}
          <div className="cop-left">
            <div className="cop-card">
              <h2 className="co-section-title">Payment Method</h2>

              <div className="co-methods-grid">
                <button
                  type="button"
                  className={`co-method-card${paymentMethod === 'card' ? ' active' : ''}`}
                  onClick={() => setPaymentMethod('card')}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <rect x="2" y="5" width="20" height="14" rx="2" />
                    <line x1="2" y1="10" x2="22" y2="10" />
                  </svg>
                  <span>Card</span>
                </button>

                <button
                  type="button"
                  className={`co-method-card${paymentMethod === 'upi' ? ' active' : ''}`}
                  onClick={() => setPaymentMethod('upi')}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <rect x="7" y="2" width="10" height="20" rx="2" />
                    <line x1="11" y1="18" x2="13" y2="18" />
                  </svg>
                  <span>UPI</span>
                </button>

                <button
                  type="button"
                  className={`co-method-card${paymentMethod === 'cod' ? ' active' : ''}`}
                  onClick={() => setPaymentMethod('cod')}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <rect x="2" y="6" width="20" height="12" rx="2" />
                    <circle cx="12" cy="12" r="2.5" />
                  </svg>
                  <span>Cash on Delivery</span>
                </button>
              </div>

              {paymentMethod === 'card' && (
                <div className="co-method-fields">
                  <input
                    type="text"
                    className="co-input"
                    placeholder="Cardholder Name"
                    value={cardName}
                    onChange={(e) => setCardName(e.target.value)}
                  />
                  <input
                    type="text"
                    className="co-input"
                    placeholder="Card Number (16 digits)"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                    inputMode="numeric"
                  />
                  <div className="co-input-row">
                    <input
                      type="text"
                      className="co-input"
                      placeholder="MM/YY"
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(formatExpiry(e.target.value))}
                      inputMode="numeric"
                    />
                    <input
                      type="password"
                      className="co-input"
                      placeholder="CVV"
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      inputMode="numeric"
                    />
                  </div>
                </div>
              )}

              {paymentMethod === 'upi' && (
                <div className="co-method-fields">
                  <input
                    type="text"
                    className="co-input"
                    placeholder="Enter UPI ID (e.g. yourname@okaxis)"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                  />
                  <p className="co-method-hint">Supports Google Pay, PhonePe, Paytm &amp; BHIM</p>
                </div>
              )}

              {paymentMethod === 'cod' && (
                <div className="co-cod-note">
                  Pay with cash or UPI upon white-glove delivery at your doorstep.
                </div>
              )}
            </div>

            <div className="cop-card">
              <div className="co-section-head">
                <h2 className="co-section-title">
                  Delivery Address
                  {savedAddresses.length > 1 && addressMode === 'saved' && (
                    <span className="co-required-tag">Select one</span>
                  )}
                </h2>
                {addressMode === 'saved' && (
                  <div className="co-addr-actions">
                    {savedAddresses.length === 1 && (
                      <button
                        type="button"
                        className="co-link-btn"
                        onClick={() => {
                          setEditingIndex(0);
                          setAddressText(savedAddresses[0]);
                          setAddressMode('edit');
                          setErrorMsg('');
                        }}
                      >
                        Edit
                      </button>
                    )}
                    <button
                      type="button"
                      className="co-link-btn"
                      onClick={() => {
                        setAddressText('');
                        setAddressMode('other');
                        setErrorMsg('');
                      }}
                    >
                      + Add Other Address
                    </button>
                  </div>
                )}
              </div>

              {addressMode === 'saved' ? (
                savedAddresses.length === 1 ? (
                  <div className="co-saved-addr-card">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" />
                      <circle cx="12" cy="10" r="3" />
                    </svg>
                    <p>{savedAddresses[0]}</p>
                  </div>
                ) : (
                  <div className="co-addr-radio-list">
                    {savedAddresses.map((addr, idx) => {
                      const isSelected = selectedAddress === addr;
                      return (
                        <div
                          key={`${idx}-${addr.slice(0, 12)}`}
                          className={`co-addr-radio-card${isSelected ? ' active' : ''}`}
                          onClick={() => {
                            setSelectedAddress(addr);
                            setErrorMsg('');
                          }}
                          role="radio"
                          aria-checked={isSelected}
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setSelectedAddress(addr);
                            }
                          }}
                        >
                          <span className="co-radio-dot" aria-hidden="true" />
                          <p className="co-radio-text">{addr}</p>
                          <button
                            type="button"
                            className="co-inline-edit-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingIndex(idx);
                              setAddressText(addr);
                              setAddressMode('edit');
                              setErrorMsg('');
                            }}
                          >
                            Edit
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )
              ) : (
                <div className="co-addr-editor">
                  <textarea
                    rows={3}
                    className="co-textarea"
                    placeholder="House / Flat No., Street, Landmark, City, State & PIN Code"
                    value={addressText}
                    onChange={(e) => setAddressText(e.target.value)}
                    maxLength={300}
                    required
                  />
                  {(addressMode === 'edit' || addressMode === 'other') && savedAddresses.length > 0 && (
                    <div className="co-addr-editor-btns">
                      <button
                        type="button"
                        className="co-btn-secondary"
                        onClick={() => {
                          setAddressMode('saved');
                          setErrorMsg('');
                        }}
                      >
                        Back to Saved
                      </button>
                      <button
                        type="button"
                        className="co-btn-save-addr"
                        onClick={handleSaveAddressInline}
                        disabled={savingAddress}
                      >
                        {savingAddress ? 'Saving...' : 'Save Address'}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {errorMsg && (
              <div className="co-error" role="alert">
                {errorMsg}
              </div>
            )}
          </div>

          {/* Right Column: Editorial Luxury Order Summary */}
          <aside className="cop-right">
            <div className="cop-card cop-summary-card cop-summary-luxury">
              <div className="cop-summary-head">
                <div>
                  <span className="cop-summary-eyebrow">ATELIER BAG</span>
                  <h2 className="co-section-title">Order Summary ({itemCount})</h2>
                </div>
                <button
                  type="button"
                  className="cop-add-more-btn"
                  onClick={() => setAddMoreOpen(true)}
                >
                  + Add More Items
                </button>
              </div>

              <div className="cop-items-list">
                {cart.length === 0 ? (
                  <p className="cop-empty-hint">No items selected. Use Add More Items to choose fragrances.</p>
                ) : (
                  cart.map((item) => (
                    <div key={item.id} className="cop-item-row cop-item-luxury">
                      <button
                        type="button"
                        className="cop-item-img-wrap cop-item-img-btn"
                        onClick={() => setPreviewBottle(item)}
                        title={`Preview ${item.name}`}
                        aria-label={`Preview ${item.name}`}
                      >
                        <img src={versionAssetUrl(item.image)} alt={item.name} className="cop-item-img" />
                        <span className="cop-img-zoom-dot" aria-hidden="true">⤢</span>
                      </button>

                      <div className="cop-item-meta">
                        <div className="cop-item-top-meta">
                          <div>
                            <div className="cop-item-name">{item.name}</div>
                            {!item.selectedBottles?.length && item.badge && (
                              <div className="cop-item-badge">{item.badge}</div>
                            )}
                          </div>
                          <strong className="cop-item-price">
                            ₹{(item.price * item.qty).toLocaleString()}
                          </strong>
                        </div>

                        {Array.isArray(item.selectedBottles) && item.selectedBottles.length > 0 && (
                          <div className="cop-bundle-bottles-strip" aria-label="Selected 5 perfumes">
                            {item.selectedBottles.map((bottle, bIdx) => (
                              <button
                                key={`${bottle.id}-${bIdx}`}
                                type="button"
                                className="cop-bundle-bottle-tile"
                                onClick={() => setPreviewBottle(bottle)}
                                title={bottle.name}
                              >
                                <img src={versionAssetUrl(bottle.image)} alt={bottle.name} />
                                <span>{bottle.name.replace(/^Velor\s+/i, '')}</span>
                              </button>
                            ))}
                          </div>
                        )}

                        <div className="cop-qty-stepper" aria-label={`Quantity for ${item.name}`}>
                          <button
                            type="button"
                            onClick={() => onChangeQty?.(item.id, -1)}
                            aria-label={`Decrease quantity of ${item.name}`}
                          >
                            −
                          </button>
                          <span>{item.qty}</span>
                          <button
                            type="button"
                            onClick={() => onChangeQty?.(item.id, 1)}
                            aria-label={`Increase quantity of ${item.name}`}
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="cop-delivery-pill">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                {deliveryFee === 0 ? (
                  <span>Complimentary Insured Delivery Unlocked</span>
                ) : (
                  <span>Add ₹{(3001 - subtotal).toLocaleString()} more for complimentary delivery</span>
                )}
              </div>

              <div className="cop-totals">
                <div className="cop-total-row">
                  <span>Subtotal</span>
                  <span>₹{subtotal.toLocaleString()}</span>
                </div>
                <div className="cop-total-row">
                  <span>Insured Delivery</span>
                  <span className={deliveryFee === 0 ? 'cop-free-tag' : ''}>
                    {deliveryFee === 0 ? 'FREE' : `₹${deliveryFee}`}
                  </span>
                </div>
                <div className="cop-total-divider" />
                <div className="cop-grand-total-box">
                  <span>Total Payable</span>
                  <strong>₹{total.toLocaleString()}</strong>
                </div>
              </div>

              <button
                type="submit"
                className="btn-gold-luxury co-pay-btn"
                disabled={isSubmitting || cart.length === 0}
              >
                {isSubmitting
                  ? 'Confirming Order...'
                  : paymentMethod === 'cod'
                    ? `Place COD Order · ₹${total.toLocaleString()}`
                    : `Pay ₹${total.toLocaleString()} & Place Order`}
              </button>
            </div>
          </aside>
        </form>
      </div>

      {addMoreOpen &&
        createPortal(
          <div
            className="adm-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="Add More Fragrances"
            onClick={(e) => {
              if (e.target === e.currentTarget) setAddMoreOpen(false);
            }}
          >
            <div className="cop-add-modal-card">
              <div className="cop-add-modal-head">
                <div>
                  <h2>Add More Fragrances</h2>
                  <span>Adjust quantities or add extra bottles to this order</span>
                </div>
                <button
                  type="button"
                  className="adm-drawer-close"
                  onClick={() => setAddMoreOpen(false)}
                  aria-label="Close catalog picker"
                >
                  ×
                </button>
              </div>

              <div className="cop-add-modal-grid">
                {products
                  .filter((p) => !p.isBundle && p.id !== 'velor-deal-5')
                  .map((prod) => {
                    const inCart = cart.find((c) => c.id === prod.id);
                    return (
                      <div key={prod.id} className="cop-add-prod-row">
                        <img src={versionAssetUrl(prod.image)} alt={prod.name} />
                        <div className="cop-add-prod-info">
                          <strong>{prod.name}</strong>
                          <span>₹{Number(prod.price).toLocaleString()}</span>
                        </div>
                        {inCart ? (
                          <div className="cop-qty-stepper">
                            <button
                              type="button"
                              onClick={() => onChangeQty?.(prod.id, -1)}
                              aria-label={`Remove one ${prod.name}`}
                            >
                              −
                            </button>
                            <span>{inCart.qty}</span>
                            <button
                              type="button"
                              onClick={() => onChangeQty?.(prod.id, 1)}
                              aria-label={`Add one more ${prod.name}`}
                            >
                              +
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="cop-add-item-btn"
                            onClick={() => onAddMoreItem?.(prod.id)}
                          >
                            + Add
                          </button>
                        )}
                      </div>
                    );
                  })}
              </div>

              <div className="cop-add-modal-foot">
                <button
                  type="button"
                  className="btn-gold-luxury"
                  onClick={() => setAddMoreOpen(false)}
                >
                  Done ({itemCount} {itemCount === 1 ? 'item' : 'items'})
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {previewBottle &&
        createPortal(
          <div
            className="adm-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label={previewBottle.name}
            onClick={(e) => {
              if (e.target === e.currentTarget) setPreviewBottle(null);
            }}
          >
            <div className="cop-preview-card">
              <img
                src={versionAssetUrl(previewBottle.image)}
                alt=""
                aria-hidden="true"
                className="cop-preview-blur-bg"
              />
              <div className="cop-preview-blur-veil" aria-hidden="true" />
              <button
                type="button"
                className="adm-drawer-close adm-modal-close-corner cop-preview-close"
                onClick={() => setPreviewBottle(null)}
                aria-label="Close image preview"
              >
                ×
              </button>
              <div className="cop-preview-img-stage">
                <img src={versionAssetUrl(previewBottle.image)} alt={previewBottle.name} />
              </div>
              <h3>{previewBottle.name}</h3>
              {previewBottle.badge && <p>{previewBottle.badge}</p>}
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
