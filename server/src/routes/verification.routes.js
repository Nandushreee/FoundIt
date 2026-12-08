import { Router } from 'express';
import {
  getVerificationContext,
  staffReviewVerification,
  startVerification,
  submitVerificationResponses,
} from '../controllers/verification.controller.js';
import { authorize, protect } from '../middleware/auth.js';
import { sensitiveActionLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.use(protect);

router.get('/:matchId', getVerificationContext);
router.post('/start/:matchId', sensitiveActionLimiter, startVerification);
router.post('/:id/submit', sensitiveActionLimiter, submitVerificationResponses);
router.post('/:id/staff-review', authorize('staff', 'admin'), staffReviewVerification);

export default router;
