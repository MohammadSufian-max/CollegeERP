
import { AppDataSource } from '../config/database'
import { Timetable, DayOfWeek } from '../entities/Timetable'
import { Department } from '../entities/Department'
import { Subject } from '../entities/Subject'
import { User, UserRole } from '../entities/User'
import { FacultySubject } from '../entities/FacultySubject'
import { parseId } from '../utils/parseId'

export class TimetableServiceError extends Error {
  statusCode: number

  constructor(message: string, statusCode: number) {
    super(message)
    this.name = 'TimetableServiceError'
    this.statusCode = statusCode
  }
}

const timetableRepo = () => AppDataSource.getRepository(Timetable)

const validTime = (value: string) =>
  /^([01]\d|2[0-3]):[0-5]\d$/.test(value)

const formatTimetable = (item: Timetable) => ({
  id: item.id,
  departmentId: item.departmentId,
  departmentName: item.department?.name,
  semester: item.semester,
  subjectId: item.subjectId,
  subjectName: item.subject?.name,
  subjectCode: item.subject?.code,
  facultyId: item.facultyId,
  facultyName: item.faculty?.fullName,
  dayOfWeek: item.dayOfWeek,
  startTime: item.startTime,
  endTime: item.endTime,
  roomNumber: item.roomNumber,
  isActive: item.isActive,
  createdAt: item.createdAt,
})

const validateAndCheckConflicts = async (
  data: any,
  excludeId?: number
): Promise<string | null> => {
  const {
    departmentId,
    semester,
    subjectId,
    facultyId,
    dayOfWeek,
    startTime,
    endTime,
    roomNumber,
  } = data

  if (
    !departmentId ||
    !semester ||
    !subjectId ||
    !facultyId ||
    !dayOfWeek ||
    !startTime ||
    !endTime
  ) {
    return 'All required timetable fields must be provided.'
  }

  if (
    !Number.isInteger(Number(departmentId)) ||
    !Number.isInteger(Number(semester)) ||
    !Number.isInteger(Number(subjectId)) ||
    !Number.isInteger(Number(facultyId))
  ) {
    return 'Department, semester, subject and faculty IDs must be valid numbers.'
  }

  if (Number(semester) < 1 || Number(semester) > 8) {
    return 'Semester must be between 1 and 8.'
  }

  if (!Object.values(DayOfWeek).includes(dayOfWeek)) {
    return 'Invalid day of week.'
  }

  if (
    !validTime(startTime) ||
    !validTime(endTime) ||
    startTime >= endTime
  ) {
    return 'Enter valid lecture times. End time must be after start time.'
  }

  const department = await AppDataSource.getRepository(Department).findOne({
    where: { id: Number(departmentId), isActive: true },
  })

  if (!department) return 'Active department not found.'

  const subject = await AppDataSource.getRepository(Subject).findOne({
    where: {
      id: Number(subjectId),
      departmentId: Number(departmentId),
      semester: Number(semester),
      isActive: true,
    },
  })

  if (!subject) {
    return 'Active subject does not belong to the selected department and semester.'
  }

  const faculty = await AppDataSource.getRepository(User).findOne({
    where: {
      id: Number(facultyId),
      role: UserRole.FACULTY,
      isActive: true,
    },
  })

  if (!faculty) return 'Active faculty member not found.'

  const assignment = await AppDataSource.getRepository(FacultySubject).findOne({
    where: {
      facultyId: Number(facultyId),
      subjectId: Number(subjectId),
    },
  })

  if (!assignment) {
    return 'This subject has not been assigned to the selected faculty.'
  }

  // Check overlapping lecture time.
  const query = timetableRepo()
    .createQueryBuilder('t')
    .where('t.dayOfWeek = :dayOfWeek', { dayOfWeek })
    .andWhere('t.isActive = :isActive', { isActive: true })
    .andWhere('t.startTime < :endTime', { endTime })
    .andWhere('t.endTime > :startTime', { startTime })

  if (excludeId) {
    query.andWhere('t.id != :excludeId', { excludeId })
  }

  const conflicts = await query.getMany()

  const facultyConflict = conflicts.some(
    (item) => item.facultyId === Number(facultyId)
  )

  if (facultyConflict) {
    return 'This faculty member already has a lecture during this time.'
  }

  const classConflict = conflicts.some(
    (item) =>
      item.departmentId === Number(departmentId) &&
      item.semester === Number(semester)
  )

  if (classConflict) {
    return 'This department and semester already have a lecture during this time.'
  }

  if (roomNumber) {
    const roomConflict = conflicts.some(
      (item) =>
        item.roomNumber?.toLowerCase() ===
        String(roomNumber).trim().toLowerCase()
    )

    if (roomConflict) {
      return 'This classroom is already booked during this time.'
    }
  }

  return null
}

