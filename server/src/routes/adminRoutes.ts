
import { Router } from 'express'
import {
  createUser,
  getAllUsers,
  getUserById,
  updateUserStatus,
  correctHistoricalAttendance,
  updateStudentProfile,
  updateFacultyProfile,
  getStudentCourseProgress,
} from '../controllers/adminController';


import {
  assignSubjectToFaculty,
  getAllFacultySubjectAssignments,
  removeFacultySubjectAssignment,
} from '../controllers/facultySubjectController'

import { getAllAttendance } from '../controllers/attendanceController';
import {
  authenticate,
  authorize,
} from '../middleware/authMiddleware'
import { UserRole } from '../entities/User'
import {
  updateStudentAcademicDetails,
} from '../controllers/adminController'
import {
  getPendingMarks,
  reviewMarks,
} from '../controllers/marksController';

const router = Router()

// All admin routes require Admin authentication
router.use(authenticate, authorize(UserRole.ADMIN))
router.post('/users', createUser)
router.get('/users', getAllUsers)
router.get('/users/:id', getUserById)
router.patch('/users/:id/status', updateUserStatus)
router.patch("/faculty/:id", updateFacultyProfile);
router.patch(
  '/users/:id/academic',
  updateStudentAcademicDetails
)
// ATTENDANCE MANAGEMENT
router.get('/attendance', getAllAttendance);

router.patch(
  '/attendance/:id/correction',
  correctHistoricalAttendance
);

// MARKS MANAGEMENT
router.get('/marks/pending', getPendingMarks);

router.patch(
  '/marks/:subjectId/review',
  reviewMarks
);

router.patch("/users/:id", updateStudentProfile);

// FACULTY SUBJECT ASSIGNMENT
router.post(
  '/faculty-subjects',
  assignSubjectToFaculty
)

router.get(
  '/faculty-subjects',
  getAllFacultySubjectAssignments
)

router.delete(
  '/faculty-subjects/:id',
  removeFacultySubjectAssignment
)

router.get(
  '/courses/:courseId/students/:studentId/progress',
  getStudentCourseProgress
);

export default router
