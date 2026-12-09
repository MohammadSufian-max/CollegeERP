import { Request, Response } from 'express'
import {
  RBACError,
  getPermissions,
  createPermission,
  updatePermission,
  deletePermission,
  getRoles,
  createRole,
  updateRole,
  deleteRole,
  assignPermissionsToRole,
  assignRolesToUser,
} from '../services/rbacService'

const handleError = (res: Response, error: unknown) => {
  if (error instanceof RBACError) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
    })
  }

  console.error('RBAC error:', error)

  return res.status(500).json({
    success: false,
    message: 'Internal server error',
  })
}

// PERMISSIONS

export const listPermissions = async (_req: Request, res: Response) => {
  try {
    const data = await getPermissions()
    return res.json({ success: true, data })
  } catch (error) {
    return handleError(res, error)
  }
}

export const addPermission = async (req: Request, res: Response) => {
  try {
    const data = await createPermission(req.body)
    return res.status(201).json({
      success: true,
      message: 'Permission created successfully',
      data,
    })
  } catch (error) {
    return handleError(res, error)
  }
}

export const editPermission = async (req: Request, res: Response) => {
  try {
    const data = await updatePermission(Number(req.params.id), req.body)
    return res.json({
      success: true,
      message: 'Permission updated successfully',
      data,
    })
  } catch (error) {
    return handleError(res, error)
  }
}

export const removePermission = async (req: Request, res: Response) => {
  try {
    const data = await deletePermission(Number(req.params.id))
    return res.json({ success: true, ...data })
  } catch (error) {
    return handleError(res, error)
  }
}

// ROLES

export const listRoles = async (_req: Request, res: Response) => {
  try {
    const data = await getRoles()
    return res.json({ success: true, data })
  } catch (error) {
    return handleError(res, error)
  }
}

export const addRole = async (req: Request, res: Response) => {
  try {
    const data = await createRole(req.body)
    return res.status(201).json({
      success: true,
      message: 'Role created successfully',
      data,
    })
  } catch (error) {
    return handleError(res, error)
  }
}

export const editRole = async (req: Request, res: Response) => {
  try {
    const data = await updateRole(Number(req.params.id), req.body)
    return res.json({
      success: true,
      message: 'Role updated successfully',
      data,
    })
  } catch (error) {
    return handleError(res, error)
  }
}

export const removeRole = async (req: Request, res: Response) => {
  try {
    const data = await deleteRole(Number(req.params.id))
    return res.json({ success: true, ...data })
  } catch (error) {
    return handleError(res, error)
  }
}

// ROLE-PERMISSION MAPPING

export const updateRolePermissions = async (
  req: Request,
  res: Response
) => {
  try {
    const roleId = Number(req.params.roleId)
    const { permissionIds } = req.body

    const data = await assignPermissionsToRole(roleId, permissionIds)

    return res.json({ success: true, ...data })
  } catch (error) {
    return handleError(res, error)
  }
}

// USER-ROLE MAPPING

export const updateUserRoles = async (req: Request, res: Response) => {
  try {
    const userId = Number(req.params.userId)
    const { roleIds } = req.body

    const data = await assignRolesToUser(userId, roleIds)

    return res.json({ success: true, ...data })
  } catch (error) {
    return handleError(res, error)
  }
}