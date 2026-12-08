import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import healthRoutes from './routes/health.routes.js';
import authRoutes from './routes/auth.routes.js';
import reportRoutes from './routes/report.routes.js';
import matchRoutes from './routes/match.routes.js';
import verificationRoutes from './routes/verification.routes.js';
import recoveryRoutes from './routes/recovery.routes.js';
import notificationRoutes from './routes/notification.routes.js';
import dashboardRoutes from './routes/dashboard.routes.js';
import metaRoutes from './routes/meta.routes.js';
import { registerReportCreatedHook } from './controllers/report.controller.js';
import { runReportOrchestration } from './agents/orchestrator.js';
import { isSafeUploadFilename, LOCAL_UPLOADS_DIR } from './services/google/storage.service.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    })
  );
  app.use(
    cors({
      origin: env.clientOrigins,
      credentials: true,
    })
  );
  app.use(cookieParser());
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  if (env.nodeEnv !== 'test') {
    app.use(morgan('dev'));
  }

  app.get('/', (_req, res) => {
    res.json({
      name: 'Found ID! API',
      tagline: 'Lost something? Let AI find it.',
      health: '/api/health',
    });
  });

  app.get('/api/uploads/:filename', (req, res) => {
    const { filename } = req.params;
    if (!isSafeUploadFilename(filename)) {
      return res.status(400).json({ success: false, message: 'Invalid file identifier.' });
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.sendFile(path.join(LOCAL_UPLOADS_DIR, filename), (err) => {
      if (err && !res.headersSent) {
        res.status(404).json({ success: false, message: 'Image not found.' });
      }
    });
  });

  registerReportCreatedHook(runReportOrchestration);

  app.use('/api/health', healthRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/matches', matchRoutes);
  app.use('/api/verifications', verificationRoutes);
  app.use('/api/recoveries', recoveryRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/meta', metaRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const app = createApp();
export default app;
