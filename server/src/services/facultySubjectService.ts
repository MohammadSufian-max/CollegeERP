
import { AppDataSource } from '../config/database'
import { FacultySubject } from '../entities/FacultySubject'
import { User, UserRole } from '../entities/User'
import { Subject } from '../entities/Subject'
import { parseId } from '../utils/parseId'

export class FacultySubjectServiceError extends Error {
  statusCode: number

  constructor(message: string, statusCode: number) {
    super(message)
    this.name = 'FacultySubjectServiceError'
    this.statusCode = statusCode
  }
}

// ADMIN: Assign subject to faculty
export const assignSubjectToFacultyService = async (
  facultyId: unknown,
  subjectId: unknown
) => {
  const parsedFacultyId = Number(facultyId)
  const parsedSubjectId = Number(subjectId)

  if (
    !Number.isInteger(parsedFacultyId) ||
    parsedFacultyId <= 0 ||
    !Number.isInteger(parsedSubjectId) ||
    parsedSubjectId <= 0
  ) {
    throw new FacultySubjectServiceError(
      'Valid facultyId and subjectId are required',
      400
    )
  }

  const userRepository = AppDataSource.getRepository(User)
  const subjectRepository = AppDataSource.getRepository(Subject)
  const assignmentRepository =
    AppDataSource.getRepository(FacultySubject)

  const faculty = await userRepository.findOne({
    where: {
      id: parsedFacultyId,
      role: UserRole.FACULTY,
      isActive: true,
    },
  })

  if (!faculty) {
    throw new FacultySubjectServiceError('Active faculty not found', 404)
  }

  const subject = await subjectRepository.findOne({
    where: {
      id: parsedSubjectId,
      isActive: true,
    },
  })

  if (!subject) {
    throw new FacultySubjectServiceError('Active subject not found', 404)
  }

  const existingAssignment = await assignmentRepository.findOne({
    where: {
      facultyId: parsedFacultyId,
      subjectId: parsedSubjectId,
    },
  })

  if (existingAssignment) {
    throw new FacultySubjectServiceError(
      'This subject is already assigned to this faculty',
      409
    )
  }

  const assignment = assignmentRepository.create({
    facultyId: parsedFacultyId,
    subjectId: parsedSubjectId,
  })

  await assignmentRepository.save(assignment)

  return assignment
}

// ADMIN: Get all faculty-subject assignments
export const getAllFacultySubjectAssignmentsService = async () => {
  const assignmentRepository =
    AppDataSource.getRepository(FacultySubject)

  const assignments = await assignmentRepository.find({
    relations: {
      faculty: true,
      subject: true,
    },
    order: {
      assignedAt: 'DESC',
    },
  })

  return assignments.map((assignment) => ({
    id: assignment.id,
    facultyId: assignment.facultyId,
    facultyName: assignment.faculty.fullName,
    facultyEmail: assignment.faculty.email,
    subjectId: assignment.subjectId,
    subjectName: assignment.subject.name,
    subjectCode: assignment.subject.code,
    semester: assignment.subject.semester,
    assignedAt: assignment.assignedAt,
  }))
}

// ADMIN: Remove an assignment
export const removeFacultySubjectAssignmentService = async (
  assignmentId: string | string[]
) => {
  const id = parseId(assignmentId)

  if (!Number.isInteger(id) || id <= 0) {
    throw new FacultySubjectServiceError('Invalid assignment ID', 400)
  }

  const assignmentRepository =
    AppDataSource.getRepository(FacultySubject)

  const assignment = await assignmentRepository.findOne({
    where: { id },
  })

  if (!assignment) {
    throw new FacultySubjectServiceError('Assignment not found', 404)
  }

  await assignmentRepository.remove(assignment)
}

// FACULTY: Get subjects assigned to logged-in faculty
export const getMyAssignedSubjectsService = async (facultyId: number) => {
  const assignmentRepository =
    AppDataSource.getRepository(FacultySubject)

  const assignments = await assignmentRepository.find({
    where: { facultyId },
    relations: {
      subject: {
        department: true,
      },
    },
    order: {
      assignedAt: 'DESC',
    },
  })

  return assignments.map((assignment) => ({
    assignmentId: assignment.id,
    subjectId: assignment.subject.id,
    name: assignment.subject.name,
    code: assignment.subject.code,
    credits: assignment.subject.credits,
    semester: assignment.subject.semester,
    departmentId: assignment.subject.departmentId,
    departmentName: assignment.subject.department.name,
    assignedAt: assignment.assignedAt,
  }))
}