const getWeeklyTimetable = async (
  departmentId: number,
  semester: number,
  facultyId?: number
) => {
  const query = timetableRepo()
    .createQueryBuilder('t')
    .leftJoinAndSelect('t.department', 'department')
    .leftJoinAndSelect('t.subject', 'subject')
    .leftJoinAndSelect('t.faculty', 'faculty')
    .where('t.isActive = :isActive', { isActive: true })

  if (facultyId) {
    query.andWhere('t.facultyId = :facultyId', { facultyId })
  } else {
    query
      .andWhere('t.departmentId = :departmentId', { departmentId })
      .andWhere('t.semester = :semester', { semester })
  }

  return query
    .orderBy(
      `FIELD(t.dayOfWeek, 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY')`
    )
    .addOrderBy('t.startTime', 'ASC')
    .getMany()
}

// CREATE TIMETABLE
export const createTimetableService = async (data: any) => {
  const error = await validateAndCheckConflicts(data)

  if (error) {
    throw new TimetableServiceError(error, 400)
  }

  const timetable = timetableRepo().create({
    departmentId: Number(data.departmentId),
    semester: Number(data.semester),
    subjectId: Number(data.subjectId),
    facultyId: Number(data.facultyId),
    dayOfWeek: data.dayOfWeek,
    startTime: data.startTime,
    endTime: data.endTime,
    roomNumber: data.roomNumber?.trim() || null,
  })

  await timetableRepo().save(timetable)

  const saved = await timetableRepo().findOne({
    where: { id: timetable.id },
    relations: {
      department: true,
      subject: true,
      faculty: true,
    },
  })

  return formatTimetable(saved!)
}

// GET ALL TIMETABLES
export const getAllTimetablesService = async (filters: {
  departmentId?: string
  semester?: string
  facultyId?: string
  dayOfWeek?: string
}) => {
  const query = timetableRepo()
    .createQueryBuilder('t')
    .leftJoinAndSelect('t.department', 'department')
    .leftJoinAndSelect('t.subject', 'subject')
    .leftJoinAndSelect('t.faculty', 'faculty')
    .orderBy('t.dayOfWeek', 'ASC')
    .addOrderBy('t.startTime', 'ASC')

  if (filters.departmentId) {
    query.andWhere('t.departmentId = :departmentId', {
      departmentId: Number(filters.departmentId),
    })
  }

  if (filters.semester) {
    query.andWhere('t.semester = :semester', {
      semester: Number(filters.semester),
    })
  }

  if (filters.facultyId) {
    query.andWhere('t.facultyId = :facultyId', {
      facultyId: Number(filters.facultyId),
    })
  }

  if (filters.dayOfWeek) {
    query.andWhere('t.dayOfWeek = :dayOfWeek', {
      dayOfWeek: filters.dayOfWeek,
    })
  }

  const timetables = await query.getMany()

  return timetables.map(formatTimetable)
}

