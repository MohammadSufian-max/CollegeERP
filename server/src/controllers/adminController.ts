
import { Request, Response } from 'express';

import { AuthRequest } from '../middleware/authMiddleware';
import { AttendanceStatus } from '../entities/Attendance';
import { parseId } from '../utils/parseId';
import { AppDataSource } from '../config/database';
import { Course } from '../entities/Course';
import { User, UserRole } from '../entities/User';
import {
  Enrollment,
  EnrollmentStatus,
} from '../entities/Enrollment';
import { Lesson } from '../entities/Lesson';
import { LessonProgress } from '../entities/LessonProgress';
import {
  AdminServiceError,
  createUserService,
  getAllUsersService,
  getUserByIdService,
  updateFacultyProfileService,
  updateStudentAcademicDetailsService,
  updateStudentProfileService,
  updateUserStatusService,
} from '../services/adminService';

import {
  AttendanceServiceError,
  correctHistoricalAttendanceService,
} from '../services/attendanceService';

// COMMON ADMIN ERROR HANDLER
const handleAdminError = (
  error: unknown,
  res: Response,
  fallbackMessage: string
) => {
  if (
    error instanceof AdminServiceError ||
    error instanceof AttendanceServiceError
  ) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
  }

  console.error(fallbackMessage, error);

  return res.status(500).json({
    success: false,
    message: fallbackMessage,
  });
};

// CREATE FACULTY OR STUDENT
export const createUser = async (
  req: Request,
  res: Response
) => {
  try {
    const user = await createUserService(req.body);

    return res.status(201).json({
      success: true,
      message: `${user.role} account created successfully`,
      user,
    });
  } catch (error) {
    return handleAdminError(
      error,
      res,
      'Internal server error'
    );
  }
};

// GET ALL USERS
export const getAllUsers = async (
  req: Request,
  res: Response
) => {
  try {
    const role = req.query.role as string | undefined;

    const courseId =
      req.query.courseId !== undefined
        ? Number(req.query.courseId)
        : undefined;

    const users = await getAllUsersService(role, courseId);

    return res.status(200).json({
      success: true,
      count: users.length,
      users,
    });
  } catch (error) {
    return handleAdminError(
      error,
      res,
      'Internal server error'
    );
  }
};

// GET USER BY ID
export const getUserById = async (
  req: Request,
  res: Response
) => {
  try {
    const id = parseId(req.params.id);

    const user = await getUserByIdService(id);

    return res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    return handleAdminError(
      error,
      res,
      'Internal server error'
    );
  }
};

// UPDATE STUDENT ACADEMIC DETAILS
export const updateStudentAcademicDetails = async (
  req: Request,
  res: Response
) => {
  try {
    const id = parseId(req.params.id);

    const student = await updateStudentAcademicDetailsService(
      id,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: 'Student academic details updated successfully',
      student,
    });
  } catch (error) {
    return handleAdminError(
      error,
      res,
      'Failed to update student academic details'
    );
  }
};

// UPDATE COMPLETE STUDENT PROFILE
export const updateStudentProfile = async (
  req: Request,
  res: Response
) => {
  try {
    const id = parseId(req.params.id);

    const student = await updateStudentProfileService(
      id,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: 'Student profile updated successfully',
      student,
    });
  } catch (error) {
    return handleAdminError(
      error,
      res,
      'Failed to update student profile'
    );
  }
};

// ACTIVATE OR DEACTIVATE USER
export const updateUserStatus = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const id = parseId(req.params.id);

    const user = await updateUserStatusService(
      id,
      req.body.isActive,
      req.user!.id
    );

    return res.status(200).json({
      success: true,
      message: `User ${
        user.isActive ? 'activated' : 'deactivated'
      } successfully`,
      user,
    });
  } catch (error) {
    return handleAdminError(
      error,
      res,
      'Internal server error'
    );
  }
};

// ADMIN: CORRECT HISTORICAL ATTENDANCE
export const correctHistoricalAttendance = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const attendanceId = parseId(req.params.id);

    const { status, reason } = req.body;

    const attendance = await correctHistoricalAttendanceService(
      attendanceId,
      req.user!.id,
      status as AttendanceStatus,
      reason
    );

    return res.status(200).json({
      success: true,
      message: 'Historical attendance corrected successfully.',
      attendance,
    });
  } catch (error) {
    return handleAdminError(
      error,
      res,
      'Failed to correct historical attendance.'
    );
  }
};

// UPDATE FACULTY PROFILE
export const updateFacultyProfile = async (
  req: Request,
  res: Response
) => {
  try {
    const id = parseId(req.params.id);

    const faculty = await updateFacultyProfileService(
      id,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: 'Faculty profile updated successfully',
      faculty,
    });
  } catch (error) {
    return handleAdminError(
      error,
      res,
      'Failed to update faculty profile'
    );
  }
};



// ADMIN: GET STUDENT COURSE LESSON PROGRESS
export const getStudentCourseProgress = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const courseId = Number(req.params.courseId);
    const studentId = Number(req.params.studentId);

    if (
      !Number.isInteger(courseId) ||
      courseId <= 0 ||
      !Number.isInteger(studentId) ||
      studentId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid course ID or student ID',
      });
    }

    const courseRepo = AppDataSource.getRepository(Course);
    const userRepo = AppDataSource.getRepository(User);
    const enrollmentRepo = AppDataSource.getRepository(Enrollment);
    const lessonRepo = AppDataSource.getRepository(Lesson);
    const progressRepo = AppDataSource.getRepository(LessonProgress);

    const [course, student] = await Promise.all([
      courseRepo.findOne({
        where: { id: courseId },
      }),
      userRepo.findOne({
        where: {
          id: studentId,
          role: UserRole.STUDENT,
        },
        relations: {
          department: true,
        },
      }),
    ]);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found',
      });
    }

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found',
      });
    }

    const enrollments = await enrollmentRepo.find({
      where: {
        studentId,
        courseId,
      },
    });

    const enrollment = enrollments.find(
      (item) =>
        item.status === EnrollmentStatus.ACTIVE ||
        item.status === EnrollmentStatus.COMPLETED
    );

    if (!enrollment) {
      return res.status(404).json({
        success: false,
        message: 'Student is not enrolled in this course',
      });
    }

    const lessons = await lessonRepo.find({
      where: { courseId },
      order: {
        sequenceNumber: 'ASC',
      },
    });

    const progressRecords = await progressRepo.find({
      where: {
        studentId,
        courseId,
        isCompleted: true,
      },
    });

    const completedIds = new Set(
      progressRecords.map((item) => item.lessonId)
    );

    const totalLessons = lessons.length;
    const completedLessons = lessons.filter(
      (lesson) => completedIds.has(lesson.id)
    ).length;

    const pendingLessons = totalLessons - completedLessons;

    const progressPercentage =
      totalLessons > 0
        ? Math.round((completedLessons / totalLessons) * 100)
        : 0;

    return res.status(200).json({
      success: true,
      data: {
        courseId,
        student: {
          id: student.id,
          fullName: student.fullName,
          email: student.email,
        },
        course: {
          id: course.id,
          title: course.title,
          courseCode: course.courseCode,
        },
        totalLessons,
        completedLessons,
        pendingLessons,
        progressPercentage,
        lessons: lessons.map((lesson) => ({
          id: lesson.id,
          title: lesson.title,
          isCompleted: completedIds.has(lesson.id),
        })),
      },
    });
  } catch (error) {
    console.error('Admin student course progress error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch student course progress',
    });
  }
};
