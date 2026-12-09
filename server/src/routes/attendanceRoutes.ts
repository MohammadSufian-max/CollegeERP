
import { Router } from 'express';
import { authenticate, authorize } from '../middleware/authMiddleware';
import { UserRole } from '../entities/User';

import {
  getLectureStudents,
  markLectureAttendance,
  correctHistoricalAttendance,
} from '../controllers/attendanceController';

const router = Router();

router.use(authenticate);

// FACULTY: GET STUDENTS FOR A LECTURE
router.get(
  '/faculty/lectures/:timetableId/students',
  authorize(UserRole.FACULTY),
  getLectureStudents
);

// FACULTY: MARK OR UPDATE ATTENDANCE
router.post(
  '/faculty/lectures/:timetableId/attendance',
  authorize(UserRole.FACULTY),
  markLectureAttendance
);

// ADMIN: CORRECT HISTORICAL ATTENDANCE
router.patch(
  '/admin/:attendanceId/correction',
  authorize(UserRole.ADMIN),
  correctHistoricalAttendance
);

export default router;
