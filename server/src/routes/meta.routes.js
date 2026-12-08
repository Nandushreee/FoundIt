import { Router } from 'express';
import { CAMPUS_LOCATIONS } from '../config/campusLocations.js';
import { ITEM_CATEGORIES } from '../config/categories.js';

const router = Router();

router.get('/options', (_req, res) => {
  res.status(200).json({
    success: true,
    categories: ITEM_CATEGORIES,
    campusLocations: CAMPUS_LOCATIONS,
  });
});

export default router;
