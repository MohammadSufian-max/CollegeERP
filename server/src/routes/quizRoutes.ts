
import { Router } from 'express'
import {
  createQuiz,
  getCourseQuizzes,
  getQuizById,
  updateQuiz,
  deleteQuiz,
  updateQuizStatus,
} from '../controllers/quizController'
import { authenticate, authorize } from '../middleware/authMiddleware'
import { UserRole } from '../entities/User'

const router = Router()

const facultyAccess = [
  authenticate,
  authorize(UserRole.ADMIN, UserRole.FACULTY),
]

router.post(
  '/courses/:courseId/quizzes',
  ...facultyAccess,
  createQuiz
)

router.get(
  '/courses/:courseId/quizzes',
  ...facultyAccess,
  getCourseQuizzes
)

router.get(
  '/quizzes/:id',
  ...facultyAccess,
  getQuizById
)

router.put(
  '/quizzes/:id',
  ...facultyAccess,
  updateQuiz
)

router.delete(
  '/quizzes/:id',
  ...facultyAccess,
  deleteQuiz
)

router.patch(
  '/quizzes/:id/status',
  ...facultyAccess,
  updateQuizStatus
)

export default router
