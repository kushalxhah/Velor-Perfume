import { FALLBACK_PRODUCTS, versionAssetUrl } from '../data/products.js';

const API_BASE = '/api';

async function parseJsonSafe(res) {
  try {
    return await res.json();
  } catch {
    return {};
  }
}

export async function fetchAuthConfigApi() {
  try {
    const res = await fetch(`${API_BASE}/auth/config`, { credentials: 'include' });
    if (!res.ok) throw new Error('Config unavailable');
    return await res.json();
  } catch {
    return {
      googleEnabled: false,
      googleClientId: '',
      devGoogleFallback: true,
      dbConnected: false,
    };
  }
}

export async function fetchCurrentUserApi() {
  try {
    const res = await fetch(`${API_BASE}/auth/me`, { credentials: 'include' });
    if (!res.ok) return { authenticated: false, user: null, dbConnected: false };
    return await res.json();
  } catch {
    return { authenticated: false, user: null, dbConnected: false };
  }
}

export async function sendSignupOtpApi({ name, email }) {
  const res = await fetch(`${API_BASE}/auth/register/send-otp`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email }),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) throw new Error(data.message || 'Unable to send verification OTP.');
  return data;
}

export async function verifySignupOtpApi({ email, otp }) {
  const res = await fetch(`${API_BASE}/auth/register/verify-otp`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, otp }),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) throw new Error(data.message || 'Invalid or expired OTP.');
  return data;
}

export async function registerApi({ name, email, otp, password, address }) {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, otp, password, address }),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    throw new Error(data.message || 'Registration failed.');
  }
  return data;
}

export async function loginApi({ email, password, address }) {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, address }),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    throw new Error(data.message || 'Sign in failed.');
  }
  return data;
}

export async function updateAddressApi({ address }) {
  const res = await fetch(`${API_BASE}/auth/address`, {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ address }),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    throw new Error(data.message || 'Unable to save address.');
  }
  return data;
}

export async function addAddressApi({ address }) {
  const res = await fetch(`${API_BASE}/auth/addresses`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ address }),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    throw new Error(data.message || 'Unable to add address.');
  }
  return data;
}

export async function editAddressAtApi({ index, address }) {
  const res = await fetch(`${API_BASE}/auth/addresses/${index}`, {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ address }),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    throw new Error(data.message || 'Unable to update address.');
  }
  return data;
}

export async function googleLoginApi(payload) {
  const res = await fetch(`${API_BASE}/auth/google`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) {
    throw new Error(data.message || 'Google Sign-In failed.');
  }
  return data;
}

export async function logoutApi() {
  try {
    const res = await fetch(`${API_BASE}/auth/logout`, {
      method: 'POST',
      credentials: 'include',
    });
    return await parseJsonSafe(res);
  } catch {
    return { ok: true };
  }
}

export async function fetchMyOrdersApi() {
  try {
    const res = await fetch(`${API_BASE}/orders/mine`, { credentials: 'include' });
    if (!res.ok) return { orders: [] };
    return await res.json();
  } catch {
    return { orders: [] };
  }
}

export async function fetchAuthSessionsApi() {
  try {
    const res = await fetch(`${API_BASE}/auth/sessions`, { credentials: 'include' });
    if (!res.ok) return { sessions: [] };
    return await res.json();
  } catch {
    return { sessions: [] };
  }
}

export async function fetchProducts() {
  try {
    const res = await fetch(`${API_BASE}/products`);
    if (!res.ok) throw new Error('API unavailable');
    const data = await res.json();
    if (Array.isArray(data.products) && data.products.length > 0) {
      return {
        products: data.products.map((p) => ({
          ...p,
          image: versionAssetUrl(p.image),
        })),
        source: data.source || 'mongodb',
      };
    }
    throw new Error('Empty catalog');
  } catch {
    return { products: FALLBACK_PRODUCTS, source: 'fallback' };
  }
}

export async function validateCouponApi(code) {
  const normalized = String(code || '').trim().toUpperCase();
  try {
    const res = await fetch(`${API_BASE}/orders/validate-coupon`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: normalized }),
    });
    const data = await res.json();
    if (!res.ok) {
      return { valid: false, message: data.message || 'Invalid code. Try "VELORVIP"' };
    }
    return data;
  } catch {
    if (normalized === 'VELORVIP' || normalized === 'VELOR15') {
      return {
        valid: true,
        code: normalized,
        discount: 600,
        message: '✨ VIP Coupon Applied! Saved ₹600.',
      };
    }
    return { valid: false, message: 'Invalid code. Try "VELORVIP"' };
  }
}

