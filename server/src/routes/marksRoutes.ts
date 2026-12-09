import { Router } from 'express';
import { authenticate, authorize } from '../middleware/authMiddleware';
import { UserRole } from '../entities/User';

import {
  getPendingMarks,
  reviewMarks,
} from '../controllers/marksController';

const router = Router();

router.use(authenticate, authorize(UserRole.ADMIN));

// MARKS / RESULTS
router.get('/pending', getPendingMarks);
router.patch('/:subjectId/review', reviewMarks);

export default router;