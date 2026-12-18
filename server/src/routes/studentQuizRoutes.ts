
import { Router } from 'express'

import {
  getStudentQuizzes,
  getStudentQuizById,
  startQuizAttempt,
  saveQuizAnswers,
  submitQuizAttempt,
   getQuizAttemptResult,
  getQuizAttemptHistory,
} from '../controllers/studentQuizController'

import {
  authenticate,
  authorize,
} from '../middleware/authMiddleware'

import { UserRole } from '../entities/User'

const router = Router()

router.use(authenticate, authorize(UserRole.STUDENT))

router.get('/quizzes', getStudentQuizzes)
router.get('/quizzes/:quizId', getStudentQuizById)
router.post('/quizzes/:quizId/start', startQuizAttempt)
router.put('/attempts/:attemptId/answers', saveQuizAnswers)
router.post('/attempts/:attemptId/submit', submitQuizAttempt)
router.get('/quizzes/:quizId/attempts', getQuizAttemptHistory)
router.get('/attempts/:attemptId/result', getQuizAttemptResult)

export default router
