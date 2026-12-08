import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

const skipInTests = () => env.nodeEnv === 'test' && process.env.ENABLE_TEST_RATE_LIMIT !== 'true';

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTests,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please wait 15 minutes before trying again.',
  },
});

export const sensitiveActionLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTests,
  message: {
    success: false,
    message: 'Too many requests. Please slow down and try again shortly.',
  },
});
