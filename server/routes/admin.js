import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import User from '../models/User.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import RemovedProduct from '../models/RemovedProduct.js';
import { isDBConnected } from '../config/db.js';
import { SEED_PRODUCTS } from '../data/seedProducts.js';
import { requireAdminAuth } from '../middleware/authMiddleware.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_BOTTLES_DIR = path.resolve(__dirname, '../../client/public/assets/images/bottles');
const DIST_BOTTLES_DIR = path.resolve(__dirname, '../../client/dist/assets/images/bottles');

const router = express.Router();

router.use(requireAdminAuth);

function saveUploadedProductImage(imageDataUrl) {
  const trimmed = String(imageDataUrl || '').trim();
  const match = /^data:image\/(png|jpe?g|webp|gif);base64,([A-Za-z0-9+/=]+)$/i.exec(trimmed);
  if (!match) {
    throw new Error('Please upload a valid PNG, JPG, WEBP, or GIF image file.');
  }
  const buffer = Buffer.from(match[2], 'base64');
  if (!buffer.length || buffer.length > 8 * 1024 * 1024) {
    throw new Error('Image size must be under 8 MB.');
  }
  return trimmed;
}

// GET /api/admin/dashboard
router.get('/dashboard', async (_req, res) => {
  try {
    if (!isDBConnected()) {
      return res.json({
        source: 'fallback',
        stats: { totalUsers: 0, totalOrders: 0, totalRevenue: 0, pendingOrders: 0 },
        users: [],
        orders: [],
        products: SEED_PRODUCTS.filter((p) => p.inCatalog),
      });
    }

    const [usersDocs, orderDocs, productDocs, removedDocs] = await Promise.all([
      User.find({}).sort({ createdAt: -1 }).lean(),
      Order.find({}).sort({ createdAt: -1 }).lean(),
      Product.find({ isBundle: { $ne: true } }).sort({ sortOrder: 1, createdAt: -1 }).lean(),
      RemovedProduct.find({ isBundle: { $ne: true } }).sort({ removedAt: -1, createdAt: -1 }).lean(),
    ]);

    const ordersByUserKey = new Map();
    let totalRevenue = 0;
    let pendingOrders = 0;

    for (const order of orderDocs) {
      totalRevenue += Number(order.total || 0);
      if ((order.status || 'pending') === 'pending') pendingOrders += 1;

      const uid = order.userId ? String(order.userId) : '';
      const emailKey = String(order.customerEmail || '').trim().toLowerCase();
      const key = uid || emailKey;
      if (key) {
        if (!ordersByUserKey.has(key)) ordersByUserKey.set(key, []);
        ordersByUserKey.get(key).push(order);
      }
      if (uid && emailKey && uid !== emailKey) {
        if (!ordersByUserKey.has(emailKey)) ordersByUserKey.set(emailKey, []);
        if (!ordersByUserKey.get(emailKey).some((o) => String(o._id) === String(order._id))) {
          ordersByUserKey.get(emailKey).push(order);
        }
      }
    }

    const users = usersDocs.map((u) => {
      const uid = String(u._id);
      const emailKey = String(u.email || '').trim().toLowerCase();
      const byId = ordersByUserKey.get(uid) || [];
      const byEmail = ordersByUserKey.get(emailKey) || [];
      const seen = new Set();
      const userOrders = [];
      for (const o of [...byId, ...byEmail]) {
        const oid = String(o._id);
        if (!seen.has(oid)) {
          seen.add(oid);
          userOrders.push(o);
        }
      }

      const totalProductsBought = userOrders.reduce(
        (sum, ord) =>
          sum + (Array.isArray(ord.items) ? ord.items.reduce((s, it) => s + Number(it.qty || 1), 0) : 0),
        0
      );
      const totalSpent = userOrders.reduce((sum, ord) => sum + Number(ord.total || 0), 0);

      return {
        id: uid,
        name: u.name,
        email: u.email,
        role: u.role || 'user',
        authProvider: u.authProvider,
        avatar: u.avatar || '',
        address: u.address || (Array.isArray(u.addresses) && u.addresses[0]) || '',
        addresses: Array.isArray(u.addresses) ? u.addresses : [],
        createdAt: u.createdAt,
        lastLoginAt: u.lastLoginAt,
        ordersCount: userOrders.length,
        totalProductsBought,
        totalSpent,
        orders: userOrders,
      };
    });

    return res.json({
      source: 'mongodb',
      stats: {
        totalUsers: users.length,
        totalOrders: orderDocs.length,
        totalRevenue,
        pendingOrders,
      },
      users,
      orders: orderDocs,
      products: [
        ...productDocs,
        ...removedDocs.map((r) => ({ ...r, inCatalog: false })),
      ],
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load admin dashboard.', error: err.message });
  }
});

// PATCH /api/admin/orders/:id/confirm
router.patch('/orders/:id/confirm', async (req, res) => {
  try {
    const { id } = req.params;
    const nextStatus = ['confirmed', 'delivered'].includes(req.body?.status)
      ? req.body.status
      : 'confirmed';

    if (!isDBConnected()) {
      return res.status(503).json({ message: 'Database unavailable.' });
    }

    const order = await Order.findByIdAndUpdate(
      id,
      { $set: { status: nextStatus } },
      { new: true }
    ).lean();

    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    return res.json({ order });
  } catch (err) {
    return res.status(500).json({ message: 'Unable to update order status.', error: err.message });
  }
});

// POST /api/admin/products
router.post('/products', async (req, res) => {
  try {
    if (!isDBConnected()) {
      return res.status(503).json({ message: 'Database unavailable.' });
    }

    const name = String(req.body?.name || '').trim();
    const category = ['her', 'him', 'unisex'].includes(req.body?.category)
      ? req.body.category
      : 'unisex';
    const price = Number(req.body?.price || 0);
    const originalPrice = Number(req.body?.originalPrice || Math.round(price * 1.25));
    const notes = String(req.body?.notes || 'Amber · Bergamot · White Musk').trim();
    const imageDataUrl = req.body?.imageDataUrl;
    const imageDataUrls = Array.isArray(req.body?.imageDataUrls)
      ? req.body.imageDataUrls.filter(Boolean)
      : [];
    const rawImage = String(req.body?.image || '').trim();
    const accentColor = String(req.body?.accentColor || '#c49b52').trim();

    if (!name || price <= 0) {
      return res.status(400).json({ message: 'Please provide a valid product name and price.' });
    }

    const baseSlug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const uniqueId = `${baseSlug || 'velor-scent'}-${Date.now().toString().slice(-4)}`;

    const savedImages = [];
    if (imageDataUrls.length > 0) {
      imageDataUrls.forEach((dataUrl, idx) => {
        const saved = saveUploadedProductImage(dataUrl, `${baseSlug || 'velor-scent'}-${idx + 1}`);
        if (saved) savedImages.push(saved);
      });
    } else if (imageDataUrl) {
      const saved = saveUploadedProductImage(imageDataUrl, baseSlug || 'velor-scent');
      if (saved) savedImages.push(saved);
    }

    const image = savedImages[0] || rawImage;
    if (!image) {
      return res.status(400).json({ message: 'Please upload at least one bottle image from your computer.' });
    }

    const catTagMap = {
      her: 'FOR HER • SIGNATURE BLEND',
      him: 'FOR HIM • NOIR EDITION',
      unisex: 'UNISEX • ATELIER COLLECTION',
    };

    const noteParts = notes.split(/[·•,]+/).map((s) => s.trim()).filter(Boolean);

    const created = await Product.create({
      id: uniqueId,
      name,
      category,
      categoryTag: catTagMap[category],
      badge: '',
      bottleEdition: 'Faceted Triangular Glass • Matte Black Cap',
      accentColor,
      softColor: '#f5efe6',
      deepColor: '#38322e',
      flavorTone: String(req.body?.flavorTone || 'Signature Extrait').trim(),
      notes,
      notesInline: notes,
      topNotes: String(req.body?.topNotes || noteParts[0] || 'Bergamot, Pink Pepper').trim(),
      heartNotes: String(req.body?.heartNotes || noteParts[1] || 'Velvet Rose, Iris').trim(),
      baseNotes: String(req.body?.baseNotes || noteParts[2] || 'Amber, White Musk').trim(),
      longevity: '14+ Hours Longevity',
      longevityShort: '14+ Hours',
      sillage: 'Signature Trail',
      sillageShort: 'Refined Aura',
      price,
      originalPrice: Math.max(price, originalPrice),
      image,
      images: savedImages.length > 0 ? savedImages : [image],
      isBundle: false,
      inCatalog: true,
      sortOrder: 99,
    });

    return res.status(201).json({ product: created });
  } catch (err) {
    return res.status(400).json({ message: err.message || 'Unable to add product.' });
  }
});

// DELETE /api/admin/products/:id (soft-remove into Removed Products, or permanent delete if ?permanent=true)
router.delete('/products/:id', async (req, res) => {
  try {
    if (!isDBConnected()) {
      return res.status(503).json({ message: 'Database unavailable.' });
    }

    const { id } = req.params;
    const filter = {
      $or: [{ id }, ...(id.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: id }] : [])],
    };

    if (req.query.permanent === 'true') {
      const deleted =
        (await RemovedProduct.findOneAndDelete(filter)) ||
        (await Product.findOneAndDelete(filter));
      if (!deleted) {
        return res.status(404).json({ message: 'Product not found.' });
      }
      return res.json({ product: deleted, message: `Permanently deleted '${deleted.name}'.` });
    }

    const product = await Product.findOneAndDelete(filter).lean();
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    const { _id, __v, inCatalog, createdAt, updatedAt, ...rest } = product;
    const removedDoc = await RemovedProduct.findOneAndUpdate(
      { id: product.id },
      { $set: { ...rest, removedAt: new Date() } },
      { upsert: true, new: true }
    );

    return res.json({
      product: { ...removedDoc.toObject(), inCatalog: false },
      message: `Removed '${product.name}' from store.`,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Unable to remove product.', error: err.message });
  }
});

// PATCH /api/admin/products/:id/restore
router.patch('/products/:id/restore', async (req, res) => {
  try {
    if (!isDBConnected()) {
      return res.status(503).json({ message: 'Database unavailable.' });
    }

    const { id } = req.params;
    const filter = {
      $or: [{ id }, ...(id.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: id }] : [])],
    };

    const removed = await RemovedProduct.findOneAndDelete(filter).lean();
    if (removed) {
      const { _id, __v, removedAt, createdAt, updatedAt, ...rest } = removed;
      const restored = await Product.findOneAndUpdate(
        { id: removed.id },
        { $set: { ...rest, inCatalog: true } },
        { upsert: true, new: true }
      );
      return res.json({ product: restored, message: `Restored '${restored.name}' to store.` });
    }

    const restored = await Product.findOneAndUpdate(
      filter,
      { $set: { inCatalog: true } },
      { new: true }
    );

    if (!restored) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    return res.json({ product: restored, message: `Restored '${restored.name}' to store.` });
  } catch (err) {
    return res.status(500).json({ message: 'Unable to restore product.', error: err.message });
  }
});

export default router;
