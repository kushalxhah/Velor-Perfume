import express from 'express';
import Subscriber from '../models/Subscriber.js';
import { isDBConnected } from '../config/db.js';

const router = express.Router();

// POST /api/newsletter
router.post('/', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!email || !email.includes('@')) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }

    if (!isDBConnected()) {
      return res.status(201).json({
        source: 'fallback',
        email,
        vipCode: 'VELORVIP',
        message: '✨ Welcome to the VIP Circle! 15% code: VELORVIP',
      });
    }

    const existing = await Subscriber.findOne({ email });
    if (existing) {
      return res.status(200).json({
        source: 'mongodb',
        email: existing.email,
        vipCode: existing.vipCode,
        message: '✨ Welcome back to the VIP Circle! 15% code: VELORVIP',
      });
    }

    const created = await Subscriber.create({ email, vipCode: 'VELORVIP' });
    return res.status(201).json({
      source: 'mongodb',
      email: created.email,
      vipCode: created.vipCode,
      message: '✨ Welcome to the VIP Circle! 15% code: VELORVIP',
    });
  } catch (err) {
    return res.status(500).json({ message: 'Subscription failed.', error: err.message });
  }
});

export default router;