// GET TIMETABLE BY ID
export const getTimetableByIdService = async (
  timetableId: string | string[]
) => {
  const id = parseId(timetableId)

  if (!Number.isInteger(id) || id <= 0) {
    throw new TimetableServiceError('Invalid timetable ID.', 400)
  }

  const timetable = await timetableRepo().findOne({
    where: { id },
    relations: {
      department: true,
      subject: true,
      faculty: true,
    },
  })

  if (!timetable) {
    throw new TimetableServiceError('Timetable not found.', 404)
  }

  return formatTimetable(timetable)
}

// UPDATE TIMETABLE
export const updateTimetableService = async (
  timetableId: string | string[],
  data: any
) => {
  const id = parseId(timetableId)

  if (!Number.isInteger(id) || id <= 0) {
    throw new TimetableServiceError('Invalid timetable ID.', 400)
  }

  const timetable = await timetableRepo().findOne({ where: { id } })

  if (!timetable) {
    throw new TimetableServiceError('Timetable not found.', 404)
  }

  if (!timetable.isActive) {
    throw new TimetableServiceError(
      'Inactive timetable cannot be updated.',
      400
    )
  }

  const error = await validateAndCheckConflicts(data, id)

  if (error) {
    throw new TimetableServiceError(error, 400)
  }

  timetable.departmentId = Number(data.departmentId)
  timetable.semester = Number(data.semester)
  timetable.subjectId = Number(data.subjectId)
  timetable.facultyId = Number(data.facultyId)
  timetable.dayOfWeek = data.dayOfWeek
  timetable.startTime = data.startTime
  timetable.endTime = data.endTime
  timetable.roomNumber = data.roomNumber?.trim() || null

  await timetableRepo().save(timetable)

  const updated = await timetableRepo().findOne({
    where: { id },
    relations: {
      department: true,
      subject: true,
      faculty: true,
    },
  })

  return formatTimetable(updated!)
}

// DEACTIVATE TIMETABLE
export const deactivateTimetableService = async (
  timetableId: string | string[]
) => {
  const id = parseId(timetableId)

  if (!Number.isInteger(id) || id <= 0) {
    throw new TimetableServiceError('Invalid timetable ID.', 400)
  }

  const timetable = await timetableRepo().findOne({ where: { id } })

  if (!timetable) {
    throw new TimetableServiceError('Timetable not found.', 404)
  }

  timetable.isActive = false
  await timetableRepo().save(timetable)
}

// FACULTY: GET MY TIMETABLE
export const getFacultyTimetableService = async (facultyId: number) => {
  if (!Number.isInteger(facultyId) || facultyId <= 0) {
    throw new TimetableServiceError(
      'Invalid faculty authentication.',
      401
    )
  }

  const timetables = await timetableRepo()
    .createQueryBuilder('t')
    .leftJoinAndSelect('t.department', 'department')
    .leftJoinAndSelect('t.subject', 'subject')
    .leftJoinAndSelect('t.faculty', 'faculty')
    .where('t.facultyId = :facultyId', { facultyId })
    .andWhere('t.isActive = :isActive', { isActive: true })
    .orderBy(
      `FIELD(t.dayOfWeek, 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY')`
    )
    .addOrderBy('t.startTime', 'ASC')
    .getMany()

  return timetables.map(formatTimetable)
}

// STUDENT: GET MY TIMETABLE
export const getStudentTimetableService = async (studentId: number) => {
  if (!Number.isInteger(studentId) || studentId <= 0) {
    throw new TimetableServiceError(
      'Invalid student authentication.',
      401
    )
  }

  const student = await AppDataSource.getRepository(User).findOne({
    where: {
      id: studentId,
      role: UserRole.STUDENT,
      isActive: true,
    },
  })

  if (!student) {
    throw new TimetableServiceError('Active student not found.', 404)
  }

  if (!student.departmentId || !student.semester) {
    throw new TimetableServiceError(
      'Your department or semester has not been assigned.',
      400
    )
  }

  const timetables = await getWeeklyTimetable(
    student.departmentId,
    student.semester
  )

  return {
    departmentId: student.departmentId,
    semester: student.semester,
    timetables: timetables.map(formatTimetable),
  }
}
