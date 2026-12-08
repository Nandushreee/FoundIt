import mongoose from 'mongoose';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';

export async function connectTestDb(suiteName) {
  const baseUri = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/found_id_test';
  const parsed = new URL(baseUri);
  parsed.pathname = `/found_id_test_${suiteName}`;
  return connectDatabase(parsed.toString());
}

export async function cleanupAndDisconnectTestDb() {
  if (mongoose.connection.readyState === 1 && mongoose.connection.db) {
    await mongoose.connection.db.dropDatabase();
  }
  await disconnectDatabase();
}
