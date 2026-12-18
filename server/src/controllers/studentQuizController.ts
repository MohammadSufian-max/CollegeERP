
import { Response } from 'express'
import { In } from 'typeorm'

import { AppDataSource } from '../config/database'
import { AuthRequest } from '../middleware/authMiddleware'

import { Quiz, QuizStatus } from '../entities/Quiz'
import { Course, CourseStatus } from '../entities/Course'
import { Enrollment, EnrollmentStatus } from '../entities/Enrollment'
import { QuizAttempt, AttemptStatus, AttemptResult } from '../entities/QuizAttempt'
import { QuizAnswer } from '../entities/QuizAnswer'
import { Question, QuestionType } from '../entities/Question'
import { UserRole } from '../entities/User'



const quizRepo = () => AppDataSource.getRepository(Quiz)
const courseRepo = () => AppDataSource.getRepository(Course)
const enrollmentRepo = () => AppDataSource.getRepository(Enrollment)
const questionRepo = () => AppDataSource.getRepository(Question)
const attemptRepo = () => AppDataSource.getRepository(QuizAttempt)

const validateId = (value: string | string[]) => {
  if (typeof value !== 'string') return null

  const id = Number(value)

  return Number.isInteger(id) && id > 0 ? id : null
}

const getStudentEnrollment = async (
  studentId: number,
  courseId: number
) => {
  return enrollmentRepo().findOne({
    where: {
      studentId,
      courseId,
      status: In([
        EnrollmentStatus.ACTIVE,
        EnrollmentStatus.COMPLETED,
      ]),
    },
  })
}

// 1. STUDENT: GET PUBLISHED QUIZZES
export const getStudentQuizzes = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    if (req.user!.role !== UserRole.STUDENT) {
      return res.status(403).json({
        success: false,
        message: 'Only students can access this resource',
      })
    }

    const studentId = req.user!.id

    const quizzes = await quizRepo()
      .createQueryBuilder('quiz')
      .innerJoin(
        Course,
        'course',
        'course.id = quiz.courseId'
      )
      .innerJoin(
        Enrollment,
        'enrollment',
        'enrollment.courseId = course.id'
      )
      .where('enrollment.studentId = :studentId', { studentId })
      .andWhere('enrollment.status IN (:...statuses)', {
        statuses: [
          EnrollmentStatus.ACTIVE,
          EnrollmentStatus.COMPLETED,
        ],
      })
      .andWhere('course.status = :courseStatus', {
        courseStatus: CourseStatus.PUBLISHED,
      })
      .andWhere('quiz.status = :quizStatus', {
        quizStatus: QuizStatus.PUBLISHED,
      })
      .orderBy('quiz.createdAt', 'DESC')
      .getMany()

    return res.status(200).json({
      success: true,
      count: quizzes.length,
      data: quizzes,
    })
  } catch (error) {
    console.error('Get student quizzes error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch quizzes',
    })
  }
}

// 2. STUDENT: GET QUIZ DETAILS AND QUESTIONS
export const getStudentQuizById = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    if (req.user!.role !== UserRole.STUDENT) {
      return res.status(403).json({
        success: false,
        message: 'Only students can access this resource',
      })
    }

    const quizId = validateId(req.params.quizId)

    if (!quizId) {
      return res.status(400).json({
        success: false,
        message: 'Invalid quiz ID',
      })
    }

    const quiz = await quizRepo().findOne({
      where: {
        id: quizId,
        status: QuizStatus.PUBLISHED,
      },
    })

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Published quiz not found',
      })
    }

    const course = await courseRepo().findOne({
      where: {
        id: quiz.courseId,
        status: CourseStatus.PUBLISHED,
      },
    })

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Published course not found',
      })
    }

    const enrollment = await getStudentEnrollment(
      req.user!.id,
      quiz.courseId
    )

    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: 'You are not enrolled in this course',
      })
    }

    // Explicitly select fields. Never expose correctAnswer here.
    const questions = await questionRepo()
      .createQueryBuilder('question')
      .select([
        'question.id',
        'question.quizId',
        'question.question',
        'question.questionType',
        'question.optionA',
        'question.optionB',
        'question.optionC',
        'question.optionD',
        'question.marks',
        'question.sequenceNumber',
      ])
      .where('question.quizId = :quizId', { quizId })
      .orderBy('question.sequenceNumber', 'ASC')
      .getMany()

    return res.status(200).json({
      success: true,
      data: {
        id: quiz.id,
        courseId: quiz.courseId,
        moduleId: quiz.moduleId,
        title: quiz.title,
        description: quiz.description,
        duration: quiz.duration,
        totalMarks: quiz.totalMarks,
        passingMarks: quiz.passingMarks,
        questions,
      },
    })
  } catch (error) {
    console.error('Get student quiz error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch quiz details',
    })
  }
}

// 3. STUDENT: START QUIZ ATTEMPT
export const startQuizAttempt = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    if (req.user!.role !== UserRole.STUDENT) {
      return res.status(403).json({
        success: false,
        message: 'Only students can start quiz attempts',
      })
    }

    const quizId = validateId(req.params.quizId)

    if (!quizId) {
      return res.status(400).json({
        success: false,
        message: 'Invalid quiz ID',
      })
    }

    const studentId = req.user!.id

    const quiz = await quizRepo().findOne({
      where: {
        id: quizId,
        status: QuizStatus.PUBLISHED,
      },
    })

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Published quiz not found',
      })
    }

    const course = await courseRepo().findOne({
      where: {
        id: quiz.courseId,
        status: CourseStatus.PUBLISHED,
      },
    })

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Published course not found',
      })
    }

    const enrollment = await getStudentEnrollment(
      studentId,
      quiz.courseId
    )

    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: 'You are not enrolled in this course',
      })
    }

    const questions = await questionRepo().count({
      where: { quizId },
    })

    if (questions === 0) {
      return res.status(400).json({
        success: false,
        message: 'This quiz has no questions',
      })
    }

    // Resume an existing in-progress attempt instead of
    // creating multiple simultaneous attempts.
    const existingAttempt = await attemptRepo().findOne({
      where: {
        studentId,
        quizId,
        status: AttemptStatus.IN_PROGRESS,
      },
      order: {
        startedAt: 'DESC',
      },
    })

    if (existingAttempt) {
      const expiresAt = new Date(
        existingAttempt.startedAt.getTime() +
        quiz.duration * 60 * 1000
      )

      return res.status(200).json({
        success: true,
        message: 'Existing quiz attempt resumed',
        data: {
          attemptId: existingAttempt.id,
          quizId,
          startedAt: existingAttempt.startedAt,
          expiresAt,
          duration: quiz.duration,
          totalMarks: quiz.totalMarks,
          status: existingAttempt.status,
        },
      })
    }

    const startedAt = new Date()

    const attempt = attemptRepo().create({
      studentId,
      quizId,
      startedAt,
      submittedAt: null,
      totalMarks: quiz.totalMarks,
      obtainedMarks: 0,
      result: null,
      status: AttemptStatus.IN_PROGRESS,
    })

    const savedAttempt = await attemptRepo().save(attempt)

    const expiresAt = new Date(
      startedAt.getTime() + quiz.duration * 60 * 1000
    )

    return res.status(201).json({
      success: true,
      message: 'Quiz attempt started successfully',
      data: {
        attemptId: savedAttempt.id,
        quizId,
        startedAt,
        expiresAt,
        duration: quiz.duration,
        totalMarks: quiz.totalMarks,
        status: savedAttempt.status,
      },
    })
  } catch (error) {
    console.error('Start quiz attempt error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to start quiz attempt',
    })
  }
}



// 4. STUDENT: SAVE / UPDATE QUIZ ANSWERS
export const saveQuizAnswers = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    if (req.user!.role !== UserRole.STUDENT) {
      return res.status(403).json({
        success: false,
        message: 'Only students can save quiz answers',
      })
    }

    const attemptId = validateId(req.params.attemptId)

    if (!attemptId) {
      return res.status(400).json({
        success: false,
        message: 'Invalid attempt ID',
      })
    }

    const answers = req.body?.answers

    if (!Array.isArray(answers) || answers.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Answers must be a non-empty array',
      })
    }

    // Prevent duplicate question IDs in one request.
    const questionIds = answers.map((answer: any) =>
      Number(answer?.questionId)
    )

    if (
      questionIds.some(
        (id: number) => !Number.isInteger(id) || id <= 0
      ) ||
      new Set(questionIds).size !== questionIds.length
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or duplicate question IDs',
      })
    }

    const result = await AppDataSource.transaction(
      async (manager) => {
        const attempt = await manager
          .getRepository(QuizAttempt)
          .findOne({
            where: {
              id: attemptId,
              studentId: req.user!.id,
            },
          })

        if (!attempt) {
          return {
            status: 404,
            body: {
              success: false,
              message: 'Quiz attempt not found',
            },
          }
        }

        if (attempt.status !== AttemptStatus.IN_PROGRESS) {
          return {
            status: 400,
            body: {
              success: false,
              message: 'This quiz attempt is no longer active',
            },
          }
        }

        const quiz = await manager
          .getRepository(Quiz)
          .findOne({
            where: { id: attempt.quizId },
          })

        if (!quiz) {
          return {
            status: 404,
            body: {
              success: false,
              message: 'Quiz not found',
            },
          }
        }

        const expiresAt = new Date(
          attempt.startedAt.getTime() +
          quiz.duration * 60 * 1000
        )

        if (new Date() >= expiresAt) {
          return {
            status: 409,
            body: {
              success: false,
              message: 'Quiz time has expired. Submit your saved answers.',
              expiresAt,
            },
          }
        }

        const questionRepository =
          manager.getRepository(Question)

        const answerRepository =
          manager.getRepository(QuizAnswer)

        const questions = await questionRepository.find({
          where: {
            id: In(questionIds),
            quizId: attempt.quizId,
          },
        })

        if (questions.length !== questionIds.length) {
          return {
            status: 400,
            body: {
              success: false,
              message: 'One or more questions do not belong to this quiz',
            },
          }
        }

        const questionMap = new Map(
          questions.map((question) => [
            question.id,
            question,
          ])
        )

        const savedAnswers: QuizAnswer[] = []

        for (const item of answers) {
          const questionId = Number(item.questionId)
          const question = questionMap.get(questionId)

          const selectedAnswer =
            typeof item.selectedAnswer === 'string'
              ? item.selectedAnswer.trim().toUpperCase()
              : ''

          if (!selectedAnswer) {
            return {
              status: 400,
              body: {
                success: false,
                message: `Answer is required for question ${questionId}`,
              },
            }
          }

          if (question!.questionType === QuestionType.MCQ) {
            if (!['A', 'B', 'C', 'D'].includes(selectedAnswer)) {
              return {
                status: 400,
                body: {
                  success: false,
                  message: `Invalid MCQ answer for question ${questionId}`,
                },
              }
            }
          } else if (
            question!.questionType === QuestionType.TRUE_FALSE
          ) {
            if (!['TRUE', 'FALSE'].includes(selectedAnswer)) {
              return {
                status: 400,
                body: {
                  success: false,
                  message: `Invalid True/False answer for question ${questionId}`,
                },
              }
            }
          } else {
            return {
              status: 400,
              body: {
                success: false,
                message: `Unsupported question type for question ${questionId}`,
              },
            }
          }

          let existingAnswer = await answerRepository.findOne({
            where: {
              attemptId,
              questionId,
            },
          })

          if (!existingAnswer) {
            existingAnswer = answerRepository.create({
              attemptId,
              questionId,
              selectedAnswer,
              isCorrect: false,
              marksAwarded: 0,
            })
          } else {
            existingAnswer.selectedAnswer = selectedAnswer
            existingAnswer.isCorrect = false
            existingAnswer.marksAwarded = 0
          }

          savedAnswers.push(existingAnswer)
        }

        await answerRepository.save(savedAnswers)

        return {
          status: 200,
          body: {
            success: true,
            message: 'Answers saved successfully',
            data: {
              attemptId,
              savedCount: savedAnswers.length,
            },
          },
        }
      }
    )

    return res.status(result.status).json(result.body)
  } catch (error) {
    console.error('Save quiz answers error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to save quiz answers',
    })
  }
}



// 5. STUDENT: SUBMIT AND EVALUATE QUIZ
export const submitQuizAttempt = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    if (req.user!.role !== UserRole.STUDENT) {
      return res.status(403).json({
        success: false,
        message: 'Only students can submit quiz attempts',
      })
    }

    const attemptId = validateId(req.params.attemptId)

    if (!attemptId) {
      return res.status(400).json({
        success: false,
        message: 'Invalid attempt ID',
      })
    }

    const result = await AppDataSource.transaction(
      async (manager) => {
        const attemptRepository =
          manager.getRepository(QuizAttempt)

        // Lock this attempt during evaluation to prevent
        // simultaneous duplicate submissions.
        const attempt = await attemptRepository.findOne({
          where: {
            id: attemptId,
            studentId: req.user!.id,
          },
          lock: {
            mode: 'pessimistic_write',
          },
        })

        if (!attempt) {
          return {
            status: 404,
            body: {
              success: false,
              message: 'Quiz attempt not found',
            },
          }
        }

        // Idempotent response for an already evaluated attempt.
        if (attempt.status === AttemptStatus.EVALUATED) {
          return {
            status: 200,
            body: {
              success: true,
              message: 'Quiz has already been evaluated',
              data: {
                attemptId: attempt.id,
                totalMarks: attempt.totalMarks,
                obtainedMarks: attempt.obtainedMarks,
                result: attempt.result,
                status: attempt.status,
                submittedAt: attempt.submittedAt,
              },
            },
          }
        }

        if (attempt.status !== AttemptStatus.IN_PROGRESS) {
          return {
            status: 400,
            body: {
              success: false,
              message: 'This attempt cannot be submitted',
            },
          }
        }

        const quiz = await manager
          .getRepository(Quiz)
          .findOne({
            where: { id: attempt.quizId },
          })

        if (!quiz) {
          return {
            status: 404,
            body: {
              success: false,
              message: 'Quiz not found',
            },
          }
        }

        const questions = await manager
          .getRepository(Question)
          .find({
            where: { quizId: attempt.quizId },
            order: { sequenceNumber: 'ASC' },
          })

        if (questions.length === 0) {
          return {
            status: 400,
            body: {
              success: false,
              message: 'Quiz has no questions to evaluate',
            },
          }
        }

        const answerRepository =
          manager.getRepository(QuizAnswer)

        const answers = await answerRepository.find({
          where: { attemptId },
        })

        const answerMap = new Map(
          answers.map((answer) => [
            answer.questionId,
            answer,
          ])
        )

        let obtainedMarks = 0

        for (const question of questions) {
          const answer = answerMap.get(question.id)

          if (!answer) {
            continue
          }

          const selectedAnswer =
            answer.selectedAnswer.trim().toUpperCase()

          const correctAnswer =
            question.correctAnswer.trim().toUpperCase()

          const isCorrect =
            selectedAnswer === correctAnswer

          const marksAwarded = isCorrect
            ? question.marks
            : 0

          answer.isCorrect = isCorrect
          answer.marksAwarded = marksAwarded

          obtainedMarks += marksAwarded
        }

        // Save evaluated answer details.
        if (answers.length > 0) {
          await answerRepository.save(answers)
        }

        const totalMarks = questions.reduce(
          (total, question) => total + question.marks,
          0
        )

        attempt.totalMarks = totalMarks
        attempt.obtainedMarks = obtainedMarks
        attempt.result =
          obtainedMarks >= quiz.passingMarks
            ? AttemptResult.PASS
            : AttemptResult.FAIL

        attempt.submittedAt = new Date()
        attempt.status = AttemptStatus.EVALUATED

        await attemptRepository.save(attempt)

        return {
          status: 200,
          body: {
            success: true,
            message: 'Quiz submitted and evaluated successfully',
            data: {
              attemptId: attempt.id,
              quizId: attempt.quizId,
              totalMarks: attempt.totalMarks,
              obtainedMarks: attempt.obtainedMarks,
              passingMarks: quiz.passingMarks,
              result: attempt.result,
              status: attempt.status,
              submittedAt: attempt.submittedAt,
            },
          },
        }
      }
    )

    return res.status(result.status).json(result.body)
  } catch (error) {
    console.error('Submit quiz attempt error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to submit and evaluate quiz',
    })
  }
}


