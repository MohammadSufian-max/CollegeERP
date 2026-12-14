
import { AppDataSource } from '../config/database';
import { Attendance, AttendanceStatus } from '../entities/Attendance';
import { Timetable, DayOfWeek } from '../entities/Timetable';
import { User, UserRole } from '../entities/User';
import { Subject } from '../entities/Subject';
import { parseId } from '../utils/parseId';

export class AttendanceServiceError extends Error {
  constructor(
    message: string,
    public statusCode: number = 400
  ) {
    super(message);
    this.name = 'AttendanceServiceError';
  }
}

const attendanceRepo = () => AppDataSource.getRepository(Attendance);
const timetableRepo = () => AppDataSource.getRepository(Timetable);
const userRepo = () => AppDataSource.getRepository(User);
const subjectRepo = () => AppDataSource.getRepository(Subject);

const getIndiaDate = (): string =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

const getDayFromDate = (date: string): DayOfWeek | null => {
  const dayIndex = new Date(`${date}T00:00:00Z`).getUTCDay();

  const days: Record<number, DayOfWeek> = {
    1: DayOfWeek.MONDAY,
    2: DayOfWeek.TUESDAY,
    3: DayOfWeek.WEDNESDAY,
    4: DayOfWeek.THURSDAY,
    5: DayOfWeek.FRIDAY,
    6: DayOfWeek.SATURDAY,
  };

  return days[dayIndex] || null;
};

const validateId = (id: number, label: string): void => {
  if (!Number.isInteger(id) || id <= 0) {
    throw new AttendanceServiceError(`Invalid ${label}.`);
  }
};

const getActiveStudent = async (studentId: number) => {
  const student = await userRepo().findOne({
    where: {
      id: studentId,
      role: UserRole.STUDENT,
      isActive: true,
    },
    select: {
      id: true,
      departmentId: true,
      semester: true,
    },
  });

  if (!student) {
    throw new AttendanceServiceError('Active student not found.', 404);
  }

  return student;
};

// FACULTY: GET STUDENTS FOR A LECTURE
export const getLectureStudentsService = async (
  facultyId: number,
  timetableId: number
) => {
  validateId(facultyId, 'faculty ID');
  validateId(timetableId, 'timetable ID');

  const timetable = await timetableRepo().findOne({
    where: {
      id: timetableId,
      facultyId,
      isActive: true,
    },
    relations: {
      department: true,
      subject: true,
    },
  });

  if (!timetable) {
    throw new AttendanceServiceError(
      'Active timetable lecture not found for this faculty.',
      404
    );
  }

  const students = await userRepo().find({
    where: {
      role: UserRole.STUDENT,
      departmentId: timetable.departmentId,
      semester: timetable.semester,
      isActive: true,
    },
    select: {
      id: true,
      fullName: true,
      email: true,
    },
    order: {
      fullName: 'ASC',
    },
  });

  return {
    timetable: {
      id: timetable.id,
      subjectName: timetable.subject.name,
      subjectCode: timetable.subject.code,
      dayOfWeek: timetable.dayOfWeek,
      startTime: timetable.startTime,
      endTime: timetable.endTime,
      roomNumber: timetable.roomNumber,
      semester: timetable.semester,
    },
    count: students.length,
    students,
  };
};

// FACULTY: MARK OR UPDATE TODAY'S ATTENDANCE
export const markLectureAttendanceService = async (
  facultyId: number,
  timetableId: number,
  lectureDate: string,
  records: Array<{
    studentId: number;
    status: AttendanceStatus;
  }>
) => {
  validateId(facultyId, 'faculty ID');
  validateId(timetableId, 'timetable ID');

  if (
    !lectureDate ||
    !/^\d{4}-\d{2}-\d{2}$/.test(lectureDate)
  ) {
    throw new AttendanceServiceError(
      'A valid lectureDate in YYYY-MM-DD format is required.'
    );
  }

  const parsedDate = new Date(`${lectureDate}T00:00:00Z`);

  if (
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== lectureDate
  ) {
    throw new AttendanceServiceError('Invalid lecture date.');
  }

  if (lectureDate !== getIndiaDate()) {
    throw new AttendanceServiceError(
      'Faculty can mark or edit attendance only for today. Contact Admin for historical corrections.',
      403
    );
  }

  if (!Array.isArray(records) || records.length === 0) {
    throw new AttendanceServiceError(
      'Attendance records are required.'
    );
  }

  const timetable = await timetableRepo().findOne({
    where: {
      id: timetableId,
      facultyId,
      isActive: true,
    },
  });

  if (!timetable) {
    throw new AttendanceServiceError(
      'Active timetable lecture not found for this faculty.',
      404
    );
  }

  const actualDay = getDayFromDate(lectureDate);

  if (actualDay !== timetable.dayOfWeek) {
    throw new AttendanceServiceError(
      `This lecture is scheduled for ${timetable.dayOfWeek}, not ${actualDay || 'Sunday'}.`
    );
  }

  const studentIds = records.map((record) => Number(record.studentId));

  if (
    studentIds.some((id) => !Number.isInteger(id) || id <= 0) ||
    new Set(studentIds).size !== studentIds.length
  ) {
    throw new AttendanceServiceError(
      'Student IDs must be valid and unique.'
    );
  }

  const invalidStatus = records.some(
    (record) =>
      !Object.values(AttendanceStatus).includes(record.status)
  );

  if (invalidStatus) {
    throw new AttendanceServiceError(
      'Attendance status must be PRESENT or ABSENT.'
    );
  }

  const eligibleStudents = await userRepo()
    .createQueryBuilder('user')
    .where('user.id IN (:...studentIds)', { studentIds })
    .andWhere('user.role = :role', { role: UserRole.STUDENT })
    .andWhere('user.departmentId = :departmentId', {
      departmentId: timetable.departmentId,
    })
    .andWhere('user.semester = :semester', {
      semester: timetable.semester,
    })
    .andWhere('user.isActive = :isActive', { isActive: true })
    .getMany();

  if (eligibleStudents.length !== studentIds.length) {
    throw new AttendanceServiceError(
      'One or more students do not belong to this lecture.'
    );
  }

  const savedRecords = await AppDataSource.transaction(
    async (manager) => {
      const repository = manager.getRepository(Attendance);
      const results: Attendance[] = [];

      for (const record of records) {
        let attendance = await repository.findOne({
          where: {
            studentId: Number(record.studentId),
            timetableId,
            lectureDate,
          },
        });

        if (attendance) {
          attendance.status = record.status;
        } else {
          attendance = repository.create({
            studentId: Number(record.studentId),
            timetableId,
            lectureDate,
            status: record.status,
            markedById: facultyId,
            correctedById: null,
            correctionReason: null,
            correctedAt: null,
          });
        }

        results.push(await repository.save(attendance));
      }

      return results;
    }
  );

  return {
    count: savedRecords.length,
    attendance: savedRecords,
  };
};

// STUDENT: GET ATTENDANCE HISTORY
export const getStudentAttendanceService = async (
  studentId: number
) => {
  validateId(studentId, 'student ID');
  await getActiveStudent(studentId);

  const attendanceRecords = await attendanceRepo().find({
    where: { studentId },
    relations: {
      timetable: {
        subject: true,
      },
    },
    order: {
      lectureDate: 'DESC',
      id: 'DESC',
    },
  });

  const attendance = attendanceRecords.map((record) => ({
    id: record.id,
    lectureDate: record.lectureDate,
    status: record.status,
    timetableId: record.timetableId,
    subject: {
      id: record.timetable.subject.id,
      name: record.timetable.subject.name,
      code: record.timetable.subject.code,
    },
    startTime: record.timetable.startTime,
    endTime: record.timetable.endTime,
    roomNumber: record.timetable.roomNumber,
  }));

  return {
    count: attendance.length,
    attendance,
  };
};

// STUDENT: GET SUBJECT-WISE ATTENDANCE SUMMARY
export const getStudentAttendanceSummaryService = async (
  studentId: number
) => {
  validateId(studentId, 'student ID');

  const student = await getActiveStudent(studentId);

  if (!student.departmentId || !student.semester) {
    throw new AttendanceServiceError(
      'Student department or semester is not assigned.'
    );
  }

  const subjects = await subjectRepo().find({
    where: {
      departmentId: student.departmentId,
      semester: student.semester,
      isActive: true,
    },
    order: {
      name: 'ASC',
    },
  });

  const attendanceRecords = await attendanceRepo().find({
    where: { studentId },
    relations: {
      timetable: {
        subject: true,
      },
    },
  });

  const summary = subjects.map((subject) => {
    const subjectRecords = attendanceRecords.filter(
      (record) => record.timetable.subjectId === subject.id
    );

    const totalLectures = subjectRecords.length;

    const present = subjectRecords.filter(
      (record) => record.status === AttendanceStatus.PRESENT
    ).length;

    const absent = subjectRecords.filter(
      (record) => record.status === AttendanceStatus.ABSENT
    ).length;

    const percentage =
      totalLectures > 0
        ? Number(((present / totalLectures) * 100).toFixed(2))
        : 0;

    return {
      subjectId: subject.id,
      subjectName: subject.name,
      subjectCode: subject.code,
      totalLectures,
      present,
      absent,
      percentage,
    };
  });

  const totalLectures = summary.reduce(
    (total, subject) => total + subject.totalLectures,
    0
  );

  const totalPresent = summary.reduce(
    (total, subject) => total + subject.present,
    0
  );

  const totalAbsent = summary.reduce(
    (total, subject) => total + subject.absent,
    0
  );

  const overallPercentage =
    totalLectures > 0
      ? Number(((totalPresent / totalLectures) * 100).toFixed(2))
      : 0;

  return {
    overall: {
      totalLectures,
      present: totalPresent,
      absent: totalAbsent,
      percentage: overallPercentage,
    },
    count: summary.length,
    subjects: summary,
  };
};



