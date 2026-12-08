import { Router } from 'express';
import { confirmRecovery, updateHandoverDetails } from '../controllers/recovery.controller.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);

router.post('/:matchId/handover', updateHandoverDetails);
router.post('/:matchId/confirm', confirmRecovery);

export default router;
