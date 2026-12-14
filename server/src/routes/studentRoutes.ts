import { Router } from 'express';
import { authenticate, authorize } from '../middleware/authMiddleware';
import { UserRole } from '../entities/User';
import { getStudentTimetable } from '../controllers/timetableController';
import {
  getStudentStudyMaterials,
  downloadStudentStudyMaterial,
} from '../controllers/studyMaterialController'
import {
  getStudentAttendance,
  getStudentAttendanceSummary,
} from '../controllers/attendanceController';
import {
  getStudentMarks,
} from '../controllers/marksController';

const router = Router();

router.use(authenticate, authorize(UserRole.STUDENT));

router.get('/timetable', getStudentTimetable);

router.get('/attendance', getStudentAttendance);
router.get('/attendance/summary', getStudentAttendanceSummary);
// MARKS / RESULTS
router.get('/marks', getStudentMarks);
// STUDY MATERIALS
router.get('/materials', getStudentStudyMaterials)
router.get('/materials/:id/download', downloadStudentStudyMaterial)

export default router;