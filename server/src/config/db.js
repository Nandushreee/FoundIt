import mongoose from 'mongoose';
import { env } from './env.js';

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

/**
 * Returns the current Mongoose connection status label without exposing credentials.
 */
export function getDatabaseStatus() {
  return READY_STATE_LABELS[mongoose.connection.readyState] || 'unknown';
}

/**
 * Connects to MongoDB using Mongoose with bounded server selection timeout.
 * Returns true when connected, false if connection fails so callers can degrade gracefully.
 */
export async function connectDatabase(uri = env.mongoUri) {
  if (mongoose.connection.readyState === 1) {
    return true;
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    return true;
  } catch (error) {
    if (env.nodeEnv !== 'test') {
      console.warn(
        `[DB] MongoDB connection unavailable (${error.message}). Check MONGODB_URI or start local MongoDB.`
      );
    }
    return false;
  }
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
