export default function CartDrawer({
  isOpen,
  cart,
  isCheckingOut,
  onClose,
  onChangeQty,
  onCheckout,
  onExploreProducts,
}) {
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const deliveryFee = subtotal > 3000 ? 0 : 199;
  const total = subtotal + deliveryFee;
  const itemCount = cart.reduce((sum, item) => sum + item.qty, 0);

  return (
    <>
      <div
        className={`cart-drawer-backdrop${isOpen ? ' open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        className={`cart-drawer${isOpen ? ' open' : ''}`}
        aria-label="Shopping Cart"
        role="dialog"
        aria-modal="true"
      >
        {/* ── Header ── */}
        <div className="cart-header">
          <div className="cart-header-left">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
              <line x1="3" y1="6" x2="21" y2="6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
              <path d="M16 10a4 4 0 01-8 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <h3 className="cart-title">YOUR BAG</h3>
            {itemCount > 0 && (
              <span className="cart-count-badge">{itemCount}</span>
            )}
          </div>
          <button className="btn-close-cart" onClick={onClose} aria-label="Close Cart">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M2 2l12 12M14 2L2 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
            </svg>
          </button>
        </div>

        {/* ── Body ── */}
        <div className="cart-body">
          {cart.length === 0 ? (
            <div className="cart-empty-state">
              <div className="cart-empty-icon">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none">
                  <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                  <line x1="3" y1="6" x2="21" y2="6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
                  <path d="M16 10a4 4 0 01-8 0" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <p className="cart-empty-title">Your bag is empty</p>
              <p className="cart-empty-sub">
                Discover our signature collection of rare botanical extraits.
              </p>
              <button className="cart-empty-cta" onClick={() => { onClose(); onExploreProducts?.(); }}>
                Explore Collection
              </button>
            </div>
          ) : (
            <>
              {cart.map((item) => (
                <div key={item.id} className="cart-item">
                  <div className="cart-item-img-wrap">
                    <img src={item.image} alt={item.name} className="cart-item-img" />
                  </div>
                  <div className="cart-item-info">
                    <div className="cart-item-name">{item.name}</div>
                    {item.badge && (
                      <span className="cart-item-badge">{item.badge}</span>
                    )}
                    <div className="cart-item-price">
                      ₹{(item.price * item.qty).toLocaleString()}
                      {item.qty > 1 && (
                        <span className="cart-item-unit-price">
                          ₹{Number(item.price).toLocaleString()} each
                        </span>
                      )}
                    </div>
                    <div className="cart-item-controls">
                      <div className="cart-item-qty">
                        <button
                          className="qty-btn"
                          onClick={() => onChangeQty(item.id, -1)}
                          aria-label={`Decrease quantity of ${item.name}`}
                        >
                          −
                        </button>
                        <span className="qty-value">{item.qty}</span>
                        <button
                          className="qty-btn"
                          onClick={() => onChangeQty(item.id, 1)}
                          aria-label={`Increase quantity of ${item.name}`}
                        >
                          +
                        </button>
                      </div>
                      <button
                        className="cart-item-remove"
                        onClick={() => onChangeQty(item.id, -item.qty)}
                        aria-label={`Remove ${item.name}`}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>

        {/* ── Footer ── */}
        {cart.length > 0 && (
          <div className="cart-footer">
            {/* Order summary */}
            <div className="cart-summary">
              <div className="cart-summary-row">
                <span>Subtotal ({itemCount} {itemCount === 1 ? 'item' : 'items'})</span>
                <span>₹{subtotal.toLocaleString()}</span>
              </div>
              <div className="cart-summary-row">
                <span>Delivery</span>
                {deliveryFee === 0 ? (
                  <span className="cart-free-label">FREE</span>
                ) : (
                  <span>₹{deliveryFee}</span>
                )}
              </div>
              {deliveryFee > 0 && (
                <div className="cart-summary-row" style={{ fontSize: '0.74rem', color: 'var(--gold-600)' }}>
                  <span>Free delivery on orders above ₹3,000</span>
                  <span>+₹{(3001 - subtotal).toLocaleString()} left</span>
                </div>
              )}
              <div className="cart-summary-divider" />
              <div className="cart-summary-row cart-summary-total">
                <span>Total</span>
                <span>₹{total.toLocaleString()}</span>
              </div>
            </div>

            {/* Trust badges */}
            <div className="cart-trust-badges">
              <div className="cart-trust-badge">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                  <rect x="3" y="11" width="18" height="11" rx="2" stroke="currentColor" strokeWidth="1.8"/>
                  <path d="M7 11V7a5 5 0 0110 0v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
                </svg>
                Secure checkout
              </div>
              <div className="cart-trust-badge">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                  <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                Free delivery
              </div>
              <div className="cart-trust-badge">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                100% authentic
              </div>
            </div>

            <button
              className="btn-gold-luxury cart-checkout-btn"
              onClick={onCheckout}
              disabled={isCheckingOut || cart.length === 0}
            >
              {isCheckingOut ? (
                <span className="cart-checkout-spinner">Confirming…</span>
              ) : (
                <>Secure Checkout · ₹{total.toLocaleString()}</>
              )}
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
