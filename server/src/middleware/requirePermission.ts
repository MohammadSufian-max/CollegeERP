import { Response, NextFunction } from 'express'
import { AuthRequest } from './authMiddleware'
import { UserRole } from '../entities/User'
import { UserRoleAssignment } from '../entities/UserRoleAssignment'
import { AppDataSource } from '../config/database'

export const requirePermission = (permissionName: string) => {
  return async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
  ) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required',
        })
      }

      // Super Admin always has unrestricted access.
      if (req.user.role === UserRole.ADMIN) {
        return next()
      }

      const assignments = await AppDataSource
        .getRepository(UserRoleAssignment)
        .find({
          where: {
            user: { id: req.user.id },
            role: { isActive: true },
          },
          relations: {
            role: {
              rolePermissions: {
                permission: true,
              },
            },
          },
        })

      const hasPermission = assignments.some((assignment) =>
        assignment.role.rolePermissions?.some(
          (mapping) => mapping.permission?.name === permissionName
        )
      )

      if (!hasPermission) {
        return res.status(403).json({
          success: false,
          message: `Permission denied: ${permissionName}`,
        })
      }

      return next()
    } catch (error) {
      console.error('Permission check error:', error)

      return res.status(500).json({
        success: false,
        message: 'Unable to verify permissions',
      })
    }
  }
}