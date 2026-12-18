
import { Response } from 'express'
import { AppDataSource } from '../config/database'
import { Course, CourseStatus } from '../entities/Course'
import { User, UserRole } from '../entities/User'
import { Enrollment, EnrollmentStatus } from '../entities/Enrollment'
import { Lesson } from '../entities/Lesson'
import { LessonProgress } from '../entities/LessonProgress'
import { AuthRequest } from '../middleware/authMiddleware'

const courseRepo = () => AppDataSource.getRepository(Course)
const enrollmentRepo = () => AppDataSource.getRepository(Enrollment)
const lessonRepo = () => AppDataSource.getRepository(Lesson)
const progressRepo = () => AppDataSource.getRepository(LessonProgress)
const userRepo = () => AppDataSource.getRepository(User)

const isStudent = (req: AuthRequest) =>
  req.user?.role === UserRole.STUDENT

const getActiveEnrollment = (
  studentId: number,
  courseId: number
) =>
  enrollmentRepo().findOne({
    where: {
      studentId,
      courseId,
      status: EnrollmentStatus.ACTIVE,
    },
  })

// 1. BROWSE PUBLISHED COURSES
export const getPublishedCourses = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const courses = await courseRepo()
      .createQueryBuilder('course')
      .leftJoin('course.faculty', 'faculty')
      .addSelect([
        'faculty.id',
        'faculty.fullName',
      ])
      .where('course.status = :status', {
        status: CourseStatus.PUBLISHED,
      })
      .orderBy('course.createdAt', 'DESC')
      .getMany()

    return res.json({
      success: true,
      count: courses.length,
      data: courses,
    })
  } catch (error) {
    console.error('Published courses error:', error)
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch published courses',
    })
  }
}

// 2. ENROLL IN COURSE
export const enrollInCourse = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const courseId = Number(req.params.courseId)
    const studentId = req.user!.id

    if (!Number.isInteger(courseId) || courseId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid course ID',
      })
    }

    const course = await courseRepo().findOne({
      where: {
        id: courseId,
        status: CourseStatus.PUBLISHED,
      },
    })

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Published course not found',
      })
    }

    const existing = await getActiveEnrollment(
      studentId,
      courseId
    )

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'Already enrolled in this course',
      })
    }

    const student = await userRepo().findOne({
      where: {
        id: studentId,
        role: UserRole.STUDENT,
        isActive: true,
      },
    })

    if (!student) {
      return res.status(403).json({
        success: false,
        message: 'Active student account required',
      })
    }

    const enrollment = enrollmentRepo().create({
      studentId,
      courseId,
      status: EnrollmentStatus.ACTIVE,
    })

    const saved = await enrollmentRepo().save(enrollment)

    return res.status(201).json({
      success: true,
      message: 'Course enrollment successful',
      data: saved,
    })
  } catch (error) {
    console.error('Enrollment error:', error)
    return res.status(500).json({
      success: false,
      message: 'Failed to enroll in course',
    })
  }
}

// 3. MY COURSES
export const getMyCourses = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const enrollments = await enrollmentRepo()
      .createQueryBuilder('enrollment')
      .innerJoinAndSelect('enrollment.course', 'course')
      .leftJoin('course.faculty', 'faculty')
      .addSelect([
        'faculty.id',
        'faculty.fullName',
      ])
      .where('enrollment.studentId = :studentId', {
        studentId: req.user!.id,
      })
      .orderBy('enrollment.enrolledAt', 'DESC')
      .getMany()

    const data = await Promise.all(
      enrollments.map(async (enrollment) => {
        const totalLessons = await lessonRepo().count({
          where: { courseId: enrollment.courseId },
        })

        const completedLessons = await progressRepo().count({
          where: {
            studentId: req.user!.id,
            courseId: enrollment.courseId,
            isCompleted: true,
          },
        })

        return {
          ...enrollment,
          totalLessons,
          completedLessons,
          progressPercentage: totalLessons > 0
            ? Math.round((completedLessons / totalLessons) * 100)
            : 0,
        }
      })
    )

    return res.json({
      success: true,
      count: data.length,
      data,
    })
  } catch (error) {
    console.error('My courses error:', error)
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch enrolled courses',
    })
  }
}

