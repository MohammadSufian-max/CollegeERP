
import { Router } from 'express'
import {
  createSubject,
  getAllSubjects,
  getSubjectById,
  updateSubject,
  updateSubjectStatus,
  deleteSubject,
} from '../controllers/subjectController'
import {
  authenticate,
  authorize,
} from '../middleware/authMiddleware'
import { UserRole } from '../entities/User'

const router = Router()

router.use(authenticate, authorize(UserRole.ADMIN))

router.post('/', createSubject)
router.get('/', getAllSubjects)
router.get('/:id', getSubjectById)
router.put('/:id', updateSubject)
router.patch('/:id/status', updateSubjectStatus)
router.delete('/:id', deleteSubject)

export default router
