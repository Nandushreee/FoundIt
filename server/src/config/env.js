import crypto from 'node:crypto';
import dotenv from 'dotenv';

dotenv.config();

const parseOrigins = (rawUrl) => {
  if (!rawUrl) {
    return ['http://localhost:5173'];
  }
  return rawUrl
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
};

const nodeEnv = process.env.NODE_ENV || 'development';
let resolvedJwtSecret = process.env.JWT_SECRET?.trim() || '';

if (!resolvedJwtSecret) {
  if (nodeEnv === 'production') {
    throw new Error('JWT_SECRET must be defined in production environment.');
  }
  // Generate an ephemeral secret per process in dev/test when JWT_SECRET is omitted
  resolvedJwtSecret = crypto.randomBytes(32).toString('hex');
  if (nodeEnv !== 'test') {
    console.warn('[Auth] JWT_SECRET not set; using ephemeral development secret.');
  }
}

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/found_id',
  clientOrigins: parseOrigins(process.env.CLIENT_URL),
  jwtSecret: resolvedJwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  googleClientId: process.env.GOOGLE_CLIENT_ID?.trim() || '',
  services: {
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    googleOAuthConfigured: Boolean(process.env.GOOGLE_CLIENT_ID?.trim()),
    firebaseConfigured: Boolean(
      process.env.FIREBASE_PROJECT_ID?.trim() &&
        process.env.FIREBASE_CLIENT_EMAIL?.trim() &&
        process.env.FIREBASE_PRIVATE_KEY?.trim()
    ),
    firebaseStorageConfigured: Boolean(
      process.env.FIREBASE_PROJECT_ID?.trim() &&
        process.env.FIREBASE_CLIENT_EMAIL?.trim() &&
        process.env.FIREBASE_PRIVATE_KEY?.trim() &&
        process.env.FIREBASE_STORAGE_BUCKET?.trim()
    ),
    googleMapsConfigured: Boolean(process.env.GOOGLE_MAPS_API_KEY?.trim()),
  },
};
