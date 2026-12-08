import { Router } from 'express';
import {
  getMatchById,
  listMatches,
  recomputeMatchesForReport,
  rejectMatch,
  requestStaffAssistance,
} from '../controllers/match.controller.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);

router.get('/', listMatches);
router.get('/:id', getMatchById);
router.post('/:id/reject', rejectMatch);
router.post('/:id/request-staff', requestStaffAssistance);
router.post('/recompute/:reportId', recomputeMatchesForReport);

export default router;
