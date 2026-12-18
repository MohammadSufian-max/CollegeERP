
import { Router } from 'express'
import {
  createQuestion,
  getQuizQuestions,
  updateQuestion,
  deleteQuestion,
  reorderQuestions,
} from '../controllers/questionController'
import { authenticate, authorize } from '../middleware/authMiddleware'
import { UserRole } from '../entities/User'

const router = Router()

const facultyAccess = [
  authenticate,
  authorize(UserRole.ADMIN, UserRole.FACULTY),
]

router.post(
  '/quizzes/:quizId/questions',
  ...facultyAccess,
  createQuestion
)

router.get(
  '/quizzes/:quizId/questions',
  ...facultyAccess,
  getQuizQuestions
)

router.patch(
  '/quizzes/:quizId/questions/reorder',
  ...facultyAccess,
  reorderQuestions
)

router.put(
  '/questions/:id',
  ...facultyAccess,
  updateQuestion
)

router.delete(
  '/questions/:id',
  ...facultyAccess,
  deleteQuestion
)

export default router
