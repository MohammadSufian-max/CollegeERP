
import { Response } from 'express'
import { AppDataSource } from '../config/database'
import { Quiz } from '../entities/Quiz'
import {
  Question,
  QuestionType,
} from '../entities/Question'
import { Course } from '../entities/Course'
import { UserRole } from '../entities/User'
import { AuthRequest } from '../middleware/authMiddleware'

const quizRepo = () => AppDataSource.getRepository(Quiz)
const questionRepo = () => AppDataSource.getRepository(Question)
const courseRepo = () => AppDataSource.getRepository(Course)

// CHECK QUIZ OWNERSHIP
const canManageQuiz = async (
  quizId: number,
  req: AuthRequest
) => {
  const quiz = await quizRepo().findOne({
    where: { id: quizId },
  })

  if (!quiz) return false

  const course = await courseRepo().findOne({
    where: { id: quiz.courseId },
  })

  if (!course) return false

  return (
    req.user!.role === UserRole.ADMIN ||
    course.facultyId === req.user!.id
  )
}

// RECALCULATE QUIZ TOTAL MARKS
const recalculateTotalMarks = async (quizId: number) => {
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

// VALIDATE QUESTION DATA
const validateQuestionData = (
  questionType: QuestionType,
  correctAnswer: string,
  optionA: string | null,
  optionB: string | null,
  optionC: string | null,
  optionD: string | null
) => {
  if (questionType === QuestionType.MCQ) {
    if (!optionA?.trim() || !optionB?.trim() ||
        !optionC?.trim() || !optionD?.trim()) {
      return 'All four options are required for MCQ'
    }

    if (!['A', 'B', 'C', 'D'].includes(correctAnswer)) {
      return 'Correct answer must be A, B, C or D'
    }
  } else if (questionType === QuestionType.TRUE_FALSE) {
    if (!['TRUE', 'FALSE'].includes(correctAnswer)) {
      return 'Correct answer must be TRUE or FALSE'
    }
  } else {
    return 'Invalid question type'
  }

  return null
}

// CREATE QUESTION
export const createQuestion = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const quizId = Number(req.params.quizId)

    const {
      question,
      questionType,
      optionA,
      optionB,
      optionC,
      optionD,
      correctAnswer,
      marks,
      sequenceNumber,
    } = req.body

    if (!Number.isInteger(quizId) || quizId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid quiz ID',
      })
    }

    if (!(await canManageQuiz(quizId, req))) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found or access denied',
      })
    }

    if (typeof question !== 'string' || !question.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Question text is required',
      })
    }

    if (!Object.values(QuestionType).includes(questionType)) {
      return res.status(400).json({
        success: false,
        message: 'Question type must be MCQ or TRUE_FALSE',
      })
    }

    const normalizedAnswer = String(correctAnswer || '')
      .trim()
      .toUpperCase()

    const normalizedOptions = {
      optionA: optionA?.trim() || null,
      optionB: optionB?.trim() || null,
      optionC: optionC?.trim() || null,
      optionD: optionD?.trim() || null,
    }

    const validationError = validateQuestionData(
      questionType,
      normalizedAnswer,
      normalizedOptions.optionA,
      normalizedOptions.optionB,
      normalizedOptions.optionC,
      normalizedOptions.optionD
    )

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      })
    }

    const parsedMarks = Number(marks)

    if (!Number.isInteger(parsedMarks) || parsedMarks <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Marks must be a positive integer',
      })
    }

    const sequence = sequenceNumber === undefined
      ? await questionRepo().count({ where: { quizId } }) + 1
      : Number(sequenceNumber)

    if (!Number.isInteger(sequence) || sequence < 1) {
      return res.status(400).json({
        success: false,
        message: 'Sequence number must be a positive integer',
      })
    }

    const duplicate = await questionRepo().findOne({
      where: { quizId, sequenceNumber: sequence },
    })

    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: 'Sequence number already exists in this quiz',
      })
    }

    const newQuestion = questionRepo().create({
      quizId,
      question: question.trim(),
      questionType,
      ...normalizedOptions,
      correctAnswer: normalizedAnswer,
      marks: parsedMarks,
      sequenceNumber: sequence,
    })

    const savedQuestion = await questionRepo().save(newQuestion)
    const totalMarks = await recalculateTotalMarks(quizId)

    return res.status(201).json({
      success: true,
      message: 'Question created successfully',
      data: savedQuestion,
      totalMarks,
    })
  } catch (error) {
    console.error('Create question error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to create question',
    })
  }
}

// GET QUESTIONS BY QUIZ
export const getQuizQuestions = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const quizId = Number(req.params.quizId)

    if (!Number.isInteger(quizId) || quizId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid quiz ID',
      })
    }

    if (!(await canManageQuiz(quizId, req))) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found or access denied',
      })
    }

    const questions = await questionRepo().find({
      where: { quizId },
      order: { sequenceNumber: 'ASC' },
    })

    return res.status(200).json({
      success: true,
      count: questions.length,
      data: questions,
    })
  } catch (error) {
    console.error('Get questions error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch questions',
    })
  }
}

// UPDATE QUESTION
export const updateQuestion = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const id = Number(req.params.id)

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid question ID',
      })
    }

    const item = await questionRepo().findOne({
      where: { id },
    })

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Question not found',
      })
    }

    if (!(await canManageQuiz(item.quizId, req))) {
      return res.status(403).json({
        success: false,
        message: 'You cannot manage this question',
      })
    }

    const {
      question,
      questionType,
      optionA,
      optionB,
      optionC,
      optionD,
      correctAnswer,
      marks,
      sequenceNumber,
    } = req.body

    if (question !== undefined) {
      if (typeof question !== 'string' || !question.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Invalid question text',
        })
      }
      item.question = question.trim()
    }

    const nextType = questionType ?? item.questionType

    if (!Object.values(QuestionType).includes(nextType)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid question type',
      })
    }

    const nextOptions = {
      optionA: optionA !== undefined ? optionA?.trim() || null : item.optionA,
      optionB: optionB !== undefined ? optionB?.trim() || null : item.optionB,
      optionC: optionC !== undefined ? optionC?.trim() || null : item.optionC,
      optionD: optionD !== undefined ? optionD?.trim() || null : item.optionD,
    }

    const nextAnswer = correctAnswer !== undefined
      ? String(correctAnswer).trim().toUpperCase()
      : item.correctAnswer

    const validationError = validateQuestionData(
      nextType,
      nextAnswer,
      nextOptions.optionA,
      nextOptions.optionB,
      nextOptions.optionC,
      nextOptions.optionD
    )

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      })
    }

    if (marks !== undefined) {
      const parsedMarks = Number(marks)

      if (!Number.isInteger(parsedMarks) || parsedMarks <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Marks must be a positive integer',
        })
      }

      item.marks = parsedMarks
    }

    if (sequenceNumber !== undefined) {
      const sequence = Number(sequenceNumber)

      if (!Number.isInteger(sequence) || sequence < 1) {
        return res.status(400).json({
          success: false,
          message: 'Invalid sequence number',
        })
      }

      const duplicate = await questionRepo().findOne({
        where: {
          quizId: item.quizId,
          sequenceNumber: sequence,
        },
      })

      if (duplicate && duplicate.id !== id) {
        return res.status(409).json({
          success: false,
          message: 'Sequence number already exists',
        })
      }

      item.sequenceNumber = sequence
    }

    item.questionType = nextType
    item.optionA = nextOptions.optionA
    item.optionB = nextOptions.optionB
    item.optionC = nextOptions.optionC
    item.optionD = nextOptions.optionD
    item.correctAnswer = nextAnswer

    const updatedQuestion = await questionRepo().save(item)
    const totalMarks = await recalculateTotalMarks(item.quizId)

    return res.status(200).json({
      success: true,
      message: 'Question updated successfully',
      data: updatedQuestion,
      totalMarks,
    })
  } catch (error) {
    console.error('Update question error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to update question',
    })
  }
}

// DELETE QUESTION
export const deleteQuestion = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const id = Number(req.params.id)

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid question ID',
      })
    }

    const item = await questionRepo().findOne({
      where: { id },
    })

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Question not found',
      })
    }

    if (!(await canManageQuiz(item.quizId, req))) {
      return res.status(403).json({
        success: false,
        message: 'You cannot delete this question',
      })
    }

    const quizId = item.quizId

    await questionRepo().remove(item)
    const totalMarks = await recalculateTotalMarks(quizId)

    return res.status(200).json({
      success: true,
      message: 'Question deleted successfully',
      totalMarks,
    })
  } catch (error) {
    console.error('Delete question error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to delete question',
    })
  }
}

// REORDER QUESTIONS
export const reorderQuestions = async (
  req: AuthRequest,
  res: Response
) => {
  const queryRunner = AppDataSource.createQueryRunner()

  try {
    const quizId = Number(req.params.quizId)
    const { questionIds } = req.body

    if (!Number.isInteger(quizId) || quizId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid quiz ID',
      })
    }

    if (!(await canManageQuiz(quizId, req))) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found or access denied',
      })
    }

    if (
      !Array.isArray(questionIds) ||
      questionIds.some((id) => !Number.isInteger(id) || id <= 0) ||
      new Set(questionIds).size !== questionIds.length
    ) {
      return res.status(400).json({
        success: false,
        message: 'questionIds must contain unique positive integer IDs',
      })
    }

    const questions = await questionRepo().find({
      where: { quizId },
    })

    if (
      questions.length !== questionIds.length ||
      !questions.every((item) => questionIds.includes(item.id))
    ) {
      return res.status(400).json({
        success: false,
        message: 'Provide every question ID belonging to this quiz exactly once',
      })
    }

    await queryRunner.connect()
    await queryRunner.startTransaction()

    for (let index = 0; index < questionIds.length; index++) {
      await queryRunner.manager.update(
        Question,
        { id: questionIds[index], quizId },
        { sequenceNumber: -(index + 1) }
      )
    }

    for (let index = 0; index < questionIds.length; index++) {
      await queryRunner.manager.update(
        Question,
        { id: questionIds[index], quizId },
        { sequenceNumber: index + 1 }
      )
    }

    await queryRunner.commitTransaction()

    return res.status(200).json({
      success: true,
      message: 'Questions reordered successfully',
    })
  } catch (error) {
    if (queryRunner.isTransactionActive) {
      await queryRunner.rollbackTransaction()
    }

    console.error('Reorder questions error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to reorder questions',
    })
  } finally {
    if (!queryRunner.isReleased) {
      await queryRunner.release()
    }
  }
}
