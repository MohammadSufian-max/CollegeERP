
import { Response } from 'express'
import { AppDataSource } from '../config/database'
import { Course } from '../entities/Course'
import { CourseModule } from '../entities/CourseModule'
import { Lesson, LessonType } from '../entities/Lesson'
import { UserRole } from '../entities/User'
import { AuthRequest } from '../middleware/authMiddleware'

const lessonRepo = () => AppDataSource.getRepository(Lesson)
const moduleRepo = () => AppDataSource.getRepository(CourseModule)
const courseRepo = () => AppDataSource.getRepository(Course)

const hasCourseAccess = async (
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

// CREATE LESSON
export const createLesson = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const moduleId = Number(req.params.moduleId)

    const {
      title,
      lessonType,
      contentUrl,
      textContent,
      description,
      duration,
      sequenceNumber,
    } = req.body

    if (!Number.isInteger(moduleId) || moduleId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid module ID',
      })
    }

    if (!title?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Lesson title is required',
      })
    }

    if (!Object.values(LessonType).includes(lessonType)) {
      return res.status(400).json({
        success: false,
        message: 'Lesson type must be VIDEO, PDF or TEXT',
      })
    }

    if (lessonType === LessonType.TEXT && !textContent?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Text content is required for TEXT lessons',
      })
    }

    if (
      (lessonType === LessonType.VIDEO || lessonType === LessonType.PDF) &&
      !contentUrl?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Content URL is required for VIDEO and PDF lessons',
      })
    }

    const module = await moduleRepo().findOne({
      where: { id: moduleId },
    })

    if (!module) {
      return res.status(404).json({
        success: false,
        message: 'Module not found',
      })
    }

    if (!(await hasCourseAccess(module.courseId, req))) {
      return res.status(403).json({
        success: false,
        message: 'You cannot manage this module',
      })
    }

    const sequence = sequenceNumber === undefined
      ? await lessonRepo().count({ where: { moduleId } }) + 1
      : Number(sequenceNumber)

    if (!Number.isInteger(sequence) || sequence < 1) {
      return res.status(400).json({
        success: false,
        message: 'Sequence number must be a positive integer',
      })
    }

    const existing = await lessonRepo().findOne({
      where: { moduleId, sequenceNumber: sequence },
    })

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'Lesson sequence number already exists',
      })
    }

    const lesson = lessonRepo().create({
      courseId: module.courseId,
      moduleId,
      title: title.trim(),
      lessonType,
      contentUrl: contentUrl?.trim() || null,
      textContent: textContent || null,
      description: description?.trim() || null,
      duration: Math.max(0, Number(duration) || 0),
      sequenceNumber: sequence,
    })

    const savedLesson = await lessonRepo().save(lesson)

    return res.status(201).json({
      success: true,
      message: 'Lesson created successfully',
      data: savedLesson,
    })
  } catch (error) {
    console.error('Create lesson error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to create lesson',
    })
  }
}

// GET LESSONS BY MODULE
export const getModuleLessons = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const moduleId = Number(req.params.moduleId)

    if (!Number.isInteger(moduleId) || moduleId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid module ID',
      })
    }

    const module = await moduleRepo().findOne({
      where: { id: moduleId },
    })

    if (!module) {
      return res.status(404).json({
        success: false,
        message: 'Module not found',
      })
    }

    if (!(await hasCourseAccess(module.courseId, req))) {
      return res.status(403).json({
        success: false,
        message: 'You cannot access these lessons',
      })
    }

    const lessons = await lessonRepo().find({
      where: { moduleId },
      order: { sequenceNumber: 'ASC' },
    })

    return res.status(200).json({
      success: true,
      count: lessons.length,
      data: lessons,
    })
  } catch (error) {
    console.error('Get lessons error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch lessons',
    })
  }
}

