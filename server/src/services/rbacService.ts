import { AppDataSource } from '../config/database'
import { Permission } from '../entities/Permission'
import { Role } from '../entities/Role'
import { RolePermission } from '../entities/RolePermission'
import { UserRoleAssignment } from '../entities/UserRoleAssignment'
import { User } from '../entities/User'
import { In } from 'typeorm'

const permissionRepo = () => AppDataSource.getRepository(Permission)
const roleRepo = () => AppDataSource.getRepository(Role)
const rolePermissionRepo = () => AppDataSource.getRepository(RolePermission)
const assignmentRepo = () => AppDataSource.getRepository(UserRoleAssignment)
const userRepo = () => AppDataSource.getRepository(User)

export class RBACError extends Error {
  constructor(message: string, public statusCode = 400) {
    super(message)
    this.name = 'RBACError'
  }
}

// PERMISSIONS

export const getPermissions = async () => {
  return permissionRepo().find({
    order: { module: 'ASC', action: 'ASC' },
  })
}

export const createPermission = async (data: {
  module: string
  action: string
  description?: string
}) => {
  const module = data.module?.trim().toLowerCase()
  const action = data.action?.trim().toLowerCase()

  if (!module || !action) {
    throw new RBACError('Module and action are required')
  }

  const name = `${module}.${action}`

  const existing = await permissionRepo().findOne({ where: { name } })

  if (existing) {
    throw new RBACError('Permission already exists', 409)
  }

  return permissionRepo().save(
    permissionRepo().create({
      name,
      module,
      action,
      description: data.description?.trim() || null,
    })
  )
}

export const updatePermission = async (
  id: number,
  data: { description?: string }
) => {
  const permission = await permissionRepo().findOneBy({ id })

  if (!permission) {
    throw new RBACError('Permission not found', 404)
  }

  if (data.description !== undefined) {
    permission.description = data.description.trim()
  }

  return permissionRepo().save(permission)
}

export const deletePermission = async (id: number) => {
  const permission = await permissionRepo().findOneBy({ id })

  if (!permission) {
    throw new RBACError('Permission not found', 404)
  }

  await permissionRepo().remove(permission)

  return { message: 'Permission deleted successfully' }
}

// ROLES

export const getRoles = async () => {
  return roleRepo().find({
    relations: {
      rolePermissions: {
        permission: true,
      },
    },
    order: { id: 'ASC' },
  })
}

export const createRole = async (data: {
  name: string
  description?: string
}) => {
  const name = data.name?.trim()

  if (!name) {
    throw new RBACError('Role name is required')
  }

  const existing = await roleRepo().findOne({
    where: { name },
  })

  if (existing) {
    throw new RBACError('Role already exists', 409)
  }

  return roleRepo().save(
    roleRepo().create({
      name,
      description: data.description?.trim() || null,
      isSystem: false,
      isActive: true,
    })
  )
}

export const updateRole = async (
  id: number,
  data: { name?: string; description?: string; isActive?: boolean }
) => {
  const role = await roleRepo().findOneBy({ id })

  if (!role) {
    throw new RBACError('Role not found', 404)
  }

  if (role.isSystem) {
    throw new RBACError('System roles cannot be modified')
  }

  if (data.name !== undefined) {
    const name = data.name.trim()

    if (!name) throw new RBACError('Role name cannot be empty')

    const duplicate = await roleRepo().findOne({ where: { name } })

    if (duplicate && duplicate.id !== id) {
      throw new RBACError('Role name already exists', 409)
    }

    role.name = name
  }

  if (data.description !== undefined) {
    role.description = data.description.trim()
  }

  if (data.isActive !== undefined) {
    role.isActive = data.isActive
  }

  return roleRepo().save(role)
}

export const deleteRole = async (id: number) => {
  const role = await roleRepo().findOneBy({ id })

  if (!role) throw new RBACError('Role not found', 404)

  if (role.isSystem) {
    throw new RBACError('System roles cannot be deleted')
  }

  await roleRepo().remove(role)

  return { message: 'Role deleted successfully' }
}

// ASSIGN PERMISSIONS TO ROLE

export const assignPermissionsToRole = async (
  roleId: number,
  permissionIds: number[]
) => {
  const role = await roleRepo().findOneBy({ id: roleId })

  if (!role) throw new RBACError('Role not found', 404)

  if (!Array.isArray(permissionIds)) {
    throw new RBACError('permissionIds must be an array')
  }

  const uniqueIds = [...new Set(permissionIds)]

const permissions: Permission[] = uniqueIds.length
  ? await permissionRepo().find({
      where: { id: In(uniqueIds) },
    })
  : []

  if (permissions.length !== uniqueIds.length) {
    throw new RBACError('One or more permissions do not exist')
  }

  await AppDataSource.transaction(async (manager) => {
    const repo = manager.getRepository(RolePermission)

    await repo.delete({ role: { id: roleId } })

    if (permissions.length) {
      const mappings = permissions.map((permission) =>
        repo.create({
          role: { id: roleId } as Role,
          permission,
        })
      )

      await repo.save(mappings)
    }
  })

  return { message: 'Role permissions updated successfully' }
}

// ASSIGN ROLES TO USER

export const assignRolesToUser = async (
  userId: number,
  roleIds: number[]
) => {
  const user = await userRepo().findOneBy({ id: userId })

  if (!user) throw new RBACError('User not found', 404)

  if (!Array.isArray(roleIds)) {
    throw new RBACError('roleIds must be an array')
  }

  const uniqueIds = [...new Set(roleIds)]

const roles: Role[] = uniqueIds.length
  ? await roleRepo().find({
      where: { id: In(uniqueIds) },
    })
  : []

  if (roles.length !== uniqueIds.length) {
    throw new RBACError('One or more roles do not exist')
  }

  if (roles.some((role) => !role.isActive)) {
    throw new RBACError('Cannot assign an inactive role')
  }

  await AppDataSource.transaction(async (manager) => {
    const repo = manager.getRepository(UserRoleAssignment)

    await repo.delete({ user: { id: userId } })

    if (roles.length) {
      const assignments = roles.map((role) =>
        repo.create({
          user: { id: userId } as User,
          role,
        })
      )

      await repo.save(assignments)
    }
  })

  return { message: 'User roles updated successfully' }
}