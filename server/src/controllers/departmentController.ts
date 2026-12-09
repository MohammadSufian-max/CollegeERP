
import { Request, Response } from 'express'
import {
  DepartmentServiceError,
  createDepartmentService,
  getAllDepartmentsService,
  getDepartmentByIdService,
  updateDepartmentService,
  updateDepartmentStatusService,
  deleteDepartmentService,
} from '../services/departmentService'

// CREATE DEPARTMENT
export const createDepartment = async (
  req: Request,
  res: Response
) => {
  try {
    const department = await createDepartmentService(req.body)

    return res.status(201).json({
      success: true,
      message: 'Department created successfully',
      department,
    })
  } catch (error) {
    console.error('Create department error:', error)

    if (error instanceof DepartmentServiceError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      })
    }

    return res.status(500).json({
      success: false,
      message: 'Unable to create department',
    })
  }
}

// GET ALL DEPARTMENTS
export const getAllDepartments = async (
  req: Request,
  res: Response
) => {
  try {
    const departments = await getAllDepartmentsService()

    return res.status(200).json({
      success: true,
      count: departments.length,
      departments,
    })
  } catch (error) {
    console.error('Get departments error:', error)

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch departments',
    })
  }
}

// GET DEPARTMENT BY ID
export const getDepartmentById = async (
  req: Request,
  res: Response
) => {
  try {
    const department = await getDepartmentByIdService(
      req.params.id
    )

    return res.status(200).json({
      success: true,
      department,
    })
  } catch (error) {
    console.error('Get department error:', error)

    if (error instanceof DepartmentServiceError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      })
    }

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch department',
    })
  }
}

// UPDATE DEPARTMENT
export const updateDepartment = async (
  req: Request,
  res: Response
) => {
  try {
    const department = await updateDepartmentService(
      req.params.id,
      req.body
    )

    return res.status(200).json({
      success: true,
      message: 'Department updated successfully',
      department,
    })
  } catch (error) {
    console.error('Update department error:', error)

    if (error instanceof DepartmentServiceError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      })
    }

    return res.status(500).json({
      success: false,
      message: 'Unable to update department',
    })
  }
}

// ACTIVATE / DEACTIVATE DEPARTMENT
export const updateDepartmentStatus = async (
  req: Request,
  res: Response
) => {
  try {
    const department = await updateDepartmentStatusService(
      req.params.id,
      req.body.isActive
    )

    return res.status(200).json({
      success: true,
      message: `Department ${department.isActive ? 'activated' : 'deactivated'} successfully`,
      department,
    })
  } catch (error) {
    console.error('Department status error:', error)

    if (error instanceof DepartmentServiceError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      })
    }

    return res.status(500).json({
      success: false,
      message: 'Unable to update department status',
    })
  }
}

// DELETE DEPARTMENT
export const deleteDepartment = async (
  req: Request,
  res: Response
) => {
  try {
    await deleteDepartmentService(req.params.id)

    return res.status(200).json({
      success: true,
      message: 'Department deleted successfully',
    })
  } catch (error) {
    console.error('Delete department error:', error)

    if (error instanceof DepartmentServiceError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      })
    }

    return res.status(500).json({
      success: false,
      message: 'Unable to delete department',
    })
  }
}