// 6. STUDENT: GET EVALUATED QUIZ RESULT
export const getQuizAttemptResult = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    if (req.user!.role !== UserRole.STUDENT) {
      return res.status(403).json({
        success: false,
        message: 'Only students can access quiz results',
      })
    }

    const attemptId = validateId(req.params.attemptId)

    if (!attemptId) {
      return res.status(400).json({
        success: false,
        message: 'Invalid attempt ID',
      })
    }

    const attempt = await attemptRepo().findOne({
      where: {
        id: attemptId,
        studentId: req.user!.id,
      },
    })

    if (!attempt) {
      return res.status(404).json({
        success: false,
        message: 'Quiz attempt not found',
      })
    }

    if (attempt.status !== AttemptStatus.EVALUATED) {
      return res.status(409).json({
        success: false,
        message: 'Quiz result is not available yet',
        status: attempt.status,
      })
    }

    const quiz = await quizRepo().findOne({
      where: { id: attempt.quizId },
    })

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found',
      })
    }

    const questions = await questionRepo().find({
      where: { quizId: attempt.quizId },
      order: { sequenceNumber: 'ASC' },
    })

    const answers = await AppDataSource
      .getRepository(QuizAnswer)
      .find({
        where: { attemptId },
      })

    const answerMap = new Map(
      answers.map((answer) => [
        answer.questionId,
        answer,
      ])
    )

    const evaluatedQuestions = questions.map((question) => {
      const answer = answerMap.get(question.id)

      return {
        questionId: question.id,
        question: question.question,
        questionType: question.questionType,
        optionA: question.optionA,
        optionB: question.optionB,
        optionC: question.optionC,
        optionD: question.optionD,
        marks: question.marks,
        sequenceNumber: question.sequenceNumber,
        selectedAnswer: answer?.selectedAnswer ?? null,
        correctAnswer: question.correctAnswer,
        isCorrect: answer?.isCorrect ?? false,
        marksAwarded: answer?.marksAwarded ?? 0,
      }
    })

    return res.status(200).json({
      success: true,
      data: {
        attemptId: attempt.id,
        quizId: quiz.id,
        quizTitle: quiz.title,
        startedAt: attempt.startedAt,
        submittedAt: attempt.submittedAt,
        totalMarks: attempt.totalMarks,
        passingMarks: quiz.passingMarks,
        obtainedMarks: attempt.obtainedMarks,
        result: attempt.result,
        status: attempt.status,
        questions: evaluatedQuestions,
      },
    })
  } catch (error) {
    console.error('Get quiz attempt result error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch quiz result',
    })
  }
}


// 7. STUDENT: GET PREVIOUS ATTEMPTS FOR A QUIZ
export const getQuizAttemptHistory = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    if (req.user!.role !== UserRole.STUDENT) {
      return res.status(403).json({
        success: false,
        message: 'Only students can access quiz attempts',
      })
    }

    const quizId = validateId(req.params.quizId)

    if (!quizId) {
      return res.status(400).json({
        success: false,
        message: 'Invalid quiz ID',
      })
    }

    const quiz = await quizRepo().findOne({
      where: { id: quizId },
    })

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found',
      })
    }

    // Verify that the student is enrolled in this quiz's course.
    const enrollment = await getStudentEnrollment(
      req.user!.id,
      quiz.courseId
    )

    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: 'You are not enrolled in this course',
      })
    }

    const attempts = await attemptRepo().find({
      where: {
        quizId,
        studentId: req.user!.id,
      },
      order: {
        startedAt: 'DESC',
      },
      select: {
        id: true,
        quizId: true,
        startedAt: true,
        submittedAt: true,
        totalMarks: true,
        obtainedMarks: true,
        result: true,
        status: true,
        createdAt: true,
      },
    })

    return res.status(200).json({
      success: true,
      count: attempts.length,
      data: {
        quizId: quiz.id,
        quizTitle: quiz.title,
        attempts,
      },
    })
  } catch (error) {
    console.error('Get quiz attempt history error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch quiz attempt history',
    })
  }
}
