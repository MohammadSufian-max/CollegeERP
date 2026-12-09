
import { AppDataSource } from '../config/database'
import { Department } from '../entities/Department'
import { Subject } from '../entities/Subject'
import { User } from '../entities/User'
import { parseId } from '../utils/parseId'

export class DepartmentServiceError extends Error {
  statusCode: number

  constructor(message: string, statusCode = 400) {
    super(message)
    this.name = 'DepartmentServiceError'
    this.statusCode = statusCode
  }
}

const departmentRepo = () =>
  AppDataSource.getRepository(Department)

const subjectRepo = () =>
  AppDataSource.getRepository(Subject)

const userRepo = () =>
  AppDataSource.getRepository(User)

// CREATE DEPARTMENT
export const createDepartmentService = async (data: any) => {
  const { name, code, description } = data

  if (
    typeof name !== 'string' ||
    typeof code !== 'string' ||
    !name.trim() ||
    !code.trim()
  ) {
    throw new DepartmentServiceError(
      'Department name and code are required',
      400
    )
  }

  const normalizedName = name.trim()
  const normalizedCode = code.trim().toUpperCase()

  const existing = await departmentRepo().findOne({
    where: [
      { name: normalizedName },
      { code: normalizedCode },
    ],
  })

  if (existing) {
    throw new DepartmentServiceError(
      'Department name or code already exists',
      409
    )
  }

  const department = departmentRepo().create({
    name: normalizedName,
    code: normalizedCode,
    description:
      typeof description === 'string'
        ? description.trim() || null
        : null,
    isActive: true,
  })

  const saved = await departmentRepo().save(department)

  return saved
}

// GET ALL DEPARTMENTS
export const getAllDepartmentsService = async () => {
  const departments = await departmentRepo().find({
    order: { createdAt: 'DESC' },
  })

  return departments
}

// GET DEPARTMENT BY ID
export const getDepartmentByIdService = async (
  rawId: string | string[]
) => {
  const id = parseId(rawId)

  if (!Number.isInteger(id) || id <= 0) {
    throw new DepartmentServiceError(
      'Invalid department ID',
      400
    )
  }

  const department = await departmentRepo().findOne({
    where: { id },
    relations: { subjects: true },
  })

  if (!department) {
    throw new DepartmentServiceError(
      'Department not found',
      404
    )
  }

  return department
}

// UPDATE DEPARTMENT
export const updateDepartmentService = async (
  rawId: string | string[],
  data: any
) => {
  const id = parseId(rawId)
  const { name, code, description } = data

  if (!Number.isInteger(id) || id <= 0) {
    throw new DepartmentServiceError(
      'Invalid department ID',
      400
    )
  }

  if (
    (name !== undefined &&
      (typeof name !== 'string' || !name.trim())) ||
    (code !== undefined &&
      (typeof code !== 'string' || !code.trim()))
  ) {
    throw new DepartmentServiceError(
      'Name and code cannot be empty',
      400
    )
  }

  const repository = departmentRepo()

  const department = await repository.findOne({
    where: { id },
  })

  if (!department) {
    throw new DepartmentServiceError(
      'Department not found',
      404
    )
  }

  const normalizedName = name?.trim()
  const normalizedCode = code?.trim().toUpperCase()

  if (normalizedName) {
    const duplicateByName = await repository.findOne({
      where: { name: normalizedName },
    })

    if (duplicateByName && duplicateByName.id !== id) {
      throw new DepartmentServiceError(
        'Department name or code already exists',
        409
      )
    }
  }

  if (normalizedCode) {
    const duplicateByCode = await repository.findOne({
      where: { code: normalizedCode },
    })

    if (duplicateByCode && duplicateByCode.id !== id) {
      throw new DepartmentServiceError(
        'Department name or code already exists',
        409
      )
    }
  }

  if (normalizedName) department.name = normalizedName
  if (normalizedCode) department.code = normalizedCode

  if (description !== undefined) {
    department.description =
      typeof description === 'string'
        ? description.trim() || null
        : null
  }

  await repository.save(department)

  return department
}

// ACTIVATE / DEACTIVATE DEPARTMENT
export const updateDepartmentStatusService = async (
  rawId: string | string[],
  isActive: unknown
) => {
  const id = parseId(rawId)

  if (!Number.isInteger(id) || id <= 0) {
    throw new DepartmentServiceError(
      'Invalid department ID',
      400
    )
  }

  if (typeof isActive !== 'boolean') {
    throw new DepartmentServiceError(
      'isActive must be true or false',
      400
    )
  }

  const department = await departmentRepo().findOne({
    where: { id },
  })

  if (!department) {
    throw new DepartmentServiceError(
      'Department not found',
      404
    )
  }

  department.isActive = isActive
  await departmentRepo().save(department)

  return department
}

// DELETE DEPARTMENT
export const deleteDepartmentService = async (
  rawId: string | string[]
) => {
  const id = parseId(rawId)

  if (!Number.isInteger(id) || id <= 0) {
    throw new DepartmentServiceError(
      'Invalid department ID',
      400
    )
  }

  const department = await departmentRepo().findOne({
    where: { id },
  })

  if (!department) {
    throw new DepartmentServiceError(
      'Department not found',
      404
    )
  }

  const assignedSubjects = await subjectRepo().count({
    where: { departmentId: id },
  })

  if (assignedSubjects > 0) {
    throw new DepartmentServiceError(
      'Cannot delete department while subjects are assigned. Deactivate it instead.',
      409
    )
  }

  const assignedStudents = await userRepo().count({
    where: { departmentId: id },
  })

  if (assignedStudents > 0) {
    throw new DepartmentServiceError(
      'Cannot delete department while students are assigned. Deactivate it instead.',
      409
    )
  }

  await departmentRepo().remove(department)
}