// UPDATE LESSON
export const updateLesson = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const id = Number(req.params.id)

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid lesson ID',
      })
    }

    const lesson = await lessonRepo().findOne({
      where: { id },
    })

    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found',
      })
    }

    if (!(await hasCourseAccess(lesson.courseId, req))) {
      return res.status(403).json({
        success: false,
        message: 'You cannot update this lesson',
      })
    }

    const {
      title,
      lessonType,
      contentUrl,
      textContent,
      description,
      duration,
      sequenceNumber,
    } = req.body

    const nextType = lessonType ?? lesson.lessonType
    const nextText = textContent ?? lesson.textContent
    const nextUrl = contentUrl ?? lesson.contentUrl

    if (!Object.values(LessonType).includes(nextType)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid lesson type',
      })
    }

    if (nextType === LessonType.TEXT && !nextText?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Text content is required for TEXT lessons',
      })
    }

    if (
      (nextType === LessonType.VIDEO || nextType === LessonType.PDF) &&
      !nextUrl?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Content URL is required for VIDEO and PDF lessons',
      })
    }

    if (title !== undefined) {
      if (typeof title !== 'string' || !title.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Invalid lesson title',
        })
      }
      lesson.title = title.trim()
    }

    lesson.lessonType = nextType
    lesson.contentUrl = nextUrl
    lesson.textContent = nextText

    if (description !== undefined) {
      lesson.description = description
    }

    if (duration !== undefined) {
      const parsedDuration = Number(duration)

      if (!Number.isInteger(parsedDuration) || parsedDuration < 0) {
        return res.status(400).json({
          success: false,
          message: 'Invalid lesson duration',
        })
      }

      lesson.duration = parsedDuration
    }

    if (sequenceNumber !== undefined) {
      const sequence = Number(sequenceNumber)

      if (!Number.isInteger(sequence) || sequence < 1) {
        return res.status(400).json({
          success: false,
          message: 'Invalid sequence number',
        })
      }

      const duplicate = await lessonRepo().findOne({
        where: {
          moduleId: lesson.moduleId,
          sequenceNumber: sequence,
        },
      })

      if (duplicate && duplicate.id !== id) {
        return res.status(409).json({
          success: false,
          message: 'Lesson sequence number already exists',
        })
      }

      lesson.sequenceNumber = sequence
    }

    const updated = await lessonRepo().save(lesson)

    return res.status(200).json({
      success: true,
      message: 'Lesson updated successfully',
      data: updated,
    })
  } catch (error) {
    console.error('Update lesson error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to update lesson',
    })
  }
}

// DELETE LESSON
export const deleteLesson = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const id = Number(req.params.id)

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid lesson ID',
      })
    }

    const lesson = await lessonRepo().findOne({
      where: { id },
    })

    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found',
      })
    }

    if (!(await hasCourseAccess(lesson.courseId, req))) {
      return res.status(403).json({
        success: false,
        message: 'You cannot delete this lesson',
      })
    }

    await lessonRepo().remove(lesson)

    return res.status(200).json({
      success: true,
      message: 'Lesson deleted successfully',
    })
  } catch (error) {
    console.error('Delete lesson error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to delete lesson',
    })
  }
}

// REORDER LESSONS
export const reorderLessons = async (
  req: AuthRequest,
  res: Response
) => {
  const queryRunner = AppDataSource.createQueryRunner()

  try {
    const moduleId = Number(req.params.moduleId)
    const { lessonIds } = req.body

    if (!Number.isInteger(moduleId) || moduleId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid module ID',
      })
    }

    const module = await moduleRepo().findOne({
      where: { id: moduleId },
    })

    if (!module) {
      return res.status(404).json({
        success: false,
        message: 'Module not found',
      })
    }

    if (!(await hasCourseAccess(module.courseId, req))) {
      return res.status(403).json({
        success: false,
        message: 'You cannot reorder these lessons',
      })
    }

    if (
      !Array.isArray(lessonIds) ||
      lessonIds.some((id) => !Number.isInteger(id) || id <= 0) ||
      new Set(lessonIds).size !== lessonIds.length
    ) {
      return res.status(400).json({
        success: false,
        message: 'lessonIds must contain unique positive integer IDs',
      })
    }

    const lessons = await lessonRepo().find({
      where: { moduleId },
    })

    if (
      lessons.length !== lessonIds.length ||
      !lessons.every((lesson) => lessonIds.includes(lesson.id))
    ) {
      return res.status(400).json({
        success: false,
        message: 'Provide every lesson ID in this module exactly once',
      })
    }

    await queryRunner.connect()
    await queryRunner.startTransaction()

    for (let index = 0; index < lessonIds.length; index++) {
      await queryRunner.manager.update(
        Lesson,
        { id: lessonIds[index], moduleId },
        { sequenceNumber: -(index + 1) }
      )
    }

    for (let index = 0; index < lessonIds.length; index++) {
      await queryRunner.manager.update(
        Lesson,
        { id: lessonIds[index], moduleId },
        { sequenceNumber: index + 1 }
      )
    }

    await queryRunner.commitTransaction()

    return res.status(200).json({
      success: true,
      message: 'Lessons reordered successfully',
    })
  } catch (error) {
    if (queryRunner.isTransactionActive) {
      await queryRunner.rollbackTransaction()
    }

    console.error('Reorder lessons error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to reorder lessons',
    })
  } finally {
    if (!queryRunner.isReleased) {
      await queryRunner.release()
    }
  }
}
