
import { Response } from 'express'
import { AppDataSource } from '../config/database'
import { Course } from '../entities/Course'
import { CourseModule } from '../entities/CourseModule'
import { UserRole } from '../entities/User'
import { AuthRequest } from '../middleware/authMiddleware'

const courseRepo = () => AppDataSource.getRepository(Course)
const moduleRepo = () => AppDataSource.getRepository(CourseModule)

const canManageCourse = async (
  courseId: number,
  req: AuthRequest
) => {
  const course = await courseRepo().findOne({
    where: { id: courseId },
  })

  if (!course) return false

  return (
    req.user!.role === UserRole.ADMIN ||
    course.facultyId === req.user!.id
  )
}

// CREATE MODULE
export const createModule = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const courseId = Number(req.params.courseId)
    const { title, description, sequenceNumber } = req.body

    if (!Number.isInteger(courseId) || courseId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid course ID',
      })
    }

    if (!title?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Module title is required',
      })
    }

    if (!(await canManageCourse(courseId, req))) {
      return res.status(404).json({
        success: false,
        message: 'Course not found or access denied',
      })
    }

    const sequence = sequenceNumber === undefined
      ? await moduleRepo().count({ where: { courseId } }) + 1
      : Number(sequenceNumber)

    if (!Number.isInteger(sequence) || sequence < 1) {
      return res.status(400).json({
        success: false,
        message: 'Sequence number must be a positive integer',
      })
    }

    const existing = await moduleRepo().findOne({
      where: { courseId, sequenceNumber: sequence },
    })

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'Sequence number already exists in this course',
      })
    }

    const module = moduleRepo().create({
      courseId,
      title: title.trim(),
      description: description?.trim() || null,
      sequenceNumber: sequence,
    })

    const savedModule = await moduleRepo().save(module)

    return res.status(201).json({
      success: true,
      message: 'Module created successfully',
      data: savedModule,
    })
  } catch (error) {
    console.error('Create module error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to create module',
    })
  }
}

// GET MODULES BY COURSE
export const getCourseModules = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const courseId = Number(req.params.courseId)

    if (!Number.isInteger(courseId) || courseId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid course ID',
      })
    }

    if (!(await canManageCourse(courseId, req))) {
      return res.status(404).json({
        success: false,
        message: 'Course not found or access denied',
      })
    }

    const modules = await moduleRepo().find({
      where: { courseId },
      relations: {
        lessons: true,
      },
      order: {
        sequenceNumber: 'ASC',
        lessons: {
          sequenceNumber: 'ASC',
        },
      },
    })

    return res.status(200).json({
      success: true,
      count: modules.length,
      data: modules,
    })
  } catch (error) {
    console.error('Get modules error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch modules',
    })
  }
}

// UPDATE MODULE
export const updateModule = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const id = Number(req.params.id)
    const { title, description, sequenceNumber } = req.body

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid module ID',
      })
    }

    const module = await moduleRepo().findOne({
      where: { id },
    })

    if (!module) {
      return res.status(404).json({
        success: false,
        message: 'Module not found',
      })
    }

    if (!(await canManageCourse(module.courseId, req))) {
      return res.status(403).json({
        success: false,
        message: 'You cannot manage this module',
      })
    }

    if (title !== undefined) {
      if (typeof title !== 'string' || !title.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Invalid module title',
        })
      }

      module.title = title.trim()
    }

    if (description !== undefined) {
      module.description = description
    }

    if (sequenceNumber !== undefined) {
      const sequence = Number(sequenceNumber)

      if (!Number.isInteger(sequence) || sequence < 1) {
        return res.status(400).json({
          success: false,
          message: 'Invalid sequence number',
        })
      }

      const duplicate = await moduleRepo().findOne({
        where: {
          courseId: module.courseId,
          sequenceNumber: sequence,
        },
      })

      if (duplicate && duplicate.id !== id) {
        return res.status(409).json({
          success: false,
          message: 'Sequence number already exists',
        })
      }

      module.sequenceNumber = sequence
    }

    const updated = await moduleRepo().save(module)

    return res.status(200).json({
      success: true,
      message: 'Module updated successfully',
      data: updated,
    })
  } catch (error) {
    console.error('Update module error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to update module',
    })
  }
}

// DELETE MODULE
export const deleteModule = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const id = Number(req.params.id)

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid module ID',
      })
    }

    const module = await moduleRepo().findOne({
      where: { id },
    })

    if (!module) {
      return res.status(404).json({
        success: false,
        message: 'Module not found',
      })
    }

    if (!(await canManageCourse(module.courseId, req))) {
      return res.status(403).json({
        success: false,
        message: 'You cannot delete this module',
      })
    }

    await moduleRepo().remove(module)

    return res.status(200).json({
      success: true,
      message: 'Module deleted successfully',
    })
  } catch (error) {
    console.error('Delete module error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to delete module',
    })
  }
}

// REORDER MODULES
export const reorderModules = async (
  req: AuthRequest,
  res: Response
) => {
  const queryRunner = AppDataSource.createQueryRunner()

  try {
    const courseId = Number(req.params.courseId)
    const { moduleIds } = req.body

    if (!Number.isInteger(courseId) || courseId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid course ID',
      })
    }

    if (!(await canManageCourse(courseId, req))) {
      return res.status(404).json({
        success: false,
        message: 'Course not found or access denied',
      })
    }

    if (
      !Array.isArray(moduleIds) ||
      moduleIds.some((id) => !Number.isInteger(id) || id <= 0) ||
      new Set(moduleIds).size !== moduleIds.length
    ) {
      return res.status(400).json({
        success: false,
        message: 'moduleIds must contain unique positive integer IDs',
      })
    }

    const modules = await moduleRepo().find({
      where: { courseId },
    })

    if (
      modules.length !== moduleIds.length ||
      !modules.every((module) => moduleIds.includes(module.id))
    ) {
      return res.status(400).json({
        success: false,
        message: 'Provide every module ID belonging to this course exactly once',
      })
    }

    await queryRunner.connect()
    await queryRunner.startTransaction()

    for (let index = 0; index < moduleIds.length; index++) {
      await queryRunner.manager.update(
        CourseModule,
        { id: moduleIds[index], courseId },
        { sequenceNumber: -(index + 1) }
      )
    }

    for (let index = 0; index < moduleIds.length; index++) {
      await queryRunner.manager.update(
        CourseModule,
        { id: moduleIds[index], courseId },
        { sequenceNumber: index + 1 }
      )
    }

    await queryRunner.commitTransaction()

    return res.status(200).json({
      success: true,
      message: 'Modules reordered successfully',
    })
  } catch (error) {
    if (queryRunner.isTransactionActive) {
      await queryRunner.rollbackTransaction()
    }

    console.error('Reorder modules error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to reorder modules',
    })
  } finally {
    if (!queryRunner.isReleased) {
      await queryRunner.release()
    }
  }
}
