
import { Router } from 'express'

import {
  createLesson,
  getModuleLessons,
  updateLesson,
  deleteLesson,
  reorderLessons,
} from '../controllers/lessonController'

import {
  authenticate,
  authorize,
} from '../middleware/authMiddleware'

import { UserRole } from '../entities/User'

const router = Router()

const facultyAccess = [
  authenticate,
  authorize(UserRole.ADMIN, UserRole.FACULTY),
]

router.post('/modules/:moduleId/lessons', ...facultyAccess, createLesson)
router.get('/modules/:moduleId/lessons', ...facultyAccess, getModuleLessons)
router.patch('/modules/:moduleId/lessons/reorder', ...facultyAccess, reorderLessons)

router.put('/lessons/:id', ...facultyAccess, updateLesson)
router.delete('/lessons/:id', ...facultyAccess, deleteLesson)

export default router
