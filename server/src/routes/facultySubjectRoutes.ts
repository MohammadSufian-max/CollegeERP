
import { Router } from 'express'

import {
  assignSubjectToFaculty,
  getAllFacultySubjectAssignments,
  removeFacultySubjectAssignment,
} from '../controllers/facultySubjectController'

import {
  authenticate,
  authorize,
} from '../middleware/authMiddleware'

import { UserRole } from '../entities/User'

const router = Router()

router.use(authenticate, authorize(UserRole.ADMIN))

router.post('/', assignSubjectToFaculty)
router.get('/', getAllFacultySubjectAssignments)
router.delete('/:id', removeFacultySubjectAssignment)

export default router
