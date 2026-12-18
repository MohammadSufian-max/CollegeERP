import bcrypt from 'bcrypt';
import { AppDataSource } from '../config/database';
import { User, UserRole } from '../entities/User';
import { Department } from '../entities/Department';
import { Enrollment } from '../entities/Enrollment';
import { Lesson } from '../entities/Lesson';
import { LessonProgress } from '../entities/LessonProgress';

export class AdminServiceError extends Error {
  constructor(
    message: string,
    public statusCode: number = 400
  ) {
    super(message);
    this.name = 'AdminServiceError';
  }
}

const userRepository = () => AppDataSource.getRepository(User);

const departmentRepository = () =>
  AppDataSource.getRepository(Department);

const enrollmentRepository = () =>
  AppDataSource.getRepository(Enrollment);

const lessonRepository = () =>
  AppDataSource.getRepository(Lesson);

const lessonProgressRepository = () =>
  AppDataSource.getRepository(LessonProgress);

// CREATE FACULTY OR STUDENT
export const createUserService = async (data: {
  fullName: unknown;
  email: unknown;
  password: unknown;
  role: unknown;
  departmentId?: unknown;
  semester?: unknown;
}) => {
  const {
    fullName,
    email,
    password,
    role,
    departmentId,
    semester,
  } = data;

  if (
    typeof fullName !== 'string' ||
    !fullName.trim() ||
    typeof email !== 'string' ||
    !email.trim() ||
    typeof password !== 'string' ||
    !password ||
    !role
  ) {
    throw new AdminServiceError(
      'Full name, email, password and role are required'
    );
  }

  if (
    ![UserRole.FACULTY, UserRole.STUDENT].includes(
      role as UserRole
    )
  ) {
    throw new AdminServiceError(
      'Only Faculty and Student accounts can be created here'
    );
  }

  if (password.length < 8) {
    throw new AdminServiceError(
      'Password must be at least 8 characters long'
    );
  }

  let parsedDepartmentId: number | null = null;
  let parsedSemester: number | null = null;

  // Department validation for both students and faculty.
  if (role === UserRole.STUDENT || role === UserRole.FACULTY) {
    parsedDepartmentId = Number(departmentId);

    if (
      !Number.isInteger(parsedDepartmentId) ||
      parsedDepartmentId <= 0
    ) {
      throw new AdminServiceError(
        `Valid departmentId is required for ${
          role === UserRole.STUDENT ? 'students' : 'faculty'
        }`
      );
    }

    const department = await departmentRepository().findOne({
      where: {
        id: parsedDepartmentId,
        isActive: true,
      },
    });

    if (!department) {
      throw new AdminServiceError(
        'Active department not found',
        404
      );
    }
  }

  // Semester validation is only required for students.
  if (role === UserRole.STUDENT) {
    parsedSemester = Number(semester);

    if (
      !Number.isInteger(parsedSemester) ||
      parsedSemester < 1 ||
      parsedSemester > 8
    ) {
      throw new AdminServiceError(
        'Student semester must be between 1 and 8'
      );
    }
  }

  const normalizedEmail = email.trim().toLowerCase();

  const existingUser = await userRepository().findOne({
    where: { email: normalizedEmail },
  });

  if (existingUser) {
    throw new AdminServiceError(
      'A user with this email already exists',
      409
    );
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  const user = userRepository().create({
    fullName: fullName.trim(),
    email: normalizedEmail,
    password: hashedPassword,
    role: role as UserRole,
    departmentId: parsedDepartmentId,
    semester: parsedSemester,
    isActive: true,
  });

  const savedUser = await userRepository().save(user);

  return {
    id: savedUser.id,
    fullName: savedUser.fullName,
    email: savedUser.email,
    role: savedUser.role,
    departmentId: savedUser.departmentId,
    semester: savedUser.semester,
    isActive: savedUser.isActive,
  };
};

// GET ALL USERS

export const getAllUsersService = async (
  role?: string,
  courseId?: number
) => {
  if (
    role &&
    !Object.values(UserRole).includes(role as UserRole)
  ) {
    throw new AdminServiceError('Invalid user role');
  }

  // COURSE-WISE ENROLLED STUDENTS
  if (courseId !== undefined) {
    if (!Number.isInteger(courseId) || courseId <= 0) {
      throw new AdminServiceError('Invalid course ID');
    }

    if (role && role !== UserRole.STUDENT) {
      throw new AdminServiceError(
        'Course-wise filtering is only available for students'
      );
    }

    const enrollments = await enrollmentRepository().find({
      where: { courseId },
      relations: {
        student: {
          department: true,
          roleAssignments: {
            role: true,
          },
        },
      },
      order: {
        enrolledAt: 'DESC',
      },
    });

    const lessons = await lessonRepository().find({
      where: { courseId },
      order: {
        sequenceNumber: 'ASC',
      },
    });

    const users = await Promise.all(
      enrollments.map(async (enrollment) => {
        const student = enrollment.student;

        const completedProgress =
          await lessonProgressRepository().find({
            where: {
              studentId: student.id,
              courseId,
              isCompleted: true,
            },
          });

        const completedLessonIds = new Set(
          completedProgress.map((progress) => progress.lessonId)
        );

        const totalLessons = lessons.length;
        const completedLessons = completedLessonIds.size;
        const pendingLessons = Math.max(
          totalLessons - completedLessons,
          0
        );

        const progressPercentage =
          totalLessons > 0
            ? Math.round(
                (completedLessons / totalLessons) * 100
              )
            : 0;

        return {
          id: student.id,
          fullName: student.fullName,
          email: student.email,
          role: student.role,
          departmentId: student.departmentId,
          departmentName: student.department?.name ?? null,
          semester: student.semester,
          isActive: student.isActive,
          createdAt: student.createdAt,

          roleAssignments: (student.roleAssignments ?? []).map(
            (assignment) => ({
              id: assignment.id,
              role: {
                id: assignment.role.id,
                name: assignment.role.name,
                description: assignment.role.description,
                isSystem: assignment.role.isSystem,
                isActive: assignment.role.isActive,
              },
            })
          ),

          enrollment: {
            id: enrollment.id,
            status: enrollment.status,
            enrolledAt: enrollment.enrolledAt,
          },

          totalLessons,
          completedLessons,
          pendingLessons,
          progressPercentage,

          lessons: lessons.map((lesson) => {
            const progress = completedProgress.find(
              (item) => item.lessonId === lesson.id
            );

            return {
              id: lesson.id,
              title: lesson.title,
              sequenceNumber: lesson.sequenceNumber,
              isCompleted: completedLessonIds.has(lesson.id),
              completedAt: progress?.completedAt ?? null,
            };
          }),
        };
      })
    );

    return users;
  }

  // EXISTING ALL USERS BEHAVIOUR
  const users = await userRepository().find({
    where: role ? { role: role as UserRole } : {},
    relations: {
      department: true,
      roleAssignments: {
        role: true,
      },
    },
    order: {
      createdAt: 'DESC',
    },
  });

  return users.map((user) => ({
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    departmentId: user.departmentId,
    departmentName: user.department?.name ?? null,
    semester: user.semester,
    isActive: user.isActive,
    createdAt: user.createdAt,

    roleAssignments: (user.roleAssignments ?? []).map(
      (assignment) => ({
        id: assignment.id,
        role: {
          id: assignment.role.id,
          name: assignment.role.name,
          description: assignment.role.description,
          isSystem: assignment.role.isSystem,
          isActive: assignment.role.isActive,
        },
      })
    ),
  }));
};

// GET USER BY ID
export const getUserByIdService = async (id: number) => {
  if (!Number.isInteger(id) || id <= 0) {
    throw new AdminServiceError('Invalid user ID');
  }

  const user = await userRepository().findOne({
    where: { id },
    relations: {
      department: true,
    },
  });

  if (!user) {
    throw new AdminServiceError('User not found', 404);
  }

  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    departmentId: user.departmentId,
    departmentName: user.department?.name ?? null,
    semester: user.semester,
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    phone: user.phone,
    enrollmentNo: user.enrollmentNo,
  };
};

