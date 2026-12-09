import { Router } from 'express'
import { authenticate, authorize } from '../middleware/authMiddleware'
import { UserRole } from '../entities/User'
import {
  listPermissions,
  addPermission,
  editPermission,
  removePermission,
  listRoles,
  addRole,
  editRole,
  removeRole,
  updateRolePermissions,
  updateUserRoles,
} from '../controllers/rbacController'

const router = Router()

// All RBAC management APIs are restricted to Super Admin.
router.use(authenticate, authorize(UserRole.ADMIN))

// Permission APIs
router.get('/permissions', listPermissions)
router.post('/permissions', addPermission)
router.patch('/permissions/:id', editPermission)
router.delete('/permissions/:id', removePermission)

// Role APIs
router.get('/roles', listRoles)
router.post('/roles', addRole)
router.patch('/roles/:id', editRole)
router.delete('/roles/:id', removeRole)

// Mapping APIs
router.put('/roles/:roleId/permissions', updateRolePermissions)
router.put('/users/:userId/roles', updateUserRoles)

export default router