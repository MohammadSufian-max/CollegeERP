
import { Request, Response } from 'express'
import { AppDataSource } from '../config/database'
import { Course, CourseLevel, CourseStatus } from '../entities/Course'
import { User, UserRole } from '../entities/User'
import { AuthRequest } from '../middleware/authMiddleware'

const courseRepository = () => AppDataSource.getRepository(Course)
const userRepository = () => AppDataSource.getRepository(User)

const getCourseAccess = (req: AuthRequest) => {
  const user = req.user!

  return user.role === UserRole.ADMIN
    ? {}
    : { facultyId: user.id }
}

// CREATE COURSE
export const createCourse = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const {
      title,
      courseCode,
      description,
      thumbnail,
      category,
      level,
      facultyId,
      duration,
    } = req.body

    if (!title?.trim() || !courseCode?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Course title and course code are required',
      })
    }

    let assignedFacultyId = req.user!.id

    if (req.user!.role === UserRole.ADMIN) {
      const parsedFacultyId = Number(facultyId)

      if (!Number.isInteger(parsedFacultyId) || parsedFacultyId <= 0) {
        return res.status(400).json({
          success: false,
          message: 'A valid facultyId is required',
        })
      }

      assignedFacultyId = parsedFacultyId
    }

    const faculty = await userRepository().findOne({
      where: {
        id: assignedFacultyId,
        role: UserRole.FACULTY,
        isActive: true,
      },
    })

    if (!faculty) {
      return res.status(404).json({
        success: false,
        message: 'Active faculty member not found',
      })
    }

    const normalizedLevel = level || CourseLevel.BEGINNER

    if (!Object.values(CourseLevel).includes(normalizedLevel)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid course level',
      })
    }

    const existingCourse = await courseRepository().findOne({
      where: { courseCode: courseCode.trim() },
    })

    if (existingCourse) {
      return res.status(409).json({
        success: false,
        message: 'Course code already exists',
      })
    }

    const course = courseRepository().create({
      title: title.trim(),
      courseCode: courseCode.trim(),
      description: description?.trim() || null,
      thumbnail: thumbnail?.trim() || null,
      category: category?.trim() || null,
      level: normalizedLevel,
      facultyId: assignedFacultyId,
      duration: Math.max(0, Number(duration) || 0),
      status: CourseStatus.DRAFT,
    })

    const savedCourse = await courseRepository().save(course)

    return res.status(201).json({
      success: true,
      message: 'Course created successfully',
      data: savedCourse,
    })
  } catch (error) {
    console.error('Create course error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to create course',
    })
  }
}


export const getAllCourses = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const query = courseRepository()
      .createQueryBuilder('course')
      .leftJoin('course.faculty', 'faculty')
      .addSelect([
        'faculty.id',
        'faculty.fullName',
        'faculty.email',
      ])
      .orderBy('course.createdAt', 'DESC')

    if (req.user!.role === UserRole.FACULTY) {
      query.where('course.facultyId = :facultyId', {
        facultyId: req.user!.id,
      })
    }

    const courses = await query.getMany()

    return res.status(200).json({
      success: true,
      count: courses.length,
      data: courses,
    })
  } catch (error) {
    console.error('Get courses error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch courses',
    })
  }
}



export const getCourseById = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const id = Number(req.params.id)

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid course ID',
      })
    }

    const query = courseRepository()
      .createQueryBuilder('course')
      .leftJoin('course.faculty', 'faculty')
      .addSelect([
        'faculty.id',
        'faculty.fullName',
        'faculty.email',
      ])
      .leftJoinAndSelect('course.modules', 'modules')
      .leftJoinAndSelect('modules.lessons', 'lessons')
      .where('course.id = :id', { id })
      .orderBy('modules.sequenceNumber', 'ASC')
      .addOrderBy('lessons.sequenceNumber', 'ASC')

    if (req.user!.role === UserRole.FACULTY) {
      query.andWhere('course.facultyId = :facultyId', {
        facultyId: req.user!.id,
      })
    }

    const course = await query.getOne()

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found',
      })
    }

    return res.status(200).json({
      success: true,
      data: course,
    })
  } catch (error) {
    console.error('Get course error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch course',
    })
  }
}


// UPDATE COURSE
export const updateCourse = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const id = Number(req.params.id)

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid course ID',
      })
    }

    const course = await courseRepository().findOne({
      where: {
        id,
        ...getCourseAccess(req),
      },
    })

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found or access denied',
      })
    }

    const {
      title,
      courseCode,
      description,
      thumbnail,
      category,
      level,
      duration,
      facultyId,
    } = req.body

    if (title !== undefined) {
      if (typeof title !== 'string' || !title.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Invalid course title',
        })
      }
      course.title = title.trim()
    }

    if (courseCode !== undefined) {
      if (typeof courseCode !== 'string' || !courseCode.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Invalid course code',
        })
      }

      const duplicate = await courseRepository().findOne({
        where: { courseCode: courseCode.trim() },
      })

      if (duplicate && duplicate.id !== id) {
        return res.status(409).json({
          success: false,
          message: 'Course code already exists',
        })
      }

      course.courseCode = courseCode.trim()
    }

    if (description !== undefined) course.description = description
    if (thumbnail !== undefined) course.thumbnail = thumbnail
    if (category !== undefined) course.category = category

    if (level !== undefined) {
      if (!Object.values(CourseLevel).includes(level)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid course level',
        })
      }
      course.level = level
    }

    if (duration !== undefined) {
      const parsedDuration = Number(duration)

      if (!Number.isInteger(parsedDuration) || parsedDuration < 0) {
        return res.status(400).json({
          success: false,
          message: 'Duration must be a non-negative integer',
        })
      }

      course.duration = parsedDuration
    }

    // Only Admin can reassign course ownership.
    if (facultyId !== undefined && req.user!.role === UserRole.ADMIN) {
      const parsedFacultyId = Number(facultyId)

      const faculty = await userRepository().findOne({
        where: {
          id: parsedFacultyId,
          role: UserRole.FACULTY,
          isActive: true,
        },
      })

      if (!faculty) {
        return res.status(404).json({
          success: false,
          message: 'Active faculty member not found',
        })
      }

      course.facultyId = parsedFacultyId
    }

    const updatedCourse = await courseRepository().save(course)

    return res.status(200).json({
      success: true,
      message: 'Course updated successfully',
      data: updatedCourse,
    })
  } catch (error) {
    console.error('Update course error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to update course',
    })
  }
}

// DELETE COURSE
export const deleteCourse = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const id = Number(req.params.id)

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid course ID',
      })
    }

    const course = await courseRepository().findOne({
      where: {
        id,
        ...getCourseAccess(req),
      },
    })

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found or access denied',
      })
    }

    await courseRepository().remove(course)

    return res.status(200).json({
      success: true,
      message: 'Course deleted successfully',
    })
  } catch (error) {
    console.error('Delete course error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to delete course',
    })
  }
}

// PUBLISH / UNPUBLISH COURSE
export const updateCourseStatus = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const id = Number(req.params.id)
    const { status } = req.body

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid course ID',
      })
    }

    if (!Object.values(CourseStatus).includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be DRAFT or PUBLISHED',
      })
    }

    const course = await courseRepository().findOne({
      where: {
        id,
        ...getCourseAccess(req),
      },
    })

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found or access denied',
      })
    }

    course.status = status

    const updatedCourse = await courseRepository().save(course)

    return res.status(200).json({
      success: true,
      message: `Course ${status.toLowerCase()} successfully`,
      data: updatedCourse,
    })
  } catch (error) {
    console.error('Update course status error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to update course status',
    })
  }
}
