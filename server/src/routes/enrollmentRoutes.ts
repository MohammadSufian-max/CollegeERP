
import { Router } from 'express'

import {
  getPublishedCourses,
  enrollInCourse,
  getMyCourses,
  getEnrolledCourseContent,
  markLessonCompleted,
  getCourseProgress,
} from '../controllers/enrollmentController'

import {
  authenticate,
  authorize,
} from '../middleware/authMiddleware'

import { UserRole } from '../entities/User'

const router = Router()

router.use(
  authenticate,
  authorize(UserRole.STUDENT)
)

router.get('/courses', getPublishedCourses)
router.post('/courses/:courseId/enroll', enrollInCourse)

router.get('/my-courses', getMyCourses)
router.get('/courses/:courseId/content', getEnrolledCourseContent)
router.get('/courses/:courseId/progress', getCourseProgress)

router.patch('/lessons/:lessonId/complete', markLessonCompleted)

export default router
