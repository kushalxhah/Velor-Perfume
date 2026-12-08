import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { versionAssetUrl } from '../data/products.js';
import UserAvatar from '../components/common/UserAvatar.jsx';
import ForgotProgressBar from '../components/common/ForgotProgressBar.jsx';
import {
  addAdminProductApi,
  adminLoginApi,
  confirmAdminOrderApi,
  deleteAdminProductApi,
  fetchAdminDashboardApi,
  forgotPasswordApi,
  resetPasswordApi,
  restoreAdminProductApi,
  verifyOtpApi,
} from '../services/api.js';

const CATEGORY_GROUPS = [
  { key: 'her', label: 'Female', catalogTitle: 'For Her', accent: '#c85a77' },
  { key: 'him', label: 'Male', catalogTitle: 'For Him', accent: '#2c5bb8' },
  { key: 'unisex', label: 'Unisex', catalogTitle: 'Unisex', accent: '#b2873d' },
];

const GRAPH_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'her', label: 'Female' },
  { id: 'him', label: 'Male' },
  { id: 'unisex', label: 'Unisex' },
];

const CATEGORY_OPTIONS = [
  { value: 'her', label: 'For Her' },
  { value: 'him', label: 'For Him' },
  { value: 'unisex', label: 'Unisex' },
];

function getQuickViewImageUrl(imageUrl) {
  const match = /\/bottles\/(\d+)\.png/i.exec(String(imageUrl || ''));
  if (!match) return imageUrl;
  const n = parseInt(match[1], 10);
  if (n >= 1 && n <= 15) {
    return `/assets/quick%20view/${n * 2 - 1}.png`;
  }
  return imageUrl;
}

