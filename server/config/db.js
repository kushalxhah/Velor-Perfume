import mongoose from 'mongoose';

let connectPromise = null;

/**
 * Connect to MongoDB using Mongoose with graceful error handling.
 * Reuses an in-flight/established connection for serverless environments.
 */
export async function connectDB() {
  if (mongoose.connection.readyState === 1) return true;
  if (connectPromise) return connectPromise;

  const mongoUri =
    process.env.MONGO_URI ||
    process.env.MONGODB_URI ||
    'mongodb://127.0.0.1:27017/velor_mern';

  connectPromise = mongoose
    .connect(mongoUri, {
      serverSelectionTimeoutMS: 5000,
    })
    .then((conn) => {
      console.log(`[MongoDB] Connected: ${conn.connection.host}/${conn.connection.name}`);
      return true;
    })
    .catch((err) => {
      connectPromise = null;
      console.warn(`[MongoDB] Connection unavailable (${err.message}).`);
      console.warn('[MongoDB] Ensure mongod is running or MONGO_URI/MONGODB_URI is configured.');
      return false;
    });

  return connectPromise;
}

export function isDBConnected() {
  return mongoose.connection.readyState === 1;
}
