
import { Router } from 'express'

import {
  createCourse,
  getAllCourses,
  getCourseById,
  updateCourse,
  deleteCourse,
  updateCourseStatus,
} from '../controllers/courseController'

import {
  authenticate,
  authorize,
} from '../middleware/authMiddleware'

import { UserRole } from '../entities/User'

const router = Router()

router.use(
  authenticate,
  authorize(UserRole.ADMIN, UserRole.FACULTY)
)

router.post('/', createCourse)
router.get('/', getAllCourses)
router.get('/:id', getCourseById)
router.put('/:id', updateCourse)
router.delete('/:id', deleteCourse)
router.patch('/:id/status', updateCourseStatus)

export default router
