
import { Request, Response } from 'express';
import {
  AttendanceServiceError,
  getLectureStudentsService,
  markLectureAttendanceService,
  getStudentAttendanceService,
  getStudentAttendanceSummaryService,
  correctHistoricalAttendanceService,
  getAdminStudentAttendanceSummaryService,
getAdminStudentAttendanceHistoryService,
  getAllAttendanceService
} from '../services/attendanceService';
import { parseId } from '../utils/parseId';
import { AttendanceStatus } from '../entities/Attendance';

const handleServiceError = (
  error: unknown,
  res: Response,
  fallbackMessage: string
) => {
  if (error instanceof AttendanceServiceError) {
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

// FACULTY: GET LECTURE STUDENTS
export const getLectureStudents = async (
  req: Request,
  res: Response
) => {
  try {
    const facultyId = Number((req as any).user?.id);
    const timetableId = parseId(req.params.timetableId);

    const result = await getLectureStudentsService(
      facultyId,
      timetableId
    );

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return handleServiceError(
      error,
      res,
      'Failed to fetch lecture students.'
    );
  }
};

// FACULTY: MARK OR UPDATE ATTENDANCE
export const markLectureAttendance = async (
  req: Request,
  res: Response
) => {
  try {
    const facultyId = Number((req as any).user?.id);
    const timetableId = parseId(req.params.timetableId);

    const { lectureDate, records } = req.body;

    const result = await markLectureAttendanceService(
      facultyId,
      timetableId,
      lectureDate,
      records
    );

    return res.status(200).json({
      success: true,
      message: 'Lecture attendance saved successfully.',
      ...result,
    });
  } catch (error) {
    return handleServiceError(
      error,
      res,
      'Failed to save attendance.'
    );
  }
};

// STUDENT: GET ATTENDANCE HISTORY
export const getStudentAttendance = async (
  req: Request,
  res: Response
) => {
  try {
    const studentId = Number((req as any).user?.id);

    const result = await getStudentAttendanceService(studentId);

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return handleServiceError(
      error,
      res,
      'Failed to fetch student attendance.'
    );
  }
};

// STUDENT: GET ATTENDANCE SUMMARY
export const getStudentAttendanceSummary = async (
  req: Request,
  res: Response
) => {
  try {
    const studentId = Number((req as any).user?.id);

    const result =
      await getStudentAttendanceSummaryService(studentId);

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return handleServiceError(
      error,
      res,
      'Failed to fetch attendance summary.'
    );
  }
};



// ADMIN: CORRECT HISTORICAL ATTENDANCE
export const correctHistoricalAttendance = async (
  req: Request,
  res: Response
) => {
  try {
    const adminId = Number((req as any).user?.id);
    const attendanceId = parseId(req.params.attendanceId);

    const { status, reason } = req.body;

    const result = await correctHistoricalAttendanceService(
      attendanceId,
      adminId,
      status,
      reason
    );

    return res.status(200).json({
      success: true,
      message: 'Historical attendance corrected successfully.',
      attendance: result,
    });
  } catch (error) {
    return handleServiceError(
      error,
      res,
      'Failed to correct historical attendance.'
    );
  }
};


 // ADMIN: GET ALL ATTENDANCE RECORDS
export const getAllAttendance = async (
  req: Request,
  res: Response
) => {
  try {
    const filters = {
      date: req.query.date as string | undefined,
      departmentId: req.query.departmentId
        ? parseId(String(req.query.departmentId))
        : undefined,
      semester: req.query.semester
        ? Number(req.query.semester)
        : undefined,
      subjectId: req.query.subjectId
        ? parseId(String(req.query.subjectId))
        : undefined,
      studentId: req.query.studentId
        ? parseId(String(req.query.studentId))
        : undefined,
      status: req.query.status as AttendanceStatus | undefined,
      page: req.query.page ? Number(req.query.page) : 1,
      limit: req.query.limit ? Number(req.query.limit) : 10,
    };

    const result = await getAllAttendanceService(filters);

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return handleServiceError(
      error,
      res,
      'Failed to fetch attendance records.'
    );
  }
};
// ADMIN: GET STUDENT ATTENDANCE SUMMARY
export const getAdminStudentAttendanceSummary = async (
  req: Request,
  res: Response
) => {
  try {
    const studentId = parseId(req.params.studentId);

    const result =
      await getAdminStudentAttendanceSummaryService(studentId);

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return handleServiceError(
      error,
      res,
      "Failed to fetch student attendance summary."
    );
  }
};


// ADMIN: GET STUDENT ATTENDANCE HISTORY
export const getAdminStudentAttendanceHistory = async (
  req: Request,
  res: Response
) => {
  try {
    const studentId = parseId(req.params.studentId);

    const result =
      await getAdminStudentAttendanceHistoryService(studentId);

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return handleServiceError(
      error,
      res,
      "Failed to fetch student attendance history."
    );
  }
};