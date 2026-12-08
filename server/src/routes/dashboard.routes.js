import { Router } from 'express';
import {
  adminFlagReport,
  adminResolveMatch,
  adminUpdateUserRole,
  getAdminDashboard,
  getStaffDashboard,
  getStudentDashboard,
} from '../controllers/dashboard.controller.js';
import { authorize, protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);

router.get('/student', getStudentDashboard);
router.get('/staff', authorize('staff', 'admin'), getStaffDashboard);
router.get('/admin', authorize('admin'), getAdminDashboard);

router.patch('/admin/users/:id/role', authorize('admin'), adminUpdateUserRole);
router.patch('/admin/reports/:id/flag', authorize('admin'), adminFlagReport);
router.post('/admin/matches/:id/resolve', authorize('admin'), adminResolveMatch);

export default router;