// ADMIN: CORRECT HISTORICAL ATTENDANCE
export const correctHistoricalAttendanceService = async (
  attendanceId: number,
  adminId: number,
  status: AttendanceStatus,
  reason: string
) => {
  validateId(attendanceId, 'attendance ID');
  validateId(adminId, 'admin ID');

  if (!Object.values(AttendanceStatus).includes(status)) {
    throw new AttendanceServiceError(
      'Attendance status must be PRESENT or ABSENT.'
    );
  }

  if (
    typeof reason !== 'string' ||
    !reason.trim() ||
    reason.trim().length > 500
  ) {
    throw new AttendanceServiceError(
      'A correction reason is required (maximum 500 characters).'
    );
  }

  const attendance = await attendanceRepo().findOne({
    where: { id: attendanceId },
  });

  if (!attendance) {
    throw new AttendanceServiceError(
      'Attendance record not found.',
      404
    );
  }

  // Admin correction is restricted to past dates.
  if (attendance.lectureDate >= getIndiaDate()) {
    throw new AttendanceServiceError(
      'Only historical attendance records can be corrected.',
      403
    );
  }

  attendance.status = status;
  attendance.correctedById = adminId;
  attendance.correctionReason = reason.trim();
  attendance.correctedAt = new Date();

  return attendanceRepo().save(attendance);
};


// ADMIN: GET ALL ATTENDANCE RECORDS WITH FILTERS
export const getAllAttendanceService = async (filters: {
  date?: string;
  departmentId?: number;
  semester?: number;
  subjectId?: number;
  studentId?: number;
  status?: AttendanceStatus;
  page?: number;
  limit?: number;
}) => {
  const {
    date,
    departmentId,
    semester,
    subjectId,
    studentId,
    status,
    page = 1,
    limit = 10,
  } = filters;

  // Validate pagination
  if (!Number.isInteger(page) || page < 1) {
    throw new AttendanceServiceError('Invalid page number.');
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new AttendanceServiceError(
      'Limit must be between 1 and 100.'
    );
  }

  // Validate optional IDs
  if (departmentId !== undefined) {
    validateId(departmentId, 'department ID');
  }

  if (subjectId !== undefined) {
    validateId(subjectId, 'subject ID');
  }

  if (studentId !== undefined) {
    validateId(studentId, 'student ID');
  }

  if (
    semester !== undefined &&
    (!Number.isInteger(semester) || semester < 1)
  ) {
    throw new AttendanceServiceError('Invalid semester.');
  }

  // Validate date
  if (date !== undefined) {
    const parsedDate = new Date(`${date}T00:00:00Z`);

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      Number.isNaN(parsedDate.getTime()) ||
      parsedDate.toISOString().slice(0, 10) !== date
    ) {
      throw new AttendanceServiceError(
        'Invalid date. Use YYYY-MM-DD format.'
      );
    }
  }

  // Validate attendance status
  if (
    status !== undefined &&
    !Object.values(AttendanceStatus).includes(status)
  ) {
    throw new AttendanceServiceError(
      'Status must be PRESENT or ABSENT.'
    );
  }

  const query = attendanceRepo()
    .createQueryBuilder('attendance')
    .leftJoinAndSelect('attendance.student', 'student')
    .leftJoinAndSelect('attendance.timetable', 'timetable')
    .leftJoinAndSelect('timetable.department', 'department')
    .leftJoinAndSelect('timetable.subject', 'subject');

  if (date) {
    query.andWhere('attendance.lectureDate = :date', { date });
  }

  if (departmentId !== undefined) {
    query.andWhere('timetable.departmentId = :departmentId', {
      departmentId,
    });
  }

  if (semester !== undefined) {
    query.andWhere('timetable.semester = :semester', {
      semester,
    });
  }

  if (subjectId !== undefined) {
    query.andWhere('timetable.subjectId = :subjectId', {
      subjectId,
    });
  }

  if (studentId !== undefined) {
    query.andWhere('attendance.studentId = :studentId', {
      studentId,
    });
  }

  if (status) {
    query.andWhere('attendance.status = :status', { status });
  }

  const [records, total] = await query
    .orderBy('attendance.lectureDate', 'DESC')
    .addOrderBy('attendance.id', 'DESC')
    .skip((page - 1) * limit)
    .take(limit)
    .getManyAndCount();

  const attendance = records.map((record) => ({
    id: record.id,
    lectureDate: record.lectureDate,
    status: record.status,
    student: {
      id: record.student.id,
      fullName: record.student.fullName,
      email: record.student.email,
    },
    timetable: {
      id: record.timetable.id,
      semester: record.timetable.semester,
      dayOfWeek: record.timetable.dayOfWeek,
      startTime: record.timetable.startTime,
      endTime: record.timetable.endTime,
      roomNumber: record.timetable.roomNumber,
    },
    department: {
      id: record.timetable.department.id,
      name: record.timetable.department.name,
    },
    subject: {
      id: record.timetable.subject.id,
      name: record.timetable.subject.name,
      code: record.timetable.subject.code,
    },
    markedById: record.markedById,
    correctedById: record.correctedById,
    correctionReason: record.correctionReason,
    correctedAt: record.correctedAt,
  }));

  return {
    attendance,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// ADMIN: GET STUDENT ATTENDANCE SUMMARY
export const getAdminStudentAttendanceSummaryService = async (
  studentId: number
) => {
  validateId(studentId, "student ID");

  // Admin can view inactive students too.
  const student = await userRepo().findOne({
    where: {
      id: studentId,
      role: UserRole.STUDENT,
    },
    select: {
      id: true,
      departmentId: true,
      semester: true,
    },
  });

  if (!student) {
    throw new AttendanceServiceError("Student not found.", 404);
  }

  if (!student.departmentId || !student.semester) {
    throw new AttendanceServiceError(
      "Student department or semester is not assigned."
    );
  }

  const subjects = await subjectRepo().find({
    where: {
      departmentId: student.departmentId,
      semester: student.semester,
      isActive: true,
    },
    order: { name: "ASC" },
  });

  const attendanceRecords = await attendanceRepo().find({
    where: { studentId },
    relations: {
      timetable: {
        subject: true,
      },
    },
  });

  const summary = subjects.map((subject) => {
    const records = attendanceRecords.filter(
      (record) => record.timetable.subjectId === subject.id
    );

    const totalLectures = records.length;
    const present = records.filter(
      (record) => record.status === AttendanceStatus.PRESENT
    ).length;
    const absent = records.filter(
      (record) => record.status === AttendanceStatus.ABSENT
    ).length;

    return {
      subjectId: subject.id,
      subjectName: subject.name,
      subjectCode: subject.code,
      totalLectures,
      present,
      absent,
      percentage:
        totalLectures > 0
          ? Number(((present / totalLectures) * 100).toFixed(2))
          : 0,
    };
  });

  const totalLectures = summary.reduce(
    (total, item) => total + item.totalLectures,
    0
  );
  const totalPresent = summary.reduce(
    (total, item) => total + item.present,
    0
  );
  const totalAbsent = summary.reduce(
    (total, item) => total + item.absent,
    0
  );

  return {
    overall: {
      totalLectures,
      present: totalPresent,
      absent: totalAbsent,
      percentage:
        totalLectures > 0
          ? Number(((totalPresent / totalLectures) * 100).toFixed(2))
          : 0,
    },
    count: summary.length,
    subjects: summary,
  };
};


// ADMIN: GET STUDENT ATTENDANCE HISTORY
export const getAdminStudentAttendanceHistoryService = async (
  studentId: number
) => {
  validateId(studentId, "student ID");

  const student = await userRepo().findOne({
    where: {
      id: studentId,
      role: UserRole.STUDENT,
    },
    select: { id: true },
  });

  if (!student) {
    throw new AttendanceServiceError("Student not found.", 404);
  }

  const records = await attendanceRepo().find({
    where: { studentId },
    relations: {
      timetable: {
        subject: true,
      },
    },
    order: {
      lectureDate: "DESC",
      id: "DESC",
    },
  });

  const attendance = records.map((record) => ({
    id: record.id,
    lectureDate: record.lectureDate,
    status: record.status,
    timetableId: record.timetableId,
    subject: {
      id: record.timetable.subject.id,
      name: record.timetable.subject.name,
      code: record.timetable.subject.code,
    },
    startTime: record.timetable.startTime,
    endTime: record.timetable.endTime,
    roomNumber: record.timetable.roomNumber,
  }));

  return {
    count: attendance.length,
    attendance,
  };
};