// UPDATE STUDENT DEPARTMENT AND SEMESTER
export const updateStudentAcademicDetailsService = async (
  id: number,
  data: {
    departmentId: unknown;
    semester: unknown;
  }
) => {
  if (!Number.isInteger(id) || id <= 0) {
    throw new AdminServiceError('Invalid student ID');
  }

  const parsedDepartmentId = Number(data.departmentId);
  const parsedSemester = Number(data.semester);

  if (
    !Number.isInteger(parsedDepartmentId) ||
    parsedDepartmentId <= 0
  ) {
    throw new AdminServiceError(
      'Valid departmentId is required'
    );
  }

  if (
    !Number.isInteger(parsedSemester) ||
    parsedSemester < 1 ||
    parsedSemester > 8
  ) {
    throw new AdminServiceError(
      'Semester must be between 1 and 8'
    );
  }

  const repository = userRepository();

  const student = await repository.findOne({
    where: {
      id,
      role: UserRole.STUDENT,
    },
  });

  if (!student) {
    throw new AdminServiceError('Student not found', 404);
  }

  const department = await departmentRepository().findOne({
    where: {
      id: parsedDepartmentId,
      isActive: true,
    },
  });

  if (!department) {
    throw new AdminServiceError(
      'Active department not found',
      404
    );
  }

  student.departmentId = parsedDepartmentId;
  student.semester = parsedSemester;

  await repository.save(student);

  return {
    id: student.id,
    fullName: student.fullName,
    email: student.email,
    departmentId: student.departmentId,
    departmentName: department.name,
    semester: student.semester,
  };
};

// UPDATE COMPLETE STUDENT PROFILE
export const updateStudentProfileService = async (
  id: number,
  data: {
    fullName: unknown;
    email: unknown;
    phone?: unknown;
    enrollmentNo?: unknown;
    departmentId: unknown;
    semester: unknown;
  }
) => {
  if (!Number.isInteger(id) || id <= 0) {
    throw new AdminServiceError('Invalid student ID');
  }

  const fullName =
    typeof data.fullName === 'string'
      ? data.fullName.trim()
      : '';

  const email =
    typeof data.email === 'string'
      ? data.email.trim().toLowerCase()
      : '';

  const phone =
    typeof data.phone === 'string'
      ? data.phone.trim()
      : '';

  const enrollmentNo =
    typeof data.enrollmentNo === 'string'
      ? data.enrollmentNo.trim()
      : '';

  const departmentId = Number(data.departmentId);
  const semester = Number(data.semester);

  if (!fullName || fullName.length > 100) {
    throw new AdminServiceError(
      'Full name is required and must not exceed 100 characters'
    );
  }

  if (
    !email ||
    email.length > 150 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    throw new AdminServiceError(
      'Please provide a valid email address'
    );
  }

  if (phone && phone.length > 20) {
    throw new AdminServiceError(
      'Phone number must not exceed 20 characters'
    );
  }

  if (enrollmentNo && enrollmentNo.length > 50) {
    throw new AdminServiceError(
      'Enrollment number must not exceed 50 characters'
    );
  }

  if (
    !Number.isInteger(departmentId) ||
    departmentId <= 0
  ) {
    throw new AdminServiceError(
      'Valid departmentId is required'
    );
  }

  if (
    !Number.isInteger(semester) ||
    semester < 1 ||
    semester > 8
  ) {
    throw new AdminServiceError(
      'Semester must be between 1 and 8'
    );
  }

  const repository = userRepository();

  const student = await repository.findOne({
    where: { id, role: UserRole.STUDENT },
  });

  if (!student) {
    throw new AdminServiceError(
      'Student not found',
      404
    );
  }

  const existingEmail = await repository.findOne({
    where: { email },
  });

  if (existingEmail && existingEmail.id !== id) {
    throw new AdminServiceError(
      'A user with this email already exists',
      409
    );
  }

  if (enrollmentNo) {
    const existingEnrollment = await repository.findOne({
      where: { enrollmentNo },
    });

    if (
      existingEnrollment &&
      existingEnrollment.id !== id
    ) {
      throw new AdminServiceError(
        'This enrollment number is already assigned',
        409
      );
    }
  }

  const department = await departmentRepository().findOne({
    where: {
      id: departmentId,
      isActive: true,
    },
  });

  if (!department) {
    throw new AdminServiceError(
      'Active department not found',
      404
    );
  }

  student.fullName = fullName;
  student.email = email;
  student.phone = phone || null;
  student.enrollmentNo = enrollmentNo || null;
  student.departmentId = departmentId;
  student.semester = semester;

  const savedStudent = await repository.save(student);

  return {
    id: savedStudent.id,
    fullName: savedStudent.fullName,
    email: savedStudent.email,
    phone: savedStudent.phone,
    enrollmentNo: savedStudent.enrollmentNo,
    role: savedStudent.role,
    departmentId: savedStudent.departmentId,
    departmentName: department.name,
    semester: savedStudent.semester,
    isActive: savedStudent.isActive,
  };
};

