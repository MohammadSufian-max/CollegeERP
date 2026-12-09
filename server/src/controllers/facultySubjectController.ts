
import { Request, Response } from 'express'
import { AuthRequest } from '../middleware/authMiddleware'
import {
  assignSubjectToFacultyService,
  getAllFacultySubjectAssignmentsService,
  removeFacultySubjectAssignmentService,
  getMyAssignedSubjectsService,
  FacultySubjectServiceError,
} from '../services/facultySubjectService'

// ADMIN: Assign subject to faculty
export const assignSubjectToFaculty = async (
  req: Request,
  res: Response
) => {
  try {
    const { facultyId, subjectId } = req.body

    const assignment = await assignSubjectToFacultyService(
      facultyId,
      subjectId
    )

    return res.status(201).json({
      success: true,
      message: 'Subject assigned to faculty successfully',
      assignment,
    })
  } catch (error) {
    console.error('Assign subject error:', error)

    if (error instanceof FacultySubjectServiceError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      })
    }

    return res.status(500).json({
      success: false,
      message: 'Failed to assign subject',
    })
  }
}

// ADMIN: Get all faculty-subject assignments
export const getAllFacultySubjectAssignments = async (
  req: Request,
  res: Response
) => {
  try {
    const assignments =
      await getAllFacultySubjectAssignmentsService()

    return res.status(200).json({
      success: true,
      count: assignments.length,
      assignments,
    })
  } catch (error) {
    console.error('Get assignments error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch faculty-subject assignments',
    })
  }
}

// ADMIN: Remove an assignment
export const removeFacultySubjectAssignment = async (
  req: Request,
  res: Response
) => {
  try {
    await removeFacultySubjectAssignmentService(req.params.id)

    return res.status(200).json({
      success: true,
      message: 'Faculty subject assignment removed successfully',
    })
  } catch (error) {
    console.error('Remove assignment error:', error)

    if (error instanceof FacultySubjectServiceError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      })
    }

    return res.status(500).json({
      success: false,
      message: 'Failed to remove assignment',
    })
  }
}

// FACULTY: Get subjects assigned to logged-in faculty
export const getMyAssignedSubjects = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const facultyId = req.user!.id

    const subjects = await getMyAssignedSubjectsService(facultyId)

    return res.status(200).json({
      success: true,
      count: subjects.length,
      subjects,
    })
  } catch (error) {
    console.error('Get my subjects error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch assigned subjects',
    })
  }
}


