import express from 'express';
import Product from '../models/Product.js';
import { isDBConnected } from '../config/db.js';
import { SEED_PRODUCTS } from '../data/seedProducts.js';

const router = express.Router();

// GET /api/products?category=all|him|her|unisex&includeBundle=true
router.get('/', async (req, res) => {
  try {
    const { category, includeBundle } = req.query;

    if (!isDBConnected()) {
      let items = SEED_PRODUCTS.filter((p) => (includeBundle === 'true' ? true : p.inCatalog));
      if (category && category !== 'all') {
        items = items.filter((p) => p.category === category);
      }
      return res.json({ source: 'fallback', products: items });
    }

    const query = {};
    if (includeBundle !== 'true') {
      query.inCatalog = true;
    }
    if (category && category !== 'all') {
      query.category = category;
    }

    const products = await Product.find(query).sort({ sortOrder: 1 }).lean();
    res.json({ source: 'mongodb', products });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load VELOR fragrances.', error: err.message });
  }
});

// GET /api/products/:id
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!isDBConnected()) {
      const product = SEED_PRODUCTS.find((p) => p.id === id);
      if (!product) return res.status(404).json({ message: 'Fragrance not found.' });
      return res.json({ source: 'fallback', product });
    }

    const product = await Product.findOne({ id }).lean();
    if (!product) return res.status(404).json({ message: 'Fragrance not found.' });
    res.json({ source: 'mongodb', product });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load fragrance.', error: err.message });
  }
});

export default router;