// ACTIVATE OR DEACTIVATE USER
export const updateUserStatusService = async (
  id: number,
  isActive: unknown,
  currentUserId: number
) => {
  if (!Number.isInteger(id) || id <= 0) {
    throw new AdminServiceError('Invalid user ID');
  }

  if (typeof isActive !== 'boolean') {
    throw new AdminServiceError(
      'isActive must be true or false'
    );
  }

  if (currentUserId === id && !isActive) {
    throw new AdminServiceError(
      'You cannot deactivate your own account'
    );
  }

  const repository = userRepository();

  const user = await repository.findOne({
    where: { id },
  });

  if (!user) {
    throw new AdminServiceError(
      'User not found',
      404
    );
  }

  user.isActive = isActive;

  await repository.save(user);

  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
  };
};

// UPDATE FACULTY PROFILE
export const updateFacultyProfileService = async (
  id: number,
  data: {
    fullName: unknown;
    email: unknown;
    departmentId: unknown;
  }
) => {
  if (!Number.isInteger(id) || id <= 0) {
    throw new AdminServiceError(
      'Invalid faculty ID'
    );
  }

  const fullName =
    typeof data.fullName === 'string'
      ? data.fullName.trim()
      : '';

  const email =
    typeof data.email === 'string'
      ? data.email.trim().toLowerCase()
      : '';

  if (!fullName || fullName.length > 100) {
    throw new AdminServiceError(
      'Full name is required and must not exceed 100 characters'
    );
  }

  if (
    !email ||
    email.length > 150 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    throw new AdminServiceError(
      'Please provide a valid email address'
    );
  }

  const departmentId = Number(data.departmentId);

  if (
    !Number.isInteger(departmentId) ||
    departmentId <= 0
  ) {
    throw new AdminServiceError(
      'Valid departmentId is required'
    );
  }

  const repository = userRepository();

  const faculty = await repository.findOne({
    where: {
      id,
      role: UserRole.FACULTY,
    },
    relations: {
      department: true,
    },
  });

  if (!faculty) {
    throw new AdminServiceError(
      'Faculty not found',
      404
    );
  }

  const existingEmail = await repository.findOne({
    where: { email },
  });

  if (existingEmail && existingEmail.id !== id) {
    throw new AdminServiceError(
      'A user with this email already exists',
      409
    );
  }

  const department = await departmentRepository().findOne({
    where: {
      id: departmentId,
      isActive: true,
    },
  });

  if (!department) {
    throw new AdminServiceError(
      'Active department not found',
      404
    );
  }

faculty.fullName = fullName;
faculty.email = email;
faculty.departmentId = departmentId;
faculty.department = department;

await repository.save(faculty);

const savedFaculty = await repository.findOne({
  where: {
    id,
    role: UserRole.FACULTY,
  },
  relations: {
    department: true,
  },
});

if (!savedFaculty) {
  throw new AdminServiceError('Faculty not found after update', 404);
}

return {
  id: savedFaculty.id,
  fullName: savedFaculty.fullName,
  email: savedFaculty.email,
  role: savedFaculty.role,
  departmentId: savedFaculty.departmentId,
  departmentName: savedFaculty.department?.name ?? null,
  department: savedFaculty.department
    ? {
        id: savedFaculty.department.id,
        name: savedFaculty.department.name,
      }
    : null,
  isActive: savedFaculty.isActive,
  createdAt: savedFaculty.createdAt,
  updatedAt: savedFaculty.updatedAt,
};
};