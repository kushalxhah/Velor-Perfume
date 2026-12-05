import express from 'express';
import Order from '../models/Order.js';
import { isDBConnected } from '../config/db.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

const COUPONS = {
  VELORVIP: 600,
  VELOR15: 600,
};

// POST /api/orders/validate-coupon
router.post('/validate-coupon', (req, res) => {
  const code = String(req.body?.code || '').trim().toUpperCase();
  const discount = COUPONS[code];

  if (!discount) {
    return res.status(400).json({
      valid: false,
      message: 'Invalid code. Try "VELORVIP"',
    });
  }

  return res.json({
    valid: true,
    code,
    discount,
    message: `✨ VIP Coupon Applied! Saved ₹${discount}.`,
  });
});

// POST /api/orders
router.post('/', async (req, res) => {
  try {
    const {
      items = [],
      couponCode = '',
      shippingAddress = '',
      paymentMethod = 'cod',
      paymentSummary = '',
    } = req.body || {};

    const cleanAddress = String(shippingAddress || '').trim().slice(0, 300);
    const cleanMethod = ['card', 'upi', 'cod'].includes(paymentMethod) ? paymentMethod : 'cod';
    const cleanSummary = String(paymentSummary || '').trim().slice(0, 120);

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Your Luxury Bag is empty.' });
    }

    const normalizedCode = String(couponCode).trim().toUpperCase();
    const discount = COUPONS[normalizedCode] || 0;
    const subtotal = items.reduce(
      (sum, item) => sum + Number(item.price || 0) * Number(item.qty || 1),
      0
    );
    const deliveryFee = subtotal > 3000 ? 0 : 199;
    const total = Math.max(0, subtotal - discount + deliveryFee);
    const orderCode = `VEL-${Date.now().toString().slice(-6)}`;

    if (!isDBConnected()) {
      return res.status(201).json({
        source: 'fallback',
        order: {
          orderCode,
          userId: req.user?.id || null,
          customerName: req.user?.name || '',
          customerEmail: req.user?.email || '',
          items,
          subtotal,
          discount,
          total,
          couponCode: discount > 0 ? normalizedCode : '',
          shippingAddress: cleanAddress,
          paymentMethod: cleanMethod,
          paymentSummary: cleanSummary,
          status: 'pending',
        },
      });
    }

    const order = await Order.create({
      orderCode,
      userId: req.user?.id || null,
      customerName: req.user?.name || '',
      customerEmail: req.user?.email || '',
      items,
      subtotal,
      discount,
      total,
      couponCode: discount > 0 ? normalizedCode : '',
      shippingAddress: cleanAddress,
      paymentMethod: cleanMethod,
      paymentSummary: cleanSummary,
      status: 'pending',
    });

    return res.status(201).json({ source: 'mongodb', order });
  } catch (err) {
    return res.status(500).json({ message: 'Unable to complete checkout.', error: err.message });
  }
});

// GET /api/orders/mine
router.get('/mine', requireAuth, async (req, res) => {
  try {
    if (!isDBConnected()) {
      return res.json({ source: 'fallback', orders: [] });
    }
    const orders = await Order.find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();
    res.json({ source: 'mongodb', orders });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch your orders.', error: err.message });
  }
});

// GET /api/orders
router.get('/', async (_req, res) => {
  try {
    if (!isDBConnected()) {
      return res.json({ source: 'fallback', orders: [] });
    }
    const orders = await Order.find().sort({ createdAt: -1 }).limit(20).lean();
    res.json({ source: 'mongodb', orders });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch orders.', error: err.message });
  }
});

export default router;
