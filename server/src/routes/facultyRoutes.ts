
import { Router } from 'express'

import {
  getMyAssignedSubjects,
} from '../controllers/facultySubjectController'

import {
  uploadStudyMaterial,
  getMyStudyMaterials,
  deleteStudyMaterial,
  downloadFacultyStudyMaterial,
} from '../controllers/studyMaterialController'

import { handleMaterialUpload } from '../middleware/uploadMaterial'

import {
  authenticate,
  authorize,
} from '../middleware/authMiddleware'
import { getFacultyTimetable } from '../controllers/timetableController';
import { UserRole } from '../entities/User'
import {
  getLectureStudents,
  markLectureAttendance,
} from '../controllers/attendanceController';
import {
  createOrUpdateDraftMarks,
  getFacultyMarks,
  submitMarks,
} from '../controllers/marksController';

const router = Router()

router.use(authenticate, authorize(UserRole.FACULTY))

router.get('/subjects', getMyAssignedSubjects)
router.get(
  '/timetable',
  authenticate,
  authorize(UserRole.FACULTY),
  getFacultyTimetable
);

router.get(
  '/attendance/:timetableId/students',
  authenticate,
  authorize(UserRole.FACULTY),
  getLectureStudents
);

router.post(
  '/attendance/:timetableId',
  authenticate,
  authorize(UserRole.FACULTY),
  markLectureAttendance
);

// MARKS MANAGEMENT
router.post('/marks', createOrUpdateDraftMarks);

router.get('/marks', getFacultyMarks);

router.post(
  '/marks/:subjectId/submit',
  submitMarks
);

// STUDY MATERIALS
router.post(
  '/materials',
  handleMaterialUpload,
  uploadStudyMaterial
)

router.get('/materials', getMyStudyMaterials)

router.delete('/materials/:id', deleteStudyMaterial)

router.post('/materials', handleMaterialUpload, uploadStudyMaterial)
router.get('/materials', getMyStudyMaterials)
router.get('/materials/:id/download', downloadFacultyStudyMaterial)
router.delete('/materials/:id', deleteStudyMaterial)

export default router
