
import { Router } from 'express'
import {
  createDepartment,
  getAllDepartments,
  getDepartmentById,
  updateDepartment,
  updateDepartmentStatus,
  deleteDepartment,
} from '../controllers/departmentController'
import {
  authenticate,
  authorize,
} from '../middleware/authMiddleware'
import { UserRole } from '../entities/User'

const router = Router()

router.use(authenticate, authorize(UserRole.ADMIN))

router.post('/', createDepartment)
router.get('/', getAllDepartments)
router.get('/:id', getDepartmentById)
router.put('/:id', updateDepartment)
router.patch('/:id/status', updateDepartmentStatus)
router.delete('/:id', deleteDepartment)

export default router