export async function createOrderApi({
  items,
  couponCode,
  shippingAddress = '',
  paymentMethod = 'cod',
  paymentSummary = '',
}) {
  try {
    const res = await fetch(`${API_BASE}/orders`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items,
        couponCode,
        shippingAddress,
        paymentMethod,
        paymentSummary,
      }),
    });
    if (!res.ok) throw new Error('Order endpoint error');
    return await res.json();
  } catch {
    const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
    const deliveryFee = subtotal > 3000 ? 0 : 199;
    return {
      source: 'fallback',
      order: {
        orderCode: `VEL-${Date.now().toString().slice(-6)}`,
        items,
        subtotal,
        total: subtotal + deliveryFee,
        shippingAddress,
        paymentMethod,
        paymentSummary,
        status: 'pending',
      },
    };
  }
}

export async function forgotPasswordApi({ email, portal = 'user' }) {
  const res = await fetch(`${API_BASE}/auth/forgot-password`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, portal }),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) throw new Error(data.message || 'Unable to send OTP.');
  return data;
}

export async function verifyOtpApi({ email, otp, portal = 'user' }) {
  const res = await fetch(`${API_BASE}/auth/verify-otp`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, otp, portal }),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) throw new Error(data.message || 'Invalid or expired OTP.');
  return data;
}

export async function resetPasswordApi({ email, otp, newPassword, portal = 'user' }) {
  const res = await fetch(`${API_BASE}/auth/reset-password`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, otp, newPassword, portal }),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) throw new Error(data.message || 'Unable to reset password.');
  return data;
}

export async function fetchAdminMeApi() {
  try {
    const res = await fetch(`${API_BASE}/auth/admin/me`, {
      credentials: 'include',
    });
    if (!res.ok) return { authenticated: false, user: null };
    return await res.json();
  } catch {
    return { authenticated: false, user: null };
  }
}

export async function adminLoginApi({ email, password }) {
  const res = await fetch(`${API_BASE}/auth/admin/login`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) throw new Error(data.message || 'Admin sign in failed.');
  return data;
}

export async function adminLogoutApi() {
  try {
    const res = await fetch(`${API_BASE}/auth/admin/logout`, {
      method: 'POST',
      credentials: 'include',
    });
    return await res.json();
  } catch {
    return { ok: true };
  }
}

export async function fetchAdminDashboardApi() {
  const res = await fetch(`${API_BASE}/admin/dashboard`, {
    credentials: 'include',
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) throw new Error(data.message || 'Unable to load admin dashboard.');
  return data;
}

export async function confirmAdminOrderApi(orderId, status = 'confirmed') {
  const res = await fetch(`${API_BASE}/admin/orders/${encodeURIComponent(orderId)}/confirm`, {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) throw new Error(data.message || 'Unable to update order.');
  return data;
}

export async function addAdminProductApi(payload) {
  const res = await fetch(`${API_BASE}/admin/products`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) throw new Error(data.message || 'Unable to add product.');
  return data;
}

export async function deleteAdminProductApi(productId, permanent = false) {
  const qs = permanent ? '?permanent=true' : '';
  const res = await fetch(`${API_BASE}/admin/products/${encodeURIComponent(productId)}${qs}`, {
    method: 'DELETE',
    credentials: 'include',
  });
  const data = await parseJsonSafe(res);
  if (!res.ok) throw new Error(data.message || 'Unable to remove product.');
  return data;
}

export async function restoreAdminProductApi(productId) {
  const res = await fetch(
    `${API_BASE}/admin/products/${encodeURIComponent(productId)}/restore`,
    {
      method: 'PATCH',
      credentials: 'include',
    }
  );
  const data = await parseJsonSafe(res);
  if (!res.ok) throw new Error(data.message || 'Unable to restore product.');
  return data;
}

export async function subscribeNewsletterApi(email) {
  try {
    const res = await fetch(`${API_BASE}/newsletter`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    if (!res.ok) {
      return { ok: false, message: data.message || 'Please enter a valid email address.' };
    }
    return { ok: true, message: data.message || '✨ Welcome to the VIP Circle! 15% code: VELORVIP' };
  } catch {
    return {
      ok: true,
      message: '✨ Welcome to the VIP Circle! 15% code: VELORVIP',
    };
  }
}
