
import { Request, Response } from 'express'
import {
  createTimetableService,
  getAllTimetablesService,
  getTimetableByIdService,
  updateTimetableService,
  deactivateTimetableService,
  getFacultyTimetableService,
  getStudentTimetableService,
  TimetableServiceError,
} from '../services/timetableService'

const handleServiceError = (
  error: unknown,
  res: Response,
  operation: string,
  fallbackMessage: string
) => {
  console.error(`${operation}:`, error)

  if (error instanceof TimetableServiceError) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
    })
  }

  return res.status(500).json({
    success: false,
    message: fallbackMessage,
  })
}

// CREATE TIMETABLE
export const createTimetable = async (req: Request, res: Response) => {
  try {
    const timetable = await createTimetableService(req.body)

    return res.status(201).json({
      success: true,
      message: 'Timetable created successfully.',
      timetable,
    })
  } catch (error) {
    return handleServiceError(
      error,
      res,
      'Create timetable error',
      'Failed to create timetable.'
    )
  }
}

// GET ALL TIMETABLES
export const getAllTimetables = async (req: Request, res: Response) => {
  try {
    const timetables = await getAllTimetablesService({
      departmentId: req.query.departmentId as string | undefined,
      semester: req.query.semester as string | undefined,
      facultyId: req.query.facultyId as string | undefined,
      dayOfWeek: req.query.dayOfWeek as string | undefined,
    })

    return res.status(200).json({
      success: true,
      count: timetables.length,
      timetables,
    })
  } catch (error) {
    return handleServiceError(
      error,
      res,
      'Get timetables error',
      'Failed to fetch timetables.'
    )
  }
}

// GET TIMETABLE BY ID
export const getTimetableById = async (req: Request, res: Response) => {
  try {
    const timetable = await getTimetableByIdService(req.params.id)

    return res.status(200).json({
      success: true,
      timetable,
    })
  } catch (error) {
    return handleServiceError(
      error,
      res,
      'Get timetable error',
      'Failed to fetch timetable.'
    )
  }
}

// UPDATE TIMETABLE
export const updateTimetable = async (req: Request, res: Response) => {
  try {
    const timetable = await updateTimetableService(
      req.params.id,
      req.body
    )

    return res.status(200).json({
      success: true,
      message: 'Timetable updated successfully.',
      timetable,
    })
  } catch (error) {
    return handleServiceError(
      error,
      res,
      'Update timetable error',
      'Failed to update timetable.'
    )
  }
}

// DEACTIVATE TIMETABLE
export const deactivateTimetable = async (
  req: Request,
  res: Response
) => {
  try {
    await deactivateTimetableService(req.params.id)

    return res.status(200).json({
      success: true,
      message: 'Timetable deactivated successfully.',
    })
  } catch (error) {
    return handleServiceError(
      error,
      res,
      'Deactivate timetable error',
      'Failed to deactivate timetable.'
    )
  }
}

// FACULTY: GET MY TIMETABLE
export const getFacultyTimetable = async (
  req: Request,
  res: Response
) => {
  try {
    const facultyId = Number((req as any).user?.id)

    const timetables = await getFacultyTimetableService(facultyId)

    return res.status(200).json({
      success: true,
      count: timetables.length,
      timetables,
    })
  } catch (error) {
    return handleServiceError(
      error,
      res,
      'Get faculty timetable error',
      'Failed to fetch faculty timetable.'
    )
  }
}

// STUDENT: GET MY TIMETABLE
export const getStudentTimetable = async (
  req: Request,
  res: Response
) => {
  try {
    const studentId = Number((req as any).user?.id)

    const result = await getStudentTimetableService(studentId)

    return res.status(200).json({
      success: true,
      count: result.timetables.length,
      departmentId: result.departmentId,
      semester: result.semester,
      timetables: result.timetables,
    })
  } catch (error) {
    return handleServiceError(
      error,
      res,
      'Get student timetable error',
      'Failed to fetch student timetable.'
    )
  }
}
