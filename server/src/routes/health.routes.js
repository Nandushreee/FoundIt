import { Router } from 'express';
import { getDatabaseStatus } from '../config/db.js';
import { env } from '../config/env.js';

const router = Router();

router.get('/', (_req, res) => {
  const dbStatus = getDatabaseStatus();

  res.status(200).json({
    success: true,
    app: 'Found ID!',
    tagline: 'Lost something? Let AI find it.',
    status: 'ok',
    environment: env.nodeEnv,
    database: dbStatus,
    integrations: {
      gemini: env.services.geminiConfigured ? 'configured' : 'fallback',
      googleOAuth: process.env.GOOGLE_CLIENT_ID?.trim() ? 'configured' : 'not-configured',
      firebaseStorage: env.services.firebaseStorageConfigured ? 'configured' : 'local-fallback',
      firebaseMessaging: env.services.firebaseConfigured ? 'configured' : 'in-app-only',
      googleMaps: env.services.googleMapsConfigured ? 'configured' : 'campus-zone-fallback',
    },
    timestamp: new Date().toISOString(),
  });
});

export default router;
