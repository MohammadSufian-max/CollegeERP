
import { Router } from 'express';
import { authenticate, authorize } from '../middleware/authMiddleware';
import {
  createTimetable,
  getAllTimetables,
  getTimetableById,
  updateTimetable,
  deactivateTimetable,
} from '../controllers/timetableController';
import { UserRole } from '../entities/User';

const router = Router();

router.use(authenticate, authorize(UserRole.ADMIN));

router.post('/', createTimetable);
router.get('/', getAllTimetables);
router.get('/:id', getTimetableById);
router.put('/:id', updateTimetable);
router.patch('/:id/status', deactivateTimetable);

export default router;
