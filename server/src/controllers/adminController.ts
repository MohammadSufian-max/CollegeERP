
import { Request, Response } from 'express';

import { AuthRequest } from '../middleware/authMiddleware';
import { AttendanceStatus } from '../entities/Attendance';
import { parseId } from '../utils/parseId';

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

    const users = await getAllUsersService(role);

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
