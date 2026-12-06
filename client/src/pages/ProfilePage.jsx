import { useCallback, useEffect, useState } from 'react';
import {
  addAddressApi,
  editAddressAtApi,
  fetchMyOrdersApi,
} from '../services/api.js';
import UserAvatar from '../components/common/UserAvatar.jsx';

const TRACKING_STEPS = [
  { key: 'placed', label: 'Order Placed' },
  { key: 'packed', label: 'Packed' },
  { key: 'dispatched', label: 'Dispatched' },
  { key: 'out', label: 'Out for Delivery' },
  { key: 'delivered', label: 'Delivered' },
];

function getDeliveryDaysForOrder(order) {
  if (Number(order?.deliveryDays) >= 2 && Number(order?.deliveryDays) <= 5) {
    return Number(order.deliveryDays);
  }
  const code = String(order?.orderCode || order?._id || 'VLR');
  let hash = 0;
  for (let i = 0; i < code.length; i += 1) {
    hash = (hash * 31 + code.charCodeAt(i)) % 1000;
  }
  return 2 + (hash % 4); // 2 to 5 days
}

function getOrderTrackingState(order) {
  const days = getDeliveryDaysForOrder(order);
  const createdMs = new Date(order?.createdAt || Date.now()).getTime();
  const etaMs = createdMs + days * 24 * 60 * 60 * 1000;
  const isDeliveredStatus = String(order?.status || '').toLowerCase() === 'delivered';
  const rawRatio = isDeliveredStatus
    ? 1
    : Math.max(0, Math.min(1, (Date.now() - createdMs) / Math.max(1, etaMs - createdMs)));

  let activeIndex = 0;
  if (rawRatio >= 1) activeIndex = 4;
  else if (rawRatio >= 0.75) activeIndex = 3;
  else if (rawRatio >= 0.4) activeIndex = 2;
  else if (rawRatio >= 0.15) activeIndex = 1;

  const remainingDays = Math.max(0, Math.ceil((etaMs - Date.now()) / (24 * 60 * 60 * 1000)));
  const etaLabel = new Date(etaMs).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  return {
    activeIndex,
    percent: Math.round((activeIndex / (TRACKING_STEPS.length - 1)) * 100),
    etaText:
      activeIndex === 4
        ? `Delivered on ${etaLabel}`
        : remainingDays <= 1
          ? `Arriving tomorrow (${etaLabel})`
          : `Arriving in ${remainingDays} days (${etaLabel})`,
  };
}

