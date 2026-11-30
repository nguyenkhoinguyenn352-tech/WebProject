import express from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import { getReportByMonth, getReportByDateRange } from '../controllers/reportController.js';

const router = express.Router();
router.get('/monthly', requireAuth, getReportByMonth);
router.get('/', requireAuth, getReportByDateRange);
export default router;
