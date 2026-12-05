import express from 'express';
import Product from '../models/Product.js';
import QuizSubmission from '../models/QuizSubmission.js';
import { isDBConnected } from '../config/db.js';
import { SEED_PRODUCTS } from '../data/seedProducts.js';

const router = express.Router();

function resolveMatchId({ vibe, note }) {
  if (note === 'lavender' || vibe === 'sensual_floral') return 'velor-lavender';
  if (note === 'platinum' || vibe === 'platinum_fresh') return 'velor-ice';
  if (note === 'oud' || vibe === 'masculine_bold') return 'velor-noir';
  return 'velor-amber';
}

// POST /api/quiz/match
router.post('/match', async (req, res) => {
  try {
    const { vibe = 'warm_gourmand', note = 'mocha', sillage = 'intense' } = req.body || {};
    const matchedId = resolveMatchId({ vibe, note });

    let matchedProduct = null;
    if (isDBConnected()) {
      matchedProduct = await Product.findOne({ id: matchedId }).lean();
      if (matchedProduct) {
        await QuizSubmission.create({
          vibe,
          note,
          sillage,
          matchedProductId: matchedProduct.id,
          matchedProductName: matchedProduct.name,
        });
      }
    }

    if (!matchedProduct) {
      matchedProduct = SEED_PRODUCTS.find((p) => p.id === matchedId) || SEED_PRODUCTS[0];
    }

    return res.json({
      source: isDBConnected() ? 'mongodb' : 'fallback',
      product: matchedProduct,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to match fragrance.', error: err.message });
  }
});

export default router;
