
import { Router } from 'express'

import {
  createModule,
  getCourseModules,
  updateModule,
  deleteModule,
  reorderModules,
} from '../controllers/courseModuleController'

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

router.post('/courses/:courseId/modules', ...facultyAccess, createModule)
router.get('/courses/:courseId/modules', ...facultyAccess, getCourseModules)
router.patch('/courses/:courseId/modules/reorder', ...facultyAccess, reorderModules)

router.put('/modules/:id', ...facultyAccess, updateModule)
router.delete('/modules/:id', ...facultyAccess, deleteModule)

export default router
