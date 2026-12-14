
import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import { parseId } from '../utils/parseId';

import {
  createOrUpdateDraftMarksService,
  getFacultyMarksService,
  submitMarksService,
  getPendingMarksForAdminService,
  reviewMarksService,
  getStudentMarksService,
} from '../services/marksService';

// Common error handler
const handleError = (res: Response, error: unknown) => {
  const err = error as {
    message?: string;
    statusCode?: number;
  };

  return res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || 'Internal server error.',
  });
};

// FACULTY: Create or update draft marks
export const createOrUpdateDraftMarks = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const facultyId = req.user!.id;

    const result = await createOrUpdateDraftMarksService(
      facultyId,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: 'Draft marks saved successfully.',
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// FACULTY: Get marks
export const getFacultyMarks = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const facultyId = req.user!.id;

    const subjectId = req.query.subjectId
      ? parseId(req.query.subjectId as string)
      : undefined;

    if (
      subjectId !== undefined &&
      (!Number.isInteger(subjectId) || subjectId <= 0)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid subject ID.',
      });
    }

    const result = await getFacultyMarksService(
      facultyId,
      subjectId
    );

    return res.status(200).json({
      success: true,
      message: 'Faculty marks fetched successfully.',
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// FACULTY: Submit marks for admin review
export const submitMarks = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const facultyId = req.user!.id;
    const subjectId = parseId(req.params.subjectId);

    const { assessmentName } = req.body;

    if (
      !Number.isInteger(subjectId) ||
      subjectId <= 0 ||
      typeof assessmentName !== 'string' ||
      !assessmentName.trim()
    ) {
      return res.status(400).json({
        success: false,
        message:
          'Valid subject ID and assessment name are required.',
      });
    }

    const result = await submitMarksService(
      facultyId,
      subjectId,
      assessmentName
    );

    return res.status(200).json({
      success: true,
      message: 'Marks submitted successfully for admin review.',
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// ADMIN: Get submitted marks awaiting review
export const getPendingMarks = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const result = await getPendingMarksForAdminService();

    return res.status(200).json({
      success: true,
      message: 'Pending marks fetched successfully.',
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// ADMIN: Approve or reject submitted marks
export const reviewMarks = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const adminId = req.user!.id;
    const subjectId = parseId(req.params.subjectId);

    const {
      assessmentName,
      decision,
      remarks,
    } = req.body;

    if (
      !Number.isInteger(subjectId) ||
      subjectId <= 0 ||
      typeof assessmentName !== 'string' ||
      !assessmentName.trim() ||
      !['APPROVED', 'REJECTED'].includes(decision)
    ) {
      return res.status(400).json({
        success: false,
        message:
          'Valid subject ID, assessment name and decision are required.',
      });
    }

    if (
      remarks !== undefined &&
      typeof remarks !== 'string'
    ) {
      return res.status(400).json({
        success: false,
        message: 'Remarks must be a string.',
      });
    }

    const result = await reviewMarksService(
      adminId,
      subjectId,
      assessmentName,
      decision,
      remarks
    );

    return res.status(200).json({
      success: true,
      message:
        decision === 'APPROVED'
          ? 'Marks approved successfully.'
          : 'Marks rejected successfully.',
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// STUDENT: Get approved marks/results
export const getStudentMarks = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const studentId = req.user!.id;

    const result = await getStudentMarksService(studentId);

    return res.status(200).json({
      success: true,
      message: 'Student results fetched successfully.',
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// ADMIN: GET APPROVED MARKS FOR A STUDENT
export const getAdminStudentMarks = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const studentId = parseId(req.params.studentId);

    if (!Number.isInteger(studentId) || studentId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID.",
      });
    }

    const result = await getStudentMarksService(studentId);

    return res.status(200).json({
      success: true,
      message: "Student results fetched successfully.",
      data: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
};