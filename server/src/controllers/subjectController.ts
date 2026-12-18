
import { Request, Response } from 'express'
import {
  SubjectServiceError,
  createSubjectService,
  getAllSubjectsService,
  getSubjectByIdService,
  updateSubjectService,
  updateSubjectStatusService,
  deleteSubjectService,
} from '../services/subjectService'

// CREATE SUBJECT
export const createSubject = async (
  req: Request,
  res: Response
) => {
  try {
    const subject = await createSubjectService(req.body)

    return res.status(201).json({
      success: true,
      message: 'Subject created successfully',
      subject,
    })
  } catch (error) {
    console.error('Create subject error:', error)

    if (error instanceof SubjectServiceError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      })
    }

    return res.status(500).json({
      success: false,
      message: 'Unable to create subject',
    })
  }
}

// GET ALL SUBJECTS
export const getAllSubjects = async (
  req: Request,
  res: Response
) => {
  try {
    const subjects = await getAllSubjectsService(
      req.query.departmentId,
      req.query.semester
    )

    return res.status(200).json({
      success: true,
      count: subjects.length,
      subjects,
    })
  } catch (error) {
    console.error('Get subjects error:', error)

    if (error instanceof SubjectServiceError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      })
    }

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch subjects',
    })
  }
}

// GET SUBJECT BY ID
export const getSubjectById = async (
  req: Request,
  res: Response
) => {
  try {
    const subject = await getSubjectByIdService(req.params.id)

    return res.status(200).json({
      success: true,
      subject,
    })
  } catch (error) {
    console.error('Get subject error:', error)

    if (error instanceof SubjectServiceError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      })
    }

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch subject',
    })
  }
}

// UPDATE SUBJECT
export const updateSubject = async (
  req: Request,
  res: Response
) => {
  try {
    const subject = await updateSubjectService(
      req.params.id,
      req.body
    )

    return res.status(200).json({
      success: true,
      message: 'Subject updated successfully',
      subject,
    })
  } catch (error) {
    console.error('Update subject error:', error)

    if (error instanceof SubjectServiceError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      })
    }

    return res.status(500).json({
      success: false,
      message: 'Unable to update subject',
    })
  }
}

// ACTIVATE / DEACTIVATE SUBJECT
export const updateSubjectStatus = async (
  req: Request,
  res: Response
) => {
  try {
    const subject = await updateSubjectStatusService(
      req.params.id,
      req.body.isActive
    )

    return res.status(200).json({
      success: true,
      message: `Subject ${subject.isActive ? 'activated' : 'deactivated'} successfully`,
      subject,
    })
  } catch (error) {
    console.error('Subject status error:', error)

    if (error instanceof SubjectServiceError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      })
    }

    return res.status(500).json({
      success: false,
      message: 'Unable to update subject status',
    })
  }
}
// DELETE SUBJECT
export const deleteSubject = async (
  req: Request,
  res: Response
) => {
  try {
    await deleteSubjectService(req.params.id);

    return res.status(200).json({
      success: true,
      message: "Subject deactivated successfully",
    });
  } catch (error) {
    console.error("Delete subject error:", error);

    if (error instanceof SubjectServiceError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to deactivate subject",
    });
  }
};