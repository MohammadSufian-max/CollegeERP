
import { Response } from 'express'
import { AppDataSource } from '../config/database'
import { Course } from '../entities/Course'
import { CourseModule } from '../entities/CourseModule'
import { Quiz, QuizStatus } from '../entities/Quiz'
import { Question } from '../entities/Question'
import { UserRole } from '../entities/User'
import { AuthRequest } from '../middleware/authMiddleware'

const courseRepo = () => AppDataSource.getRepository(Course)
const moduleRepo = () => AppDataSource.getRepository(CourseModule)
const quizRepo = () => AppDataSource.getRepository(Quiz)
const questionRepo = () => AppDataSource.getRepository(Question)

// CHECK COURSE OWNERSHIP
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

// VALIDATE OPTIONAL MODULE
const validateModule = async (
  moduleId: number | null,
  courseId: number
) => {
  if (moduleId === null) return true

  const module = await moduleRepo().findOne({
    where: {
      id: moduleId,
      courseId,
    },
  })

  return Boolean(module)
}

// CALCULATE TOTAL MARKS
const updateTotalMarks = async (quizId: number) => {
  const result = await questionRepo()
    .createQueryBuilder('question')
    .select('COALESCE(SUM(question.marks), 0)', 'total')
    .where('question.quizId = :quizId', { quizId })
    .getRawOne()

  const totalMarks = Number(result?.total || 0)

  await quizRepo().update(
    { id: quizId },
    { totalMarks }
  )

  return totalMarks
}

// CREATE QUIZ
export const createQuiz = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const courseId = Number(req.params.courseId)

    const {
      moduleId,
      title,
      description,
      duration,
      passingMarks,
    } = req.body

    if (!Number.isInteger(courseId) || courseId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid course ID',
      })
    }

    if (typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Quiz title is required',
      })
    }

    const parsedDuration = Number(duration)
    const parsedPassingMarks = Number(passingMarks)

    if (
      !Number.isInteger(parsedDuration) ||
      parsedDuration <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'Duration must be a positive integer',
      })
    }

    if (
      !Number.isInteger(parsedPassingMarks) ||
      parsedPassingMarks < 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'Passing marks must be a non-negative integer',
      })
    }

    if (!(await canManageCourse(courseId, req))) {
      return res.status(404).json({
        success: false,
        message: 'Course not found or access denied',
      })
    }

    let parsedModuleId: number | null = null

    if (moduleId !== undefined && moduleId !== null) {
      parsedModuleId = Number(moduleId)

      if (
        !Number.isInteger(parsedModuleId) ||
        parsedModuleId <= 0
      ) {
        return res.status(400).json({
          success: false,
          message: 'Invalid module ID',
        })
      }

      if (!(await validateModule(parsedModuleId, courseId))) {
        return res.status(400).json({
          success: false,
          message: 'Module does not belong to this course',
        })
      }
    }

    const quiz = quizRepo().create({
      courseId,
      moduleId: parsedModuleId,
      title: title.trim(),
      description: description?.trim() || null,
      duration: parsedDuration,
      totalMarks: 0,
      passingMarks: parsedPassingMarks,
      status: QuizStatus.DRAFT,
    })

    const savedQuiz = await quizRepo().save(quiz)

    return res.status(201).json({
      success: true,
      message: 'Quiz created successfully',
      data: savedQuiz,
    })
  } catch (error) {
    console.error('Create quiz error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to create quiz',
    })
  }
}

// GET QUIZZES BY COURSE
export const getCourseQuizzes = async (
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

    const quizzes = await quizRepo().find({
      where: { courseId },
      relations: {
        module: true,
      },
      order: {
        createdAt: 'DESC',
      },
    })

    return res.status(200).json({
      success: true,
      count: quizzes.length,
      data: quizzes,
    })
  } catch (error) {
    console.error('Get course quizzes error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch quizzes',
    })
  }
}

// GET QUIZ BY ID
export const getQuizById = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const id = Number(req.params.id)

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid quiz ID',
      })
    }

    const quiz = await quizRepo().findOne({
      where: { id },
      relations: {
        module: true,
        questions: true,
      },
      order: {
        questions: {
          sequenceNumber: 'ASC',
        },
      },
    })

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found',
      })
    }

    if (!(await canManageCourse(quiz.courseId, req))) {
      return res.status(403).json({
        success: false,
        message: 'You cannot access this quiz',
      })
    }

    return res.status(200).json({
      success: true,
      data: quiz,
    })
  } catch (error) {
    console.error('Get quiz error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch quiz',
    })
  }
}

// UPDATE QUIZ
export const updateQuiz = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const id = Number(req.params.id)

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid quiz ID',
      })
    }

    const quiz = await quizRepo().findOne({
      where: { id },
    })

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found',
      })
    }

    if (!(await canManageCourse(quiz.courseId, req))) {
      return res.status(403).json({
        success: false,
        message: 'You cannot manage this quiz',
      })
    }

    const {
      title,
      description,
      duration,
      passingMarks,
      moduleId,
    } = req.body

    if (title !== undefined) {
      if (typeof title !== 'string' || !title.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Invalid quiz title',
        })
      }

      quiz.title = title.trim()
    }

    if (description !== undefined) {
      quiz.description = description?.trim() || null
    }

    if (duration !== undefined) {
      const parsedDuration = Number(duration)

      if (
        !Number.isInteger(parsedDuration) ||
        parsedDuration <= 0
      ) {
        return res.status(400).json({
          success: false,
          message: 'Duration must be a positive integer',
        })
      }

      quiz.duration = parsedDuration
    }

    if (passingMarks !== undefined) {
      const parsedPassingMarks = Number(passingMarks)

      if (
        !Number.isInteger(parsedPassingMarks) ||
        parsedPassingMarks < 0
      ) {
        return res.status(400).json({
          success: false,
          message: 'Invalid passing marks',
        })
      }

      quiz.passingMarks = parsedPassingMarks
    }

    if (moduleId !== undefined) {
      let parsedModuleId: number | null = null

      if (moduleId !== null) {
        parsedModuleId = Number(moduleId)

        if (
          !Number.isInteger(parsedModuleId) ||
          parsedModuleId <= 0
        ) {
          return res.status(400).json({
            success: false,
            message: 'Invalid module ID',
          })
        }
      }

      if (!(await validateModule(parsedModuleId, quiz.courseId))) {
        return res.status(400).json({
          success: false,
          message: 'Module does not belong to this course',
        })
      }

      quiz.moduleId = parsedModuleId
    }

    const updatedQuiz = await quizRepo().save(quiz)

    return res.status(200).json({
      success: true,
      message: 'Quiz updated successfully',
      data: updatedQuiz,
    })
  } catch (error) {
    console.error('Update quiz error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to update quiz',
    })
  }
}

// DELETE QUIZ
export const deleteQuiz = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const id = Number(req.params.id)

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid quiz ID',
      })
    }

    const quiz = await quizRepo().findOne({
      where: { id },
    })

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found',
      })
    }

    if (!(await canManageCourse(quiz.courseId, req))) {
      return res.status(403).json({
        success: false,
        message: 'You cannot delete this quiz',
      })
    }

    await quizRepo().remove(quiz)

    return res.status(200).json({
      success: true,
      message: 'Quiz deleted successfully',
    })
  } catch (error) {
    console.error('Delete quiz error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to delete quiz',
    })
  }
}

// PUBLISH / UNPUBLISH QUIZ
export const updateQuizStatus = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const id = Number(req.params.id)
    const { status } = req.body

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid quiz ID',
      })
    }

    if (!Object.values(QuizStatus).includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be DRAFT or PUBLISHED',
      })
    }

    const quiz = await quizRepo().findOne({
      where: { id },
    })

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found',
      })
    }

    if (!(await canManageCourse(quiz.courseId, req))) {
      return res.status(403).json({
        success: false,
        message: 'You cannot manage this quiz',
      })
    }

    if (status === QuizStatus.PUBLISHED) {
      const totalMarks = await updateTotalMarks(id)

      if (totalMarks <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Add at least one question before publishing the quiz',
        })
      }

      if (quiz.passingMarks > totalMarks) {
        return res.status(400).json({
          success: false,
          message: 'Passing marks cannot exceed total marks',
        })
      }
    }

    quiz.status = status

    const updatedQuiz = await quizRepo().save(quiz)

    return res.status(200).json({
      success: true,
      message: `Quiz ${status.toLowerCase()} successfully`,
      data: updatedQuiz,
    })
  } catch (error) {
    console.error('Update quiz status error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to update quiz status',
    })
  }
}
