import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import Product from '../models/Product.js';
import { SEED_PRODUCTS } from './seedProducts.js';

dotenv.config();

async function runSeed() {
  const connected = await connectDB();
  if (!connected) {
    console.error('[Seed] Cannot connect to MongoDB. Start mongod first.');
    process.exit(1);
  }

  for (const item of SEED_PRODUCTS) {
    await Product.findOneAndUpdate({ id: item.id }, item, {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    });
  }

  console.log(`[Seed] Synced ${SEED_PRODUCTS.length} VELOR products in MongoDB.`);
  await mongoose.disconnect();
  process.exit(0);
}

runSeed();