function buildSmoothCurvePaths(points, baselineY, topY) {
  if (!points || points.length === 0) return { lineD: '', areaD: '' };
  if (points.length === 1) {
    const p = points[0];
    return {
      lineD: `M ${p.cx} ${p.cy}`,
      areaD: `M ${p.cx} ${baselineY} L ${p.cx} ${p.cy} L ${p.cx} ${baselineY} Z`,
    };
  }
  const clampY = (y) => Math.max(topY, Math.min(baselineY, y));
  let lineD = `M ${points[0].cx} ${points[0].cy}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const cp1x = p1.cx + (p2.cx - p1.cx) * 0.38;
    const cp1y = clampY(p1.cy + ((p2.cy - p0.cy) * 0.18));
    const cp2x = p2.cx - (p2.cx - p1.cx) * 0.38;
    const cp2y = clampY(p2.cy - ((p3.cy - p1.cy) * 0.18));
    lineD += ` C ${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2.cx.toFixed(1)},${p2.cy.toFixed(1)}`;
  }
  const last = points[points.length - 1];
  const first = points[0];
  const areaD = `${lineD} L ${last.cx.toFixed(1)} ${baselineY} L ${first.cx.toFixed(1)} ${baselineY} Z`;
  return { lineD, areaD };
}

export default function AdminPage({
  adminUser,
  onAdminAuthSuccess,
  onLogout,
  onProductsRefresh,
}) {
  const isAdminAuthenticated = Boolean(adminUser && adminUser.role === 'admin');

  // Admin sign-in & 3-step forgot-password states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');

  const [forgotStep, setForgotStep] = useState(''); // '' | 'email' | 'otp' | 'reset'
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotOtp, setForgotOtp] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [showForgotPassword, setShowForgotPassword] = useState(false);

  // Admin portal views: 'dashboard' | 'customers' | 'products' | 'removed'
  const [activeTab, setActiveTab] = useState('dashboard');
  const [orderFilter, setOrderFilter] = useState('all'); // 'all' | 'pending' | 'confirmed'
  const [graphCategory, setGraphCategory] = useState('all'); // 'all' | 'her' | 'him' | 'unisex'
  const [hoveredBarKey, setHoveredBarKey] = useState(null);
  const [dashboard, setDashboard] = useState({
    stats: { totalUsers: 0, totalOrders: 0, totalRevenue: 0, pendingOrders: 0 },
    users: [],
    orders: [],
    products: [],
  });

  // Customer directory selection + smooth open/close animation state
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [drawerCustomer, setDrawerCustomer] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const closeTimerRef = useRef(null);

  // Available product info modal popup state
  const [popupProduct, setPopupProduct] = useState(null);

  // Custom theme-matched Category dropdown & Order status dropdown state
  const [catMenuOpen, setCatMenuOpen] = useState(false);
  const catSelectRef = useRef(null);
  const [openOrderMenuId, setOpenOrderMenuId] = useState('');
  const [trendingFallbackImg, setTrendingFallbackImg] = useState(false);

  const [loadingDash, setLoadingDash] = useState(false);
  const [dashError, setDashError] = useState('');
  const [busyOrderId, setBusyOrderId] = useState('');
  const [busyProductId, setBusyProductId] = useState('');

  // Add new product form (empty initial values, placeholders only, file upload)
  const [newProdName, setNewProdName] = useState('');
  const [newProdCategory, setNewProdCategory] = useState('her');
  const [newProdPrice, setNewProdPrice] = useState('');
  const [newProdOriginalPrice, setNewProdOriginalPrice] = useState('');
  const [newProdNotes, setNewProdNotes] = useState('');
  const [newProdImageDataUrl, setNewProdImageDataUrl] = useState('');
  const [newProdImageDataUrls, setNewProdImageDataUrls] = useState([]);
  const [newProdImageName, setNewProdImageName] = useState('');
  const [fileInputKey, setFileInputKey] = useState(0);
  const [addingProduct, setAddingProduct] = useState(false);

  const loadDashboard = useCallback(async () => {
    if (!isAdminAuthenticated) return;
    setLoadingDash(true);
    setDashError('');
    try {
      const data = await fetchAdminDashboardApi();
      const usersList = Array.isArray(data.users) ? data.users : [];
      setDashboard({
        stats: data.stats || { totalUsers: 0, totalOrders: 0, totalRevenue: 0, pendingOrders: 0 },
        users: usersList,
        orders: Array.isArray(data.orders) ? data.orders : [],
        products: Array.isArray(data.products) ? data.products : [],
      });
      setSelectedUserId((prev) =>
        prev && usersList.some((u) => u.id === prev) ? prev : null
      );
    } catch (err) {
      setDashError(err.message || 'Unable to load admin metrics.');
    } finally {
      setLoadingDash(false);
    }
  }, [isAdminAuthenticated]);

  useEffect(() => {
    if (isAdminAuthenticated) {
      loadDashboard();
    }
  }, [isAdminAuthenticated, loadDashboard]);

  // Close custom Category or Order Status dropdowns on outside click or Escape
  useEffect(() => {
    if (!catMenuOpen && !openOrderMenuId) return undefined;
    const onOutside = (e) => {
      if (catMenuOpen && catSelectRef.current && !catSelectRef.current.contains(e.target)) {
        setCatMenuOpen(false);
      }
      if (openOrderMenuId && !e.target.closest?.('[data-order-status-menu]')) {
        setOpenOrderMenuId('');
      }
    };
    const onEsc = (e) => {
      if (e.key === 'Escape') {
        setCatMenuOpen(false);
        setOpenOrderMenuId('');
      }
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onEsc);
    };
  }, [catMenuOpen, openOrderMenuId]);

  // Lock background page scroll while Product Info popup modal is open
  useEffect(() => {
    if (!popupProduct) return undefined;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    const onEsc = (e) => {
      if (e.key === 'Escape') setPopupProduct(null);
    };
    window.addEventListener('keydown', onEsc);
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.removeEventListener('keydown', onEsc);
    };
  }, [popupProduct]);

  // Synchronize smooth open / close animation whenever selectedUserId changes
  useEffect(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (selectedUserId) {
      const match = dashboard.users.find((u) => u.id === selectedUserId) || null;
      if (match) {
        setDrawerCustomer(match);
        window.requestAnimationFrame(() => {
          setDrawerOpen(true);
        });
      }
    } else {
      setDrawerOpen(false);
      closeTimerRef.current = setTimeout(() => {
        setDrawerCustomer(null);
      }, 320);
    }
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, [selectedUserId, dashboard.users]);

  const handleToggleCustomer = (custId) => {
    setSelectedUserId((prev) => (prev === custId ? null : custId));
  };

  // Market Demand & Trending Product computation across Female / Male / Unisex
  const demandAnalytics = useMemo(() => {
    const catalog = dashboard.products.filter((p) => !p.isBundle);
    const unitsById = new Map();
    const revenueById = new Map();

    const byName = new Map();
    const byShortName = new Map();
    for (const p of catalog) {
      const key = String(p.name || '').trim().toLowerCase();
      byName.set(key, p.id);
      byShortName.set(key.replace(/^velor\s+/, ''), p.id);
    }

    for (const order of dashboard.orders) {
      for (const it of order.items || []) {
        const qty = Number(it.qty || 1);
        const lineRev = Number(it.price || 0) * qty;
        const itemId = String(it.id || '');

        if (itemId.startsWith('velor-deal-5') && it.badge) {
          const picks = String(it.badge)
            .split(',')
            .map((s) => s.trim().toLowerCase())
            .filter(Boolean);
          const perPickRev = picks.length > 0 ? lineRev / picks.length : 0;
          for (const shortName of picks) {
            const matchedId = byShortName.get(shortName) || byName.get(shortName);
            if (matchedId) {
              unitsById.set(matchedId, (unitsById.get(matchedId) || 0) + qty);
              revenueById.set(matchedId, (revenueById.get(matchedId) || 0) + perPickRev);
            }
          }
        } else {
          const matchedId =
            catalog.find((p) => p.id === itemId)?.id ||
            byName.get(String(it.name || '').trim().toLowerCase());
          if (matchedId) {
            unitsById.set(matchedId, (unitsById.get(matchedId) || 0) + qty);
            revenueById.set(matchedId, (revenueById.get(matchedId) || 0) + lineRev);
          }
        }
      }
    }

    const enriched = catalog.map((p) => ({
      ...p,
      unitsSold: unitsById.get(p.id) || 0,
      revenue: Math.round(revenueById.get(p.id) || 0),
    }));

    const groups = CATEGORY_GROUPS.map((grp) => {
      const items = enriched
        .filter((p) => p.category === grp.key && p.inCatalog !== false)
        .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99) || a.name.localeCompare(b.name));
      const groupUnits = items.reduce((sum, it) => sum + it.unitsSold, 0);
      const groupRevenue = items.reduce((sum, it) => sum + it.revenue, 0);
      return {
        ...grp,
        items,
        groupUnits,
        groupRevenue,
      };
    });

    const allOrderedItems = groups.flatMap((grp) =>
      grp.items.map((item) => ({
        ...item,
        groupAccent: grp.accent,
        groupLabel: grp.label,
      }))
    );

    const sortedByDemand = [...enriched].sort(
      (a, b) => b.unitsSold - a.unitsSold || b.revenue - a.revenue
    );
    const trending = sortedByDemand[0] || null;

    return { groups, allOrderedItems, trending };
  }, [dashboard.products, dashboard.orders]);

  // Build active SVG Line Chart series based on selected graphCategory ('all' | 'her' | 'him' | 'unisex')
  const chartData = useMemo(() => {
    const sourceItems =
      graphCategory === 'all'
        ? demandAnalytics.allOrderedItems
        : (demandAnalytics.groups.find((g) => g.key === graphCategory)?.items || []).map((item) => ({
            ...item,
            groupAccent:
              demandAnalytics.groups.find((g) => g.key === graphCategory)?.accent || '#c49b52',
          }));

    const bars = sourceItems.map((item) => ({
      key: item.id,
      label: item.name.replace(/^Velor\s+/i, ''),
      fullName: item.name,
      categoryLabel:
        item.category === 'her' ? 'Female' : item.category === 'him' ? 'Male' : 'Unisex',
      value: item.unitsSold,
      revenue: item.revenue,
      color: item.groupAccent || '#c49b52',
    }));

    const peakVal = Math.max(0, ...bars.map((b) => b.value));
    const maxVal = peakVal <= 4 ? 4 : Math.ceil(peakVal / 4) * 4;
    const totalUnits = bars.reduce((s, b) => s + b.value, 0);
    const totalRev = bars.reduce((s, b) => s + b.revenue, 0);
    const topItem = [...bars].sort((a, b) => b.value - a.value || b.revenue - a.revenue)[0] || null;

    return { bars, maxVal, totalUnits, totalRev, topItem };
  }, [demandAnalytics, graphCategory]);

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthSubmitting(true);
    try {
      const data = await adminLoginApi({ email, password });
      setPassword('');
      onAdminAuthSuccess(data.user, data.message);
    } catch (err) {
      setAuthError(err.message || 'Admin sign in failed.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSendAdminOtp = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthSubmitting(true);
    try {
      await forgotPasswordApi({ email: forgotEmail, portal: 'admin' });
      setForgotStep('otp');
    } catch (err) {
      setAuthError(err.message || 'Unable to send OTP.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleVerifyAdminOtpStep = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthSubmitting(true);
    try {
      await verifyOtpApi({ email: forgotEmail, otp: forgotOtp, portal: 'admin' });
      setForgotStep('reset');
    } catch (err) {
      setAuthError(err.message || 'Invalid or expired OTP.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleResetAdminPasswordStep = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthSubmitting(true);
    try {
      await resetPasswordApi({
        email: forgotEmail,
        otp: forgotOtp,
        newPassword: forgotNewPassword,
        portal: 'admin',
      });
      setEmail(forgotEmail);
      setForgotOtp('');
      setForgotNewPassword('');
      setForgotStep('');
    } catch (err) {
      setAuthError(err.message || 'Unable to update password.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleConfirmOrder = async (orderId, nextStatus = 'confirmed') => {
    setBusyOrderId(orderId);
    setDashError('');
    try {
      await confirmAdminOrderApi(orderId, nextStatus);
      await loadDashboard();
    } catch (err) {
      setDashError(err.message || 'Failed to update order.');
    } finally {
      setBusyOrderId('');
    }
  };

  const handleImageFileChange = async (e) => {
    const files = Array.from(e.target.files || []);
    setDashError('');
    if (files.length === 0) {
      return;
    }
    const invalid = files.find((f) => !f.type.startsWith('image/'));
    if (invalid) {
      setDashError('Please select valid image files (PNG, JPG, WEBP).');
      return;
    }
    const readAsDataUrl = (file) =>
      new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
        reader.onerror = () => resolve('');
        reader.readAsDataURL(file);
      });

    const dataUrls = (await Promise.all(files.map(readAsDataUrl))).filter(Boolean);
    if (dataUrls.length === 0) return;

    setNewProdImageDataUrls((prev) => {
      const merged = [...prev, ...dataUrls];
      setNewProdImageDataUrl(merged[0] || '');
      return merged;
    });
    setNewProdImageName((prev) =>
      prev ? `${prev}, ${files.map((f) => f.name).join(', ')}` : files.map((f) => f.name).join(', ')
    );
  };

  const handleRemoveNewProdImage = (idxToRemove) => {
    setNewProdImageDataUrls((prev) => {
      const next = prev.filter((_, i) => i !== idxToRemove);
      setNewProdImageDataUrl(next[0] || '');
      if (next.length === 0) setNewProdImageName('');
      return next;
    });
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    setDashError('');
    if (newProdImageDataUrls.length === 0 && !newProdImageDataUrl) {
      setDashError('Please upload at least one fragrance bottle image from your computer.');
      return;
    }
    setAddingProduct(true);
    try {
      await addAdminProductApi({
        name: newProdName,
        category: newProdCategory,
        price: Number(newProdPrice),
        originalPrice: Number(newProdOriginalPrice),
        notes: newProdNotes,
        imageDataUrl: newProdImageDataUrls[0] || newProdImageDataUrl,
        imageDataUrls: newProdImageDataUrls.length > 0 ? newProdImageDataUrls : [newProdImageDataUrl],
        imageFilename: newProdImageName,
      });
      setNewProdName('');
      setNewProdPrice('');
      setNewProdOriginalPrice('');
      setNewProdNotes('');
      setNewProdImageDataUrl('');
      setNewProdImageDataUrls([]);
      setNewProdImageName('');
      setFileInputKey((k) => k + 1);
      await loadDashboard();
      onProductsRefresh?.();
    } catch (err) {
      setDashError(err.message || 'Unable to add product.');
    } finally {
      setAddingProduct(false);
    }
  };

  const handleDeleteProduct = async (productId, permanent = false) => {
    setBusyProductId(productId);
    setDashError('');
    try {
      await deleteAdminProductApi(productId, permanent);
      setPopupProduct((prev) =>
        prev && (prev.id === productId || prev._id === productId) ? null : prev
      );
      await loadDashboard();
      onProductsRefresh?.();
    } catch (err) {
      setDashError(err.message || 'Unable to remove product.');
    } finally {
      setBusyProductId('');
    }
  };

  const handleRestoreProduct = async (productId) => {
    setBusyProductId(productId);
    setDashError('');
    try {
      await restoreAdminProductApi(productId);
      await loadDashboard();
      onProductsRefresh?.();
    } catch (err) {
      setDashError(err.message || 'Unable to restore product.');
    } finally {
      setBusyProductId('');
    }
  };

  // ── 1. ADMIN SIGN-IN VIEW ───────────────────────────────────────────
  if (!isAdminAuthenticated) {
    return (
      <section className="adm-auth-page" aria-label="VELOR Admin Sign In">
        <div className="adm-auth-card">
          <div className="adm-brand-lockup">
            <svg viewBox="0 0 36 30" width="28" height="24" fill="none" aria-hidden="true">
              <path
                d="M4 5L18 26L32 5M9.5 5L18 18.5L26.5 5"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <div>
              <span>VELOR</span>
              <small>ADMIN ATELIER</small>
            </div>
          </div>

          <h1 className="adm-auth-title">
            {forgotStep ? 'Reset Admin Password' : 'Admin Sign In'}
          </h1>
          <p className="adm-auth-subtitle">
            {forgotStep === 'email'
              ? 'Enter your admin email address to receive a 6-digit verification OTP.'
              : forgotStep === 'otp'
                ? `Enter the 6-digit verification OTP sent to ${forgotEmail}.`
                : forgotStep === 'reset'
                  ? `OTP verified for ${forgotEmail}. Set your new permanent password below.`
                  : 'Sign in with your administrator credentials.'}
          </p>

          {authError && (
            <div className="auth-error-banner" role="alert">{authError}</div>
          )}

          {forgotStep && <ForgotProgressBar step={forgotStep} />}

          {forgotStep === 'email' ? (
            <form className="auth-form-stack" onSubmit={handleSendAdminOtp}>
              <div className="auth-field-group">
                <label htmlFor="adm-forgot-email">Admin Email Address</label>
                <input
                  id="adm-forgot-email"
                  type="email"
                  placeholder="enter your email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="btn-gold-luxury auth-submit-btn" disabled={authSubmitting}>
                {authSubmitting ? 'Sending OTP...' : 'Next Step · Send OTP'}
              </button>
              <button
                type="button"
                className="auth-link-btn"
                onClick={() => {
                  setForgotStep('');
                  setAuthError('');
                }}
              >
                Back to Sign In
              </button>
            </form>
          ) : forgotStep === 'otp' ? (
            <form className="auth-form-stack" onSubmit={handleVerifyAdminOtpStep}>
              <div className="auth-field-group">
                <label htmlFor="adm-forgot-otp">6-Digit Email OTP</label>
                <input
                  id="adm-forgot-otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="123456"
                  value={forgotOtp}
                  onChange={(e) => setForgotOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  required
                />
              </div>
              <button type="submit" className="btn-gold-luxury auth-submit-btn" disabled={authSubmitting}>
                {authSubmitting ? 'Verifying OTP...' : 'Verify OTP'}
              </button>
              <div className="auth-forgot-actions">
                <button
                  type="button"
                  className="auth-link-btn"
                  onClick={() => {
                    setAuthError('');
                    setForgotStep('email');
                  }}
                >
                  Change Email
                </button>
                <button
                  type="button"
                  className="auth-link-btn"
                  onClick={() => {
                    setForgotStep('');
                    setAuthError('');
                  }}
                >
                  Back to Sign In
                </button>
              </div>
            </form>
          ) : forgotStep === 'reset' ? (
            <form className="auth-form-stack" onSubmit={handleResetAdminPasswordStep}>
              <div className="auth-field-group">
                <label htmlFor="adm-forgot-pass">New Password</label>
                <div className="auth-password-wrap">
                  <input
                    id="adm-forgot-pass"
                    type={showForgotPassword ? 'text' : 'password'}
                    placeholder="Minimum 6 characters"
                    value={forgotNewPassword}
                    onChange={(e) => setForgotNewPassword(e.target.value)}
                    required
                    minLength={6}
                  />
                  <button
                    type="button"
                    className="auth-eye-btn"
                    onClick={() => setShowForgotPassword((prev) => !prev)}
                    aria-label={showForgotPassword ? 'Hide password' : 'Show password'}
                  >
                    {showForgotPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>
              <button type="submit" className="btn-gold-luxury auth-submit-btn" disabled={authSubmitting}>
                {authSubmitting ? 'Updating Password...' : 'Set New Password'}
              </button>
              <button
                type="button"
                className="auth-link-btn"
                onClick={() => {
                  setForgotStep('');
                  setAuthError('');
                }}
              >
                Back to Sign In
              </button>
            </form>
          ) : (
            <form className="auth-form-stack" onSubmit={handleAdminLogin}>
              <div className="auth-field-group">
                <label htmlFor="adm-email-input">Admin Email Address</label>
                <input
                  id="adm-email-input"
                  type="email"
                  placeholder="enter email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="auth-field-group">
                <div className="auth-label-row">
                  <label htmlFor="adm-password-input">Password</label>
                  <button
                    type="button"
                    className="auth-forgot-link"
                    onClick={() => {
                      setForgotEmail('');
                      setForgotOtp('');
                      setForgotNewPassword('');
                      setForgotStep('email');
                      setAuthError('');
                    }}
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="auth-password-wrap">
                  <input
                    id="adm-password-input"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="auth-eye-btn"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              <button type="submit" className="btn-gold-luxury auth-submit-btn" disabled={authSubmitting}>
                {authSubmitting ? 'Signing In...' : 'Sign In'}
              </button>
            </form>
          )}
        </div>
      </section>
    );
  }

  // ── 2. AUTHENTICATED ADMIN PORTAL ──────────────────────────────────
  const filteredOrders = dashboard.orders.filter((ord) => {
    const st = (ord.status || 'pending').toLowerCase();
    if (orderFilter === 'pending') return st === 'pending';
    if (orderFilter === 'confirmed') return st !== 'pending';
    return true;
  });

  const activeCatalogProducts = dashboard.products.filter(
    (p) => !p.isBundle && p.inCatalog !== false
  );
  const removedProducts = dashboard.products.filter(
    (p) => !p.isBundle && p.inCatalog === false
  );

  const selectedCategoryLabel =
    CATEGORY_OPTIONS.find((opt) => opt.value === newProdCategory)?.label || 'For Her';

  const renderOrderActionControl = (order) => {
    const orderId = String(order._id || order.orderCode || '');
    const status = (order.status || 'pending').toLowerCase();
    const isPending = status === 'pending';
    if (isPending) {
      return (
        <button
          type="button"
          className="btn-gold-luxury adm-confirm-btn"
          disabled={busyOrderId === orderId}
          onClick={() => handleConfirmOrder(orderId, 'confirmed')}
        >
          {busyOrderId === orderId ? 'Confirming...' : 'Confirm Order'}
        </button>
      );
    }

    const currentVal = status === 'delivered' ? 'delivered' : 'confirmed';
    const currentLabel = currentVal === 'delivered' ? 'Delivered' : 'Confirm';
    const isOpen = openOrderMenuId === orderId;

    return (
      <div
        className="adm-custom-select-wrap adm-order-status-wrap"
        data-order-status-menu="true"
      >
        <button
          type="button"
          className={`adm-custom-select-btn adm-status-dropdown-btn${isOpen ? ' open' : ''}`}
          disabled={busyOrderId === orderId}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-label={`Order ${order.orderCode} status`}
          onClick={() => setOpenOrderMenuId((prev) => (prev === orderId ? '' : orderId))}
        >
          <span>{currentLabel}</span>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>

        {isOpen && (
          <div className="adm-custom-select-menu adm-status-dropdown-menu" role="listbox">
            {[
              { value: 'confirmed', label: 'Confirm' },
              { value: 'delivered', label: 'Delivered' },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={currentVal === opt.value}
                className={`adm-custom-option${currentVal === opt.value ? ' active' : ''}`}
                onClick={() => {
                  setOpenOrderMenuId('');
                  if (opt.value !== currentVal) {
                    handleConfirmOrder(orderId, opt.value);
                  }
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  // Industry-grade SVG Area/Line Graph geometry with smooth cubic Bezier curve
  const svgWidth = 720;
  const svgHeight = 276;
  const padLeft = 42;
  const padRight = 24;
  const padTop = 30;
  const padBottom = 50;
  const plotW = svgWidth - padLeft - padRight;
  const plotH = svgHeight - padTop - padBottom;
  const baselineY = padTop + plotH;
  const pointCount = chartData.bars.length;
  const stepW = pointCount > 1 ? plotW / (pointCount - 1) : plotW;
  const yTicks = [0, 0.25, 0.5, 0.75, 1];
  const lineColor =
    graphCategory === 'her'
      ? '#c85a77'
      : graphCategory === 'him'
        ? '#2c5bb8'
        : graphCategory === 'unisex'
          ? '#b2873d'
          : '#b88635';

  const plottedPoints = chartData.bars.map((bar, idx) => {
    const cx =
      pointCount <= 1
        ? padLeft + plotW / 2
        : padLeft + idx * stepW;
    const cy = baselineY - (bar.value / chartData.maxVal) * plotH;
    return { ...bar, cx, cy };
  });
  const { lineD, areaD } = buildSmoothCurvePaths(plottedPoints, baselineY, padTop);
  const activeHoverBar = plottedPoints.find((b) => b.key === hoveredBarKey) || null;

  return (
    <section className="adm-portal" aria-label="VELOR Admin Portal">
      <div className="home-curve-arch-top pdp-top-curve" aria-hidden="true">
        <svg viewBox="0 0 1440 72" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M0,72 Q360,0 720,16 Q1080,32 1440,0 L1440,72 Z" fill="rgba(250, 247, 242, 0.72)" />
          <path d="M0,72 Q360,0 720,16 Q1080,32 1440,0" fill="none" stroke="rgba(196,155,82,0.28)" strokeWidth="1.3" />
        </svg>
      </div>

      <div className="adm-container">
        {/* Top Luxury Pill Navbar */}
        <header className="adm-header">
          <div className="adm-header-brand">
            <div className="adm-brand-lockup adm-brand-inline">
              <svg viewBox="0 0 36 30" width="26" height="22" fill="none" aria-hidden="true">
                <path
                  d="M4 5L18 26L32 5M9.5 5L18 18.5L26.5 5"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <div>
                <span>VELOR</span>
                <small>ADMIN PORTAL</small>
              </div>
            </div>
          </div>

          <nav className="adm-nav-pill" role="tablist" aria-label="Admin Portal Sections">
            {[
              { id: 'dashboard', label: 'Dashboard' },
              { id: 'customers', label: 'Customers' },
              { id: 'products', label: 'Manage Products' },
              { id: 'removed', label: 'Removed Products' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={activeTab === item.id}
                className={`adm-tab${activeTab === item.id ? ' active' : ''}`}
                onClick={() => setActiveTab(item.id)}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="adm-header-actions">
            <button type="button" className="auth-back-btn" onClick={loadDashboard} disabled={loadingDash}>
              {loadingDash ? 'Refreshing...' : 'Refresh'}
            </button>
            <button type="button" className="pp-signout-btn" onClick={onLogout}>
              Sign Out
            </button>
          </div>
        </header>

        {dashError && <div className="auth-error-banner" role="alert">{dashError}</div>}

        {/* VIEW 1: DASHBOARD */}
        {activeTab === 'dashboard' && (
          <div className="adm-dashboard-stack">
            <div className="adm-kpi-grid">
              <div className="adm-kpi-card">
                <span className="adm-kpi-label">Total Customers</span>
                <strong className="adm-kpi-value">{dashboard.stats.totalUsers}</strong>
              </div>

              <div className="adm-kpi-card">
                <span className="adm-kpi-label">Total Orders</span>
                <strong className="adm-kpi-value">{dashboard.stats.totalOrders}</strong>
              </div>

              <div className="adm-kpi-card adm-kpi-gold">
                <span className="adm-kpi-label">Total Revenue</span>
                <strong className="adm-kpi-value">
                  ₹{Number(dashboard.stats.totalRevenue || 0).toLocaleString()}
                </strong>
              </div>
            </div>

            {/* Market Demand Visual Graph + Trending Product Spotlight */}
            <div className="adm-analytics-grid">
              <div className="adm-card adm-demand-card">
                <div className="adm-card-head adm-graph-head">
                  <div>
                    <h2>Product Demand Graph</h2>
                    <span>
                      {activeHoverBar
                        ? `${activeHoverBar.fullName || activeHoverBar.label}: ${activeHoverBar.value} ordered`
                        : graphCategory === 'all'
                          ? 'Collection demand curve across Male, Female & Unisex'
                          : `Individual fragrance demand in ${GRAPH_FILTERS.find((g) => g.id === graphCategory)?.label || ''}`}
                    </span>
                  </div>

                  <div className="adm-filter-pills" role="tablist" aria-label="Graph category filter">
                    {GRAPH_FILTERS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        role="tab"
                        aria-selected={graphCategory === f.id}
                        className={`adm-filter-btn${graphCategory === f.id ? ' active' : ''}`}
                        onClick={() => {
                          setGraphCategory(f.id);
                          setHoveredBarKey(null);
                        }}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="adm-svg-chart-wrap">
                  <div className="adm-chart-legend-bar">
                    <div className="adm-chart-legend-items">
                      {demandAnalytics.groups.map((grp) => (
                        <span key={grp.key} className="adm-chart-legend-item">
                          <i style={{ background: grp.accent }} />
                          <span>{grp.label}</span>
                        </span>
                      ))}
                    </div>
                  </div>

                  <svg
                    viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                    className="adm-svg-chart"
                    role="img"
                    aria-label="Product sales demand area line graph"
                  >
                    <defs>
                      <linearGradient id="velorAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={lineColor} stopOpacity="0.28" />
                        <stop offset="85%" stopColor={lineColor} stopOpacity="0.04" />
                        <stop offset="100%" stopColor={lineColor} stopOpacity="0" />
                      </linearGradient>
                    </defs>

                    {/* Horizontal Gridlines + Y-Axis Scale */}
                    {yTicks.map((ratio) => {
                      const val = Math.round(chartData.maxVal * ratio);
                      const y = baselineY - plotH * ratio;
                      return (
                        <g key={ratio}>
                          <line
                            x1={padLeft}
                            y1={y}
                            x2={svgWidth - padRight}
                            y2={y}
                            stroke={ratio === 0 ? 'rgba(130, 122, 114, 0.36)' : 'rgba(196, 155, 82, 0.18)'}
                            strokeDasharray={ratio === 0 ? undefined : '4 4'}
                            strokeWidth={ratio === 0 ? '1.2' : '1'}
                          />
                          <text
                            x={padLeft - 10}
                            y={y + 4}
                            textAnchor="end"
                            className="adm-chart-axis-text"
                          >
                            {val}
                          </text>
                        </g>
                      );
                    })}

                    {/* Clean Y-Axis Spine */}
                    <line
                      x1={padLeft}
                      y1={padTop}
                      x2={padLeft}
                      y2={baselineY}
                      stroke="rgba(130, 122, 114, 0.34)"
                      strokeWidth="1.2"
                    />

                    {/* Smooth Shaded Gradient Area */}
                    {areaD && (
                      <path
                        d={areaD}
                        fill="url(#velorAreaGrad)"
                        className="adm-chart-area-path"
                      />
                    )}

                    {/* Smooth Cubic Bezier Curve */}
                    {lineD && (
                      <path
                        d={lineD}
                        fill="none"
                        stroke={lineColor}
                        strokeWidth="2.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="adm-chart-line-path"
                      />
                    )}

                    {/* Active Vertical Crosshair Guide */}
                    {activeHoverBar && (
                      <line
                        x1={activeHoverBar.cx}
                        y1={padTop}
                        x2={activeHoverBar.cx}
                        y2={baselineY}
                        stroke={activeHoverBar.color || lineColor}
                        strokeOpacity="0.4"
                        strokeDasharray="3 3"
                        strokeWidth="1.2"
                      />
                    )}

                    {/* Data Nodes, Wide Hit Columns & X-Axis Labels */}
                    {plottedPoints.map((pt, idx) => {
                      const isHovered = hoveredBarKey === pt.key;
                      const dotColor = graphCategory === 'all' ? pt.color : lineColor;
                      const hitWidth = pointCount <= 1 ? plotW : Math.max(24, stepW);
                      const showLabel =
                        pointCount <= 9 ||
                        idx % 2 === 0 ||
                        isHovered;
                      return (
                        <g
                          key={pt.key}
                          className="adm-chart-bar-group"
                          onMouseEnter={() => setHoveredBarKey(pt.key)}
                          onMouseLeave={() => setHoveredBarKey(null)}
                        >
                          <rect
                            x={pt.cx - hitWidth / 2}
                            y={padTop}
                            width={hitWidth}
                            height={plotH + 34}
                            fill="transparent"
                          />
                          <line
                            x1={pt.cx}
                            y1={baselineY}
                            x2={pt.cx}
                            y2={baselineY + 5}
                            stroke="rgba(130, 122, 114, 0.42)"
                            strokeWidth="1"
                          />
                          {isHovered && (
                            <circle
                              cx={pt.cx}
                              cy={pt.cy}
                              r="10"
                              fill={dotColor}
                              opacity="0.18"
                            />
                          )}
                          <circle
                            cx={pt.cx}
                            cy={pt.cy}
                            r={isHovered ? 6 : 4.4}
                            fill={dotColor}
                            stroke="#fffdf9"
                            strokeWidth="2.2"
                            className="adm-chart-dot"
                          />
                          {showLabel && (
                            <text
                              x={pt.cx}
                              y={baselineY + (pointCount > 9 ? 20 : 21)}
                              textAnchor={pointCount > 9 ? 'end' : 'middle'}
                              transform={
                                pointCount > 9
                                  ? `rotate(-24 ${pt.cx} ${baselineY + 20})`
                                  : undefined
                              }
                              className={`adm-chart-label-text${isHovered ? ' active' : ''}`}
                            >
                              {pt.label}
                            </text>
                          )}
                        </g>
                      );
                    })}

                    {/* Floating Interactive Executive Tooltip */}
                    {activeHoverBar && (() => {
                      const tipW = 166;
                      const tipH = 44;
                      const tipX = Math.max(
                        padLeft + 4,
                        Math.min(svgWidth - padRight - tipW, activeHoverBar.cx - tipW / 2)
                      );
                      const tipY =
                        activeHoverBar.cy - tipH - 14 >= 4
                          ? activeHoverBar.cy - tipH - 14
                          : activeHoverBar.cy + 14;
                      return (
                        <g className="adm-chart-tooltip" pointerEvents="none">
                          <rect
                            x={tipX}
                            y={tipY}
                            width={tipW}
                            height={tipH}
                            rx="10"
                            fill="#fffdf9"
                            stroke="rgba(196, 155, 82, 0.48)"
                            strokeWidth="1"
                          />
                          <text
                            x={tipX + 12}
                            y={tipY + 17}
                            className="adm-tooltip-title"
                          >
                            {activeHoverBar.fullName}
                          </text>
                          <text
                            x={tipX + 12}
                            y={tipY + 34}
                            className="adm-tooltip-sub"
                          >
                            {activeHoverBar.value} {activeHoverBar.value === 1 ? 'unit' : 'units'} ordered
                          </text>
                        </g>
                      );
                    })()}
                  </svg>
                </div>
              </div>

              {/* Trending Product Editorial Spotlight Card with Full-Card Blur Showcase */}
              <div className="adm-card adm-trending-card">
                {demandAnalytics.trending && (() => {
                  const t = demandAnalytics.trending;
                  const qvImg = trendingFallbackImg ? t.image : getQuickViewImageUrl(t.image);
                  return (
                    <>
                      <img
                        src={versionAssetUrl(qvImg)}
                        alt=""
                        aria-hidden="true"
                        className="adm-trending-card-bg"
                      />
                      <div className="adm-trending-card-veil" aria-hidden="true" />
                    </>
                  );
                })()}

                <div className="adm-card-head">
                  <h2>Trending Product</h2>
                </div>

                {demandAnalytics.trending ? (() => {
                  const t = demandAnalytics.trending;
                  const qvImg = trendingFallbackImg ? t.image : getQuickViewImageUrl(t.image);
                  const trendAccent =
                    t.accentColor ||
                    (t.category === 'her' ? '#c85a77' : t.category === 'him' ? '#2c5bb8' : '#b2873d');
                  return (
                  <div
                    className="adm-trending-body"
                    style={{ '--trend-accent': trendAccent }}
                  >
                    <div className="adm-trending-square-wrap">
                      <img
                        src={versionAssetUrl(qvImg)}
                        alt={t.name}
                        className="adm-trending-square-img"
                        onError={() => {
                          if (!trendingFallbackImg) setTrendingFallbackImg(true);
                        }}
                      />
                    </div>

                    <div className="adm-trending-info">
                      <h3>{t.name}</h3>
                      <p>{t.notesInline || t.notes}</p>

                      <div className="adm-trending-metrics">
                        <div>
                          <span>Total Ordered</span>
                          <strong>{t.unitsSold} units</strong>
                        </div>
                        <div>
                          <span>Revenue</span>
                          <strong>₹{Number(t.revenue || 0).toLocaleString()}</strong>
                        </div>
                      </div>
                    </div>
                  </div>
                  );
                })() : (
                  <p className="adm-empty-msg">No catalog products available yet.</p>
                )}
              </div>
            </div>

            {/* All Orders Ledger directly below Analytics inside Dashboard */}
            <div className="adm-card">
              <div className="adm-card-head adm-orders-head">
                <h2>All Orders</h2>
                <div className="adm-filter-pills">
                  {['all', 'pending', 'confirmed'].map((f) => (
                    <button
                      key={f}
                      type="button"
                      className={`adm-filter-btn${orderFilter === f ? ' active' : ''}`}
                      onClick={() => setOrderFilter(f)}
                    >
                      {f === 'all' ? 'All' : f === 'pending' ? 'Pending' : 'Confirmed'}
                    </button>
                  ))}
                </div>
              </div>

              {filteredOrders.length === 0 ? (
                <p className="adm-empty-msg">No orders match this filter.</p>
              ) : (
                <div className="adm-orders-stack adm-dashboard-orders">
                  {filteredOrders.map((order) => {
                    const status = (order.status || 'pending').toLowerCase();
                    const isPending = status === 'pending';
                    return (
                      <div key={order._id || order.orderCode} className="adm-order-box">
                        <div className="adm-order-top">
                          <div>
                            <strong>{order.customerName || 'Guest'}</strong>
                            <span>
                              {order.customerEmail || '—'} ·{' '}
                              {new Date(order.createdAt).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </span>
                          </div>
                          <span className={`vp-badge status-${status}`}>
                            {isPending ? 'Pending Confirmation' : status}
                          </span>
                        </div>

                        <div className="adm-order-items">
                          {(order.items || []).map((it, idx) => (
                            <div key={`${it.id}-${idx}`} className="adm-order-item-line">
                              <span>{it.name} × {it.qty}</span>
                              <strong>₹{(Number(it.price) * Number(it.qty)).toLocaleString()}</strong>
                            </div>
                          ))}
                        </div>

                        <div className="adm-order-foot">
                          <div>
                            <span className="adm-order-pay">
                              {order.shippingAddress || 'No address'} · {order.paymentSummary || order.paymentMethod}
                            </span>
                            <strong className="adm-order-total">
                              Total: ₹{Number(order.total || 0).toLocaleString()}
                            </strong>
                          </div>

                          {renderOrderActionControl(order)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* VIEW 2: CUSTOMERS */}
        {activeTab === 'customers' && (
          <div className={`adm-customers-layout${drawerOpen ? ' has-selection' : ''}`}>
            <div className="adm-card adm-directory-card">
              <div className="adm-card-head">
                <h2>Customer Directory</h2>
              </div>

              {dashboard.users.length === 0 ? (
                <p className="adm-empty-msg">No registered users yet.</p>
              ) : (
                <div className="adm-user-list">
                  {dashboard.users.map((cust) => {
                    const isSelected = selectedUserId === cust.id;
                    return (
                      <button
                        key={cust.id}
                        type="button"
                        aria-expanded={isSelected}
                        className={`adm-user-row${isSelected ? ' active' : ''}`}
                        onClick={() => handleToggleCustomer(cust.id)}
                      >
                        <div className="adm-user-avatar-wrap">
                          <UserAvatar
                            src={cust.avatar}
                            name={cust.name}
                            email={cust.email}
                          />
                        </div>
                        <div className="adm-user-meta">
                          <strong>{cust.name}</strong>
                          <span>{cust.email}</span>
                        </div>
                        <div className="adm-user-nums">
                          <strong>₹{Number(cust.totalSpent || 0).toLocaleString()}</strong>
                          <span>{cust.totalProductsBought} items · {cust.ordersCount} orders</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className={`adm-profile-drawer${drawerOpen ? ' open' : ''}`}>
              {drawerCustomer && (
                <div className="adm-card adm-profile-card-inner">
                  <div className="adm-profile-head">
                    <div className="adm-user-avatar-wrap adm-avatar-lg">
                      <UserAvatar
                        src={drawerCustomer.avatar}
                        name={drawerCustomer.name}
                        email={drawerCustomer.email}
                      />
                    </div>
                    <div className="adm-profile-identity">
                      <h2>{drawerCustomer.name}</h2>
                      <p>{drawerCustomer.email}</p>
                    </div>
                    <button
                      type="button"
                      className="adm-drawer-close"
                      onClick={() => setSelectedUserId(null)}
                      aria-label="Close customer profile"
                    >
                      ×
                    </button>
                  </div>

                  <div className="adm-profile-stats">
                    <div>
                      <span>Products Bought</span>
                      <strong>{drawerCustomer.totalProductsBought}</strong>
                    </div>
                    <div>
                      <span>Total Money Spent</span>
                      <strong>₹{Number(drawerCustomer.totalSpent || 0).toLocaleString()}</strong>
                    </div>
                    <div>
                      <span>Total Orders</span>
                      <strong>{drawerCustomer.ordersCount}</strong>
                    </div>
                  </div>

                  {drawerCustomer.address && (
                    <div className="adm-profile-addr">
                      <span>Saved Address:</span> {drawerCustomer.address}
                    </div>
                  )}

                  <div className="adm-card-head adm-subhead-gap">
                    <h3>Customer Orders</h3>
                  </div>

                  {drawerCustomer.orders.length === 0 ? (
                    <p className="adm-empty-msg">This customer has not placed any orders yet.</p>
                  ) : (
                    <div className="adm-orders-stack">
                      {drawerCustomer.orders.map((order) => {
                        const status = (order.status || 'pending').toLowerCase();
                        const isPending = status === 'pending';
                        return (
                          <div key={order._id || order.orderCode} className="adm-order-box">
                            <div className="adm-order-top">
                              <div>
                                <strong>{order.items?.[0]?.name || order.orderCode}</strong>
                                <span>
                                  {new Date(order.createdAt).toLocaleDateString('en-IN', {
                                    day: 'numeric',
                                    month: 'short',
                                    year: 'numeric',
                                  })}
                                </span>
                              </div>
                              <span className={`vp-badge status-${status}`}>
                                {isPending ? 'Pending Confirmation' : status}
                              </span>
                            </div>

                            <div className="adm-order-items">
                              {(order.items || []).map((it, idx) => (
                                <div key={`${it.id}-${idx}`} className="adm-order-item-line">
                                  <span>{it.name} × {it.qty}</span>
                                  <strong>₹{(Number(it.price) * Number(it.qty)).toLocaleString()}</strong>
                                </div>
                              ))}
                            </div>

                            <div className="adm-order-foot">
                              <div>
                                <span className="adm-order-pay">{order.paymentSummary || order.paymentMethod}</span>
                                <strong className="adm-order-total">
                                  Total: ₹{Number(order.total || 0).toLocaleString()}
                                </strong>
                              </div>

                              {renderOrderActionControl(order)}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* VIEW 3: MANAGE PRODUCTS (Add New Fragrance + Available Products grouped by category) */}
        {activeTab === 'products' && (
          <div className="adm-products-layout">
            <div className="adm-card adm-add-card">
              <div className="adm-card-head">
                <h2>Add New Fragrance</h2>
              </div>

              <form className="auth-form-stack" onSubmit={handleAddProduct}>
                <div className="auth-field-group">
                  <label htmlFor="adm-prod-name">Product Name</label>
                  <input
                    id="adm-prod-name"
                    type="text"
                    placeholder="e.g. Velor Saffron Mist"
                    value={newProdName}
                    onChange={(e) => setNewProdName(e.target.value)}
                    required
                  />
                </div>

                {/* Custom VELOR-themed Category Selector (no browser blue dropdown) */}
                <div className="auth-field-group" ref={catSelectRef}>
                  <label htmlFor="adm-prod-cat-btn">Category</label>
                  <div className="adm-custom-select-wrap">
                    <button
                      id="adm-prod-cat-btn"
                      type="button"
                      className={`adm-custom-select-btn${catMenuOpen ? ' open' : ''}`}
                      aria-haspopup="listbox"
                      aria-expanded={catMenuOpen}
                      onClick={() => setCatMenuOpen((prev) => !prev)}
                    >
                      <span>{selectedCategoryLabel}</span>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                        <polyline points="6 9 12 15 18 9" />
                      </svg>
                    </button>

                    {catMenuOpen && (
                      <div className="adm-custom-select-menu" role="listbox" aria-label="Choose category">
                        {CATEGORY_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            role="option"
                            aria-selected={newProdCategory === opt.value}
                            className={`adm-custom-option${newProdCategory === opt.value ? ' active' : ''}`}
                            onClick={() => {
                              setNewProdCategory(opt.value);
                              setCatMenuOpen(false);
                            }}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="adm-form-two">
                  <div className="auth-field-group">
                    <label htmlFor="adm-prod-price">Sale Price (₹)</label>
                    <input
                      id="adm-prod-price"
                      type="number"
                      min={1}
                      placeholder="e.g. 2499"
                      value={newProdPrice}
                      onChange={(e) => setNewProdPrice(e.target.value)}
                      required
                    />
                  </div>

                  <div className="auth-field-group">
                    <label htmlFor="adm-prod-mrp">Original M.R.P. (₹)</label>
                    <input
                      id="adm-prod-mrp"
                      type="number"
                      min={1}
                      placeholder="e.g. 3199"
                      value={newProdOriginalPrice}
                      onChange={(e) => setNewProdOriginalPrice(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="auth-field-group">
                  <label htmlFor="adm-prod-notes">Scent Notes</label>
                  <input
                    id="adm-prod-notes"
                    type="text"
                    placeholder="e.g. Bergamot · Velvet Rose · White Musk"
                    value={newProdNotes}
                    onChange={(e) => setNewProdNotes(e.target.value)}
                    required
                  />
                </div>

                <div className="auth-field-group">
                  <label htmlFor="adm-prod-file">Bottle Images Upload (Select 1 or more)</label>
                  <label htmlFor="adm-prod-file" className="adm-file-dropzone">
                    <input
                      key={fileInputKey}
                      id="adm-prod-file"
                      type="file"
                      multiple
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={handleImageFileChange}
                      className="adm-file-input"
                    />
                    {newProdImageDataUrls.length > 0 ? (
                      <div className="adm-multi-preview-wrap">
                        <div className="adm-multi-preview-grid">
                          {newProdImageDataUrls.map((url, idx) => (
                            <div key={idx} className="adm-multi-preview-item">
                              <img src={url} alt={`Preview ${idx + 1}`} className="adm-file-preview-img" />
                              <button
                                type="button"
                                className="adm-multi-remove-btn"
                                onClick={(ev) => {
                                  ev.preventDefault();
                                  ev.stopPropagation();
                                  handleRemoveNewProdImage(idx);
                                }}
                                aria-label={`Remove image ${idx + 1}`}
                              >
                                ×
                              </button>
                            </div>
                          ))}
                        </div>
                        <div className="adm-file-meta">
                          <strong>{newProdImageDataUrls.length} image(s) selected</strong>
                          <span>Click to add more bottle images</span>
                        </div>
                      </div>
                    ) : (
                      <div className="adm-file-placeholder">
                        <span>Choose one or more image files (PNG, JPG, WEBP)</span>
                      </div>
                    )}
                  </label>
                </div>

                <button type="submit" className="btn-gold-luxury auth-submit-btn" disabled={addingProduct}>
                  {addingProduct ? 'Adding Product...' : '+ Add Product to Store'}
                </button>
              </form>
            </div>

            <div className="adm-card adm-catalog-card">
              <div className="adm-card-head">
                <h2>Available Products</h2>
              </div>

              {activeCatalogProducts.length === 0 ? (
                <p className="adm-empty-msg">No available fragrances in catalog.</p>
              ) : (
                <div className="adm-catalog-groups">
                  {CATEGORY_GROUPS.map((grp) => {
                    const groupItems = activeCatalogProducts.filter((p) => p.category === grp.key);
                    if (groupItems.length === 0) return null;
                    return (
                      <div key={grp.key} className="adm-cat-section">
                        <div className="adm-cat-section-head">
                          <h3>{grp.catalogTitle}</h3>
                        </div>

                        <div className="adm-cat-grid">
                          {groupItems.map((prod) => (
                            <div
                              key={prod.id || prod._id}
                              className="adm-prod-item adm-prod-clickable"
                              role="button"
                              tabIndex={0}
                              onClick={() => setPopupProduct(prod)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  setPopupProduct(prod);
                                }
                              }}
                            >
                              <img src={versionAssetUrl(prod.image)} alt={prod.name} />
                              <div className="adm-prod-info">
                                <strong>{prod.name}</strong>
                                <span>₹{Number(prod.price).toLocaleString()}</span>
                              </div>
                              <button
                                type="button"
                                className="adm-remove-btn"
                                disabled={busyProductId === (prod.id || prod._id)}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteProduct(prod.id || prod._id, false);
                                }}
                              >
                                {busyProductId === (prod.id || prod._id) ? '...' : 'Remove'}
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* VIEW 4: REMOVED PRODUCTS */}
        {activeTab === 'removed' && (
          <div className="adm-card">
            <div className="adm-card-head">
              <h2>Removed Products</h2>
            </div>

            {removedProducts.length === 0 ? (
              <p className="adm-empty-msg">No removed products right now.</p>
            ) : (
              <div className="adm-removed-grid">
                {removedProducts.map((prod) => (
                  <div key={prod.id || prod._id} className="adm-prod-item">
                    <img src={versionAssetUrl(prod.image)} alt={prod.name} />
                    <div className="adm-prod-info">
                      <strong>{prod.name}</strong>
                      <span>
                        {String(prod.category || '').toUpperCase()} · ₹{Number(prod.price).toLocaleString()}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn-gold-luxury adm-restore-btn"
                      disabled={busyProductId === (prod.id || prod._id)}
                      onClick={() => handleRestoreProduct(prod.id || prod._id)}
                    >
                      {busyProductId === (prod.id || prod._id) ? '...' : '+ Add Again'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Product Information Modal Popup (locks background scroll while open) */}
      {popupProduct &&
        createPortal(
          <div
            className="adm-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label={popupProduct.name}
            onClick={(e) => {
              if (e.target === e.currentTarget) setPopupProduct(null);
            }}
          >
            <div className="adm-prod-modal-card">
              <button
                type="button"
                className="adm-drawer-close adm-modal-close-corner"
                onClick={() => setPopupProduct(null)}
                aria-label="Close product details"
              >
                ×
              </button>

              <div className="adm-prod-modal-grid">
                <div className="adm-prod-modal-img-wrap">
                  <img
                    src={versionAssetUrl(popupProduct.image)}
                    alt={popupProduct.name}
                  />
                </div>

                <div className="adm-prod-modal-body">
                  <span className="adm-trending-cat">
                    {popupProduct.category === 'her'
                      ? 'FEMALE · FOR HER'
                      : popupProduct.category === 'him'
                        ? 'MALE · FOR HIM'
                        : 'UNISEX'}
                  </span>
                  <h2>{popupProduct.name}</h2>

                  <div className="adm-modal-price-row">
                    <strong>₹{Number(popupProduct.price).toLocaleString()}</strong>
                    {popupProduct.originalPrice > popupProduct.price && (
                      <span>M.R.P.: ₹{Number(popupProduct.originalPrice).toLocaleString()}</span>
                    )}
                  </div>

                  <div className="adm-modal-specs">
                    <div>
                      <span>Notes</span>
                      <p>{popupProduct.notesInline || popupProduct.notes}</p>
                    </div>
                    {popupProduct.topNotes && (
                      <div>
                        <span>Opening · Heart · Base</span>
                        <p>
                          {popupProduct.topNotes} · {popupProduct.heartNotes} · {popupProduct.baseNotes}
                        </p>
                      </div>
                    )}
                    {popupProduct.longevity && (
                      <div>
                        <span>Longevity &amp; Sillage</span>
                        <p>{popupProduct.longevity} · {popupProduct.sillage}</p>
                      </div>
                    )}
                  </div>

                  <div className="adm-modal-actions">
                    <button
                      type="button"
                      className="adm-modal-remove-btn"
                      disabled={busyProductId === (popupProduct.id || popupProduct._id)}
                      onClick={() => handleDeleteProduct(popupProduct.id || popupProduct._id, false)}
                    >
                      {busyProductId === (popupProduct.id || popupProduct._id)
                        ? 'Removing...'
                        : 'Remove Product'}
                    </button>
                    <button
                      type="button"
                      className="auth-back-btn"
                      onClick={() => setPopupProduct(null)}
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
