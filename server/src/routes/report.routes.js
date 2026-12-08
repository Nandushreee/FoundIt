import { Router } from 'express';
import {
  browseReports,
  createReport,
  getMyReports,
  getReportById,
  updateReportStatus,
} from '../controllers/report.controller.js';
import { optionalAuth, protect } from '../middleware/auth.js';
import { sensitiveActionLimiter } from '../middleware/rateLimiter.js';
import { uploadSingleImage } from '../middleware/upload.js';

const router = Router();

router.get('/', optionalAuth, browseReports);
router.get('/mine', protect, getMyReports);
router.get('/:id', optionalAuth, getReportById);
router.post('/', protect, sensitiveActionLimiter, uploadSingleImage, createReport);
router.patch('/:id/status', protect, updateReportStatus);

export default router;
