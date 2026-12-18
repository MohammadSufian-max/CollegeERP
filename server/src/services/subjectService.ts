
import { AppDataSource } from '../config/database'
import { Subject } from '../entities/Subject'
import { Department } from '../entities/Department'
import { parseId } from '../utils/parseId'

export class SubjectServiceError extends Error {
  statusCode: number

  constructor(message: string, statusCode = 400) {
    super(message)
    this.name = 'SubjectServiceError'
    this.statusCode = statusCode
  }
}

const subjectRepo = () =>
  AppDataSource.getRepository(Subject)

const departmentRepo = () =>
  AppDataSource.getRepository(Department)

// CREATE SUBJECT
export const createSubjectService = async (data: any) => {
  const { name, code, credits, semester, departmentId } = data

  if (
    typeof name !== 'string' ||
    !name.trim() ||
    typeof code !== 'string' ||
    !code.trim() ||
    departmentId === undefined ||
    semester === undefined
  ) {
    throw new SubjectServiceError(
      'Name, code, semester and department are required',
      400
    )
  }

  const parsedDepartmentId = Number(departmentId)
  const parsedSemester = Number(semester)
  const parsedCredits = credits === undefined ? 3 : Number(credits)

  if (
    !Number.isInteger(parsedDepartmentId) ||
    parsedDepartmentId <= 0 ||
    !Number.isInteger(parsedSemester) ||
    parsedSemester < 1 ||
    parsedSemester > 8 ||
    !Number.isInteger(parsedCredits) ||
    parsedCredits < 1 ||
    parsedCredits > 10
  ) {
    throw new SubjectServiceError(
      'Invalid department, semester or credits value',
      400
    )
  }

  const department = await departmentRepo().findOne({
    where: {
      id: parsedDepartmentId,
      isActive: true,
    },
  })

  if (!department) {
    throw new SubjectServiceError(
      'Active department not found',
      404
    )
  }

  const normalizedCode = code.trim().toUpperCase()

  const existing = await subjectRepo().findOne({
    where: { code: normalizedCode },
  })

  if (existing) {
    throw new SubjectServiceError(
      'Subject code already exists',
      409
    )
  }

  const subject = subjectRepo().create({
    name: name.trim(),
    code: normalizedCode,
    credits: parsedCredits,
    semester: parsedSemester,
    departmentId: parsedDepartmentId,
    department,
    isActive: true,
  })

  const saved = await subjectRepo().save(subject)

  return {
    id: saved.id,
    name: saved.name,
    code: saved.code,
    credits: saved.credits,
    semester: saved.semester,
    departmentId: saved.departmentId,
    isActive: saved.isActive,
  }
}


// GET ALL SUBJECTS
export const getAllSubjectsService = async (
  departmentId: unknown,
  semester: unknown
) => {
  const where: {
  departmentId?: number;
  semester?: number;
} = {};

  if (departmentId !== undefined) {
    const id = Number(departmentId);

    if (!Number.isInteger(id) || id <= 0) {
      throw new SubjectServiceError(
        "Invalid department ID",
        400
      );
    }

    where.departmentId = id;
  }

  if (semester !== undefined) {
    const value = Number(semester);

    if (
      !Number.isInteger(value) ||
      value < 1 ||
      value > 8
    ) {
      throw new SubjectServiceError(
        "Invalid semester",
        400
      );
    }

    where.semester = value;
  }

  const subjects = await subjectRepo().find({
    where,
    relations: { department: true },
    order: { createdAt: "DESC" },
  });

  return subjects.map((subject) => ({
    id: subject.id,
    name: subject.name,
    code: subject.code,
    credits: subject.credits,
    semester: subject.semester,
    departmentId: subject.departmentId,
    departmentName: subject.department.name,
    isActive: subject.isActive,
    createdAt: subject.createdAt,
  }));
};


// GET SUBJECT BY ID
export const getSubjectByIdService = async (
  rawId: string | string[]
) => {
  const id = parseId(rawId)

  if (!Number.isInteger(id) || id <= 0) {
    throw new SubjectServiceError(
      'Invalid subject ID',
      400
    )
  }

  const subject = await subjectRepo().findOne({
    where: { id },
    relations: { department: true },
  })

  if (!subject) {
    throw new SubjectServiceError(
      'Subject not found',
      404
    )
  }

  return {
    id: subject.id,
    name: subject.name,
    code: subject.code,
    credits: subject.credits,
    semester: subject.semester,
    departmentId: subject.departmentId,
    departmentName: subject.department.name,
    isActive: subject.isActive,
    createdAt: subject.createdAt,
  }
}

// UPDATE SUBJECT
export const updateSubjectService = async (
  rawId: string | string[],
  data: any
) => {
  const id = parseId(rawId)
  const { name, code, credits, semester, departmentId } = data

  if (!Number.isInteger(id) || id <= 0) {
    throw new SubjectServiceError(
      'Invalid subject ID',
      400
    )
  }

  const repository = subjectRepo()

  const subject = await repository.findOne({
    where: { id },
  })

  if (!subject) {
    throw new SubjectServiceError(
      'Subject not found',
      404
    )
  }

  if (
    (name !== undefined &&
      (typeof name !== 'string' || !name.trim())) ||
    (code !== undefined &&
      (typeof code !== 'string' || !code.trim()))
  ) {
    throw new SubjectServiceError(
      'Name and code cannot be empty',
      400
    )
  }

  if (name !== undefined) {
    subject.name = name.trim()
  }

  if (code !== undefined) {
    const normalizedCode = code.trim().toUpperCase()

    const duplicate = await repository.findOne({
      where: { code: normalizedCode },
    })

    if (duplicate && duplicate.id !== id) {
      throw new SubjectServiceError(
        'Subject code already exists',
        409
      )
    }

    subject.code = normalizedCode
  }

  if (credits !== undefined) {
    const value = Number(credits)

    if (!Number.isInteger(value) || value < 1 || value > 10) {
      throw new SubjectServiceError(
        'Credits must be between 1 and 10',
        400
      )
    }

    subject.credits = value
  }

  if (semester !== undefined) {
    const value = Number(semester)

    if (!Number.isInteger(value) || value < 1 || value > 8) {
      throw new SubjectServiceError(
        'Semester must be between 1 and 8',
        400
      )
    }

    subject.semester = value
  }

  if (departmentId !== undefined) {
    const value = Number(departmentId)

    if (!Number.isInteger(value) || value <= 0) {
      throw new SubjectServiceError(
        'Invalid department ID',
        400
      )
    }

    const department = await departmentRepo().findOne({
      where: { id: value, isActive: true },
    })

    if (!department) {
      throw new SubjectServiceError(
        'Active department not found',
        404
      )
    }

    subject.departmentId = value
    subject.department = department
  }

  await repository.save(subject)

  return {
    id: subject.id,
    name: subject.name,
    code: subject.code,
    credits: subject.credits,
    semester: subject.semester,
    departmentId: subject.departmentId,
    isActive: subject.isActive,
  }
}

// ACTIVATE / DEACTIVATE SUBJECT
export const updateSubjectStatusService = async (
  rawId: string | string[],
  isActive: unknown
) => {
  const id = parseId(rawId)

  if (!Number.isInteger(id) || id <= 0) {
    throw new SubjectServiceError(
      'Invalid subject ID',
      400
    )
  }

  if (typeof isActive !== 'boolean') {
    throw new SubjectServiceError(
      'isActive must be true or false',
      400
    )
  }

  const subject = await subjectRepo().findOne({
    where: { id },
  })

  if (!subject) {
    throw new SubjectServiceError(
      'Subject not found',
      404
    )
  }

  subject.isActive = isActive
  await subjectRepo().save(subject)

  return {
    id: subject.id,
    name: subject.name,
    code: subject.code,
    isActive: subject.isActive,
  }
}

// DELETE / DEACTIVATE SUBJECT
export const deleteSubjectService = async (
  rawId: string | string[]
) => {
  const id = parseId(rawId);

  if (!Number.isInteger(id) || id <= 0) {
    throw new SubjectServiceError(
      "Invalid subject ID",
      400
    );
  }

  const subject = await subjectRepo().findOne({
    where: { id },
  });

  if (!subject) {
    throw new SubjectServiceError(
      "Subject not found",
      404
    );
  }

  if (!subject.isActive) {
    throw new SubjectServiceError(
      "Subject is already inactive",
      400
    );
  }

  subject.isActive = false;

  await subjectRepo().save(subject);
};