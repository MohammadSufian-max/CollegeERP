
import { Router } from 'express';
import { authenticate, authorize } from '../middleware/authMiddleware';
import { UserRole } from '../entities/User';
import {
  getAdminStudentAttendanceSummary,
  getAdminStudentAttendanceHistory,
} from "../controllers/attendanceController";

import {
  getLectureStudents,
  markLectureAttendance,
  correctHistoricalAttendance,
} from '../controllers/attendanceController';

const router = Router();

router.use(authenticate);

// ADMIN: STUDENT ATTENDANCE ANALYTICS
router.get(
  "/admin/students/:studentId/summary",
  authorize(UserRole.ADMIN),
  getAdminStudentAttendanceSummary
);

router.get(
  "/admin/students/:studentId/history",
  authorize(UserRole.ADMIN),
  getAdminStudentAttendanceHistory
);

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