// 4. ACCESS COURSE CONTENT
export const getEnrolledCourseContent = async (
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

const enrollments = await enrollmentRepo().find({
  where: {
    studentId: req.user!.id,
    courseId,
  },
})

const enrollment = enrollments.find(
  (item) =>
    item.status === EnrollmentStatus.ACTIVE ||
    item.status === EnrollmentStatus.COMPLETED
)

if (!enrollment) {
  return res.status(403).json({
    success: false,
    message: 'Active or completed enrollment required to access lessons',
  })
}

    const course = await courseRepo().findOne({
      where: {
        id: courseId,
        status: CourseStatus.PUBLISHED,
      },
      relations: {
        modules: {
          lessons: true,
        },
      },
      order: {
        modules: {
          sequenceNumber: 'ASC',
        },
      },
    })

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Published course not found',
      })
    }

    const progress = await progressRepo().find({
      where: {
        studentId: req.user!.id,
        courseId,
        isCompleted: true,
      },
      select: {
        lessonId: true,
      },
    })

    const completedIds = new Set(
      progress.map((item) => item.lessonId)
    )

    const modules = course.modules
      .sort((a, b) => a.sequenceNumber - b.sequenceNumber)
      .map((module) => ({
        ...module,
        lessons: module.lessons
          .sort((a, b) => a.sequenceNumber - b.sequenceNumber)
          .map((lesson) => ({
            ...lesson,
            isCompleted: completedIds.has(lesson.id),
          })),
      }))

    return res.json({
      success: true,
      data: {
        id: course.id,
        title: course.title,
        courseCode: course.courseCode,
        description: course.description,
        modules,
      },
    })
  } catch (error) {
    console.error('Course content error:', error)
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch course content',
    })
  }
}

// 5. MARK LESSON COMPLETE
export const markLessonCompleted = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const lessonId = Number(req.params.lessonId)

    if (!Number.isInteger(lessonId) || lessonId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid lesson ID',
      })
    }

    const lesson = await lessonRepo().findOne({
      where: { id: lessonId },
    })

    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found',
      })
    }

    const studentId = req.user!.id

    const enrollments = await enrollmentRepo().find({
  where: {
    studentId,
    courseId: lesson.courseId,
  },
})

const enrollment = enrollments.find(
  (item) =>
    item.status === EnrollmentStatus.ACTIVE ||
    item.status === EnrollmentStatus.COMPLETED
)

if (!enrollment) {
  return res.status(403).json({
    success: false,
    message: 'Active or completed course enrollment required',
  })
}

    let progress = await progressRepo().findOne({
      where: {
        studentId,
        lessonId,
      },
    })

    if (!progress) {
      progress = progressRepo().create({
        studentId,
        courseId: lesson.courseId,
        lessonId,
        isCompleted: true,
        completedAt: new Date(),
      })
    } else {
      progress.isCompleted = true
      progress.completedAt = new Date()
    }

    await progressRepo().save(progress)

    const totalLessons = await lessonRepo().count({
      where: { courseId: lesson.courseId },
    })

    const completedLessons = await progressRepo().count({
      where: {
        studentId,
        courseId: lesson.courseId,
        isCompleted: true,
      },
    })

    const progressPercentage = totalLessons > 0
      ? Math.round((completedLessons / totalLessons) * 100)
      : 0

    if (totalLessons > 0 && completedLessons >= totalLessons) {
  enrollment.status = EnrollmentStatus.COMPLETED
} else {
  enrollment.status = EnrollmentStatus.ACTIVE
}

await enrollmentRepo().save(enrollment)

    return res.json({
      success: true,
      message: 'Lesson marked as completed',
      data: {
        lessonId,
        isCompleted: true,
        completedAt: progress.completedAt,
        totalLessons,
        completedLessons,
        progressPercentage,
        enrollmentStatus: enrollment.status,
      },
    })
  } catch (error) {
    console.error('Mark lesson completed error:', error)
    return res.status(500).json({
      success: false,
      message: 'Failed to update lesson progress',
    })
  }
}

// 6. GET COURSE PROGRESS
export const getCourseProgress = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const courseId = Number(req.params.courseId)
    const studentId = req.user!.id

    if (!Number.isInteger(courseId) || courseId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid course ID',
      })
    }

    const enrollment = await getActiveEnrollment(
      studentId,
      courseId
    )

    const completedEnrollment = await enrollmentRepo().findOne({
      where: {
        studentId,
        courseId,
        status: EnrollmentStatus.COMPLETED,
      },
    })

    if (!enrollment && !completedEnrollment) {
      return res.status(403).json({
        success: false,
        message: 'Course enrollment required',
      })
    }

    const totalLessons = await lessonRepo().count({
      where: { courseId },
    })

    const completedLessons = await progressRepo().count({
      where: {
        studentId,
        courseId,
        isCompleted: true,
      },
    })

    const lessons = await lessonRepo().find({
      where: { courseId },
      order: {
        sequenceNumber: 'ASC',
      },
    })

    const progressRecords = await progressRepo().find({
      where: {
        studentId,
        courseId,
        isCompleted: true,
      },
    })

    const completedIds = new Set(
      progressRecords.map((item) => item.lessonId)
    )

    return res.json({
      success: true,
      data: {
        courseId,
        totalLessons,
        completedLessons,
        pendingLessons: totalLessons - completedLessons,
        progressPercentage: totalLessons > 0
          ? Math.round((completedLessons / totalLessons) * 100)
          : 0,
        lessons: lessons.map((lesson) => ({
          id: lesson.id,
          title: lesson.title,
          isCompleted: completedIds.has(lesson.id),
        })),
      },
    })
  } catch (error) {
    console.error('Course progress error:', error)
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch course progress',
    })
  }
}