export default function ProfilePage({
  user,
  onBack,
  onExploreProducts,
  onLogout,
  onUserUpdate,
  onReorder,
}) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const [editingIndex, setEditingIndex] = useState(null);
  const [addingNew, setAddingNew] = useState(false);
  const [addressInput, setAddressInput] = useState('');
  const [savingAddress, setSavingAddress] = useState(false);
  const [addressFeedback, setAddressFeedback] = useState('');

  const savedAddresses =
    Array.isArray(user?.addresses) && user.addresses.length > 0
      ? user.addresses
      : user?.address
        ? [user.address]
        : [];

  const loadOrders = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetchMyOrdersApi();
      setOrders(Array.isArray(res.orders) ? res.orders : []);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  if (!user) return null;

  const totalSpent = orders.reduce(
    (sum, o) => sum + Number(o.total || o.subtotal || 0),
    0
  );

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    const trimmed = addressInput.trim();
    if (!trimmed) return;
    setSavingAddress(true);
    setAddressFeedback('');
    try {
      const data =
        editingIndex !== null
          ? await editAddressAtApi({ index: editingIndex, address: trimmed })
          : await addAddressApi({ address: trimmed });
      if (data.user && onUserUpdate) {
        onUserUpdate(data.user);
      }
      setEditingIndex(null);
      setAddingNew(false);
      setAddressInput('');
      setAddressFeedback(
        editingIndex !== null ? 'Address updated.' : 'New address saved.'
      );
    } catch (err) {
      setAddressFeedback(err.message || 'Unable to save address.');
    } finally {
      setSavingAddress(false);
    }
  };

  return (
    <section className="pp-page" aria-label="VELOR Member Profile">
      <div className="pp-container">
        {/* Top Member Banner */}
        <div className="pp-hero-banner">
          <div className="pp-identity-wrap">
            <div className="pp-avatar">
              <UserAvatar
                src={user.avatar}
                name={user.name}
                email={user.email}
              />
            </div>
            <div>
              <h1 className="pp-name">{user.name}</h1>
              <p className="pp-email">{user.email}</p>
            </div>
          </div>

          <div className="pp-banner-right">
            <div className="pp-stats-row">
              <div className="pp-stat-box">
                <strong>{orders.length}</strong>
                <span>{orders.length === 1 ? 'Order Placed' : 'Orders Placed'}</span>
              </div>
              <div className="pp-stat-box">
                <strong>{savedAddresses.length}</strong>
                <span>{savedAddresses.length === 1 ? 'Saved Address' : 'Saved Addresses'}</span>
              </div>
              <div className="pp-stat-box">
                <strong>₹{totalSpent.toLocaleString()}</strong>
                <span>Total Spent</span>
              </div>
            </div>

            <button
              type="button"
              className="pp-signout-btn"
              onClick={onLogout}
            >
              Sign Out
            </button>
          </div>
        </div>

        {/* 2-Column Content Grid */}
        <div className="pp-grid">
          {/* Left: Your Orders */}
          <div className="pp-card">
            <div className="pp-card-head">
              <h2>Your Orders</h2>
              <div className="pp-head-actions">
                <span className="pp-count-pill">
                  {orders.length} {orders.length === 1 ? 'Order' : 'Orders'}
                </span>
                <button
                  type="button"
                  className="auth-back-btn pp-refresh-btn"
                  onClick={loadOrders}
                  disabled={loading}
                >
                  {loading ? 'Refreshing...' : 'Refresh'}
                </button>
              </div>
            </div>

            {loading ? (
              <div className="pp-loading">
                <div className="loading-spinner" />
                <p>Fetching your orders...</p>
              </div>
            ) : orders.length === 0 ? (
              <div className="pp-empty">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <circle cx="9" cy="21" r="1" />
                  <circle cx="20" cy="21" r="1" />
                  <path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6" />
                </svg>
                <h3>You haven&apos;t placed an order yet</h3>
                <p>Whenever you pick a fragrance you love, your order will show up right here.</p>
                <button
                  type="button"
                  className="btn-gold-luxury"
                  onClick={onExploreProducts}
                >
                  Browse Fragrances
                </button>
              </div>
            ) : (
              <div className="pp-orders-list">
                {orders.map((order, idx) => {
                  const items = Array.isArray(order.items) ? order.items : [];
                  const totalQty = items.reduce((s, it) => s + Number(it.qty || 1), 0);
                  const headlineName =
                    items.length === 1
                      ? items[0].name
                      : items.length > 1
                        ? `${items[0].name} + ${items.length - 1} more`
                        : 'VELOR Fragrance Order';
                  return (
                  <article key={order.orderCode || idx} className="pp-order-item">
                    <div className="pp-order-top">
                      <div>
                        <strong className="pp-order-code">{headlineName}</strong>
                        <span className="pp-order-date">
                          Qty: {totalQty} ·{' '}
                          {new Date(order.createdAt || Date.now()).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </span>
                      </div>
                      <span className={`vp-badge status-${(order.status || 'pending').toLowerCase()}`}>
                        {order.status === 'pending' ? 'Pending Confirmation' : order.status}
                      </span>
                    </div>

                    {items.length > 0 && (
                      <div className="pp-order-items-table">
                        {items.map((it, itemIdx) => (
                          <div key={`${it.id || itemIdx}-${itemIdx}`} className="pp-order-item-row">
                            <span className="pp-order-item-name">{it.name}</span>
                            <span className="pp-order-item-qty">Qty: {it.qty || 1}</span>
                            <strong className="pp-order-item-price">
                              ₹{(Number(it.price || 0) * Number(it.qty || 1)).toLocaleString()}
                            </strong>
                          </div>
                        ))}
                      </div>
                    )}

                    {(() => {
                      const track = getOrderTrackingState(order);
                      return (
                        <div className="pp-track-box" aria-label="Order delivery progress">
                          <div className="pp-track-head">
                            <span className="pp-track-stage-pill">
                              {TRACKING_STEPS[track.activeIndex].label}
                            </span>
                            <span className="pp-track-eta">{track.etaText}</span>
                          </div>
                          <div className="pp-track-bar-wrap">
                            <div className="pp-track-bar-bg">
                              <div
                                className="pp-track-bar-fill"
                                style={{ width: `${track.percent}%` }}
                              />
                            </div>
                            <div className="pp-track-steps">
                              {TRACKING_STEPS.map((st, sIdx) => (
                                <div
                                  key={st.key}
                                  className={`pp-track-step${
                                    sIdx < track.activeIndex
                                      ? ' done'
                                      : sIdx === track.activeIndex
                                        ? ' active'
                                        : ''
                                  }`}
                                >
                                  <span className="pp-track-dot" />
                                  <span className="pp-track-label">{st.label}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                    <div className="pp-order-bottom">
                      <span className="pp-order-meta">
                        {order.paymentSummary || 'Confirmed'}
                        {order.shippingAddress ? ` · ${order.shippingAddress}` : ''}
                      </span>
                      <div className="pp-order-bottom-actions">
                        <strong className="pp-order-total">
                          Total: ₹{Number(order.total || order.subtotal || 0).toLocaleString()}
                        </strong>
                        {items.length > 0 && (
                          <button
                            type="button"
                            className="pp-reorder-btn"
                            onClick={() => onReorder?.(items)}
                          >
                            Reorder
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Delivery Addresses & Account */}
          <div className="pp-side-col">
            <div className="pp-card">
              <div className="pp-card-head">
                <h2>Where We Deliver</h2>
                {!addingNew && editingIndex === null && (
                  <button
                    type="button"
                    className="vp-edit-btn"
                    onClick={() => {
                      setAddingNew(true);
                      setEditingIndex(null);
                      setAddressInput('');
                      setAddressFeedback('');
                    }}
                  >
                    + Add Address
                  </button>
                )}
              </div>

              {savedAddresses.length > 0 && (
                <div className="pp-addr-list">
                  {savedAddresses.map((addr, idx) => (
                    <div key={`${idx}-${addr.slice(0, 12)}`} className="pp-addr-row">
                      <p>{addr}</p>
                      <button
                        type="button"
                        className="vp-edit-btn"
                        onClick={() => {
                          setEditingIndex(idx);
                          setAddingNew(false);
                          setAddressInput(addr);
                          setAddressFeedback('');
                        }}
                      >
                        Edit
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {(addingNew || editingIndex !== null || savedAddresses.length === 0) && (
                <form className="vp-address-form" onSubmit={handleSaveAddress}>
                  <textarea
                    rows={3}
                    className="vp-textarea"
                    placeholder="House / Flat No., Street, Landmark, City, State & PIN Code"
                    value={addressInput}
                    onChange={(e) => setAddressInput(e.target.value)}
                    maxLength={300}
                    required
                  />
                  <div className="vp-address-actions">
                    {savedAddresses.length > 0 && (
                      <button
                        type="button"
                        className="vp-cancel-btn"
                        onClick={() => {
                          setEditingIndex(null);
                          setAddingNew(false);
                          setAddressInput('');
                        }}
                      >
                        Cancel
                      </button>
                    )}
                    <button
                      type="submit"
                      className="btn-gold-luxury vp-save-btn"
                      disabled={savingAddress}
                    >
                      {savingAddress
                        ? 'Saving...'
                        : editingIndex !== null
                          ? 'Update Address'
                          : 'Save Address'}
                    </button>
                  </div>
                </form>
              )}

              {addressFeedback && (
                <p className="vp-feedback">{addressFeedback}</p>
              )}
            </div>

            <div className="pp-card pp-account-details">
              <div className="pp-card-head">
                <h2>Your Details</h2>
              </div>
              <div className="pp-detail-row">
                <span>Name</span>
                <strong>{user.name}</strong>
              </div>
              <div className="pp-detail-row">
                <span>Email</span>
                <strong>{user.email}</strong>
              </div>
              <button
                type="button"
                className="pp-continue-btn"
                onClick={onBack}
              >
                Back to Shopping
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
