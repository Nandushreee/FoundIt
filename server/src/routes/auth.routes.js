import { Router } from 'express';
import {
  getAuthProviders,
  getMe,
  googleSignIn,
  login,
  logout,
  register,
  updateFcmToken,
} from '../controllers/auth.controller.js';
import { protect } from '../middleware/auth.js';
import { authRateLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.get('/providers', getAuthProviders);
router.post('/register', authRateLimiter, register);
router.post('/login', authRateLimiter, login);
router.post('/google', authRateLimiter, googleSignIn);
router.post('/logout', logout);
router.get('/me', protect, getMe);
router.put('/fcm-token', protect, updateFcmToken);

export default router;
