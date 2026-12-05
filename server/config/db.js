import mongoose from 'mongoose';

/**
 * Connect to MongoDB using Mongoose with graceful error handling.
 */
export async function connectDB() {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/velor_mern';

  try {
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 4000,
    });
    console.log(`[MongoDB] Connected: ${conn.connection.host}/${conn.connection.name}`);
    return true;
  } catch (err) {
    console.warn(`[MongoDB] Connection unavailable (${err.message}).`);
    console.warn('[MongoDB] Ensure mongod is running on 127.0.0.1:27017 for full database persistence.');
    return false;
  }
}

export function isDBConnected() {
  return mongoose.connection.readyState === 1;
}
