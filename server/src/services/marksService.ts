
import { AppDataSource } from '../config/database';
import { In } from 'typeorm';

import {
  Marks,
  AssessmentType,
  MarksStatus,
} from '../entities/Marks';

import { User, UserRole } from '../entities/User';
import { Subject } from '../entities/Subject';
import { FacultySubject } from '../entities/FacultySubject';

class ServiceError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = 'ServiceError';
    this.statusCode = statusCode;
  }
}

const marksRepository = () => AppDataSource.getRepository(Marks);
const userRepository = () => AppDataSource.getRepository(User);
const subjectRepository = () => AppDataSource.getRepository(Subject);

const facultySubjectRepository = () =>
  AppDataSource.getRepository(FacultySubject);

// Remove password hashes from related user objects
const sanitizeMarks = (mark: Marks) => {
  const sanitizeUser = (user: User | null | undefined) => {
    if (!user) return user;

    const { password, ...safeUser } = user;
    return safeUser;
  };

  return {
    ...mark,
    student: sanitizeUser(mark.student),
    faculty: sanitizeUser(mark.faculty),
    reviewedBy: sanitizeUser(mark.reviewedBy),
  };
};

// Validate obtained marks
const validateMarks = (
  obtainedMarks: number,
  maxMarks: number
) => {
  if (!Number.isFinite(maxMarks) || maxMarks <= 0) {
    throw new ServiceError(
      'Maximum marks must be greater than zero.'
    );
  }

  if (
    !Number.isFinite(obtainedMarks) ||
    obtainedMarks < 0 ||
    obtainedMarks > maxMarks
  ) {
    throw new ServiceError(
      'Obtained marks must be between 0 and maximum marks.'
    );
  }
};

// Check whether faculty is assigned to the subject
const validateFacultyAssignment = async (
  facultyId: number,
  subjectId: number
) => {
  const assignment = await facultySubjectRepository().findOne({
    where: {
      facultyId,
      subjectId,
    },
  });

  if (!assignment) {
    throw new ServiceError(
      'You are not assigned to this subject.',
      403
    );
  }
};

// Get active subject
const getEligibleSubject = async (subjectId: number) => {
  const subject = await subjectRepository().findOne({
    where: {
      id: subjectId,
      isActive: true,
    },
    relations: {
      department: true,
    },
  });

  if (!subject) {
    throw new ServiceError(
      'Subject not found or inactive.',
      404
    );
  }

  return subject;
};

// FACULTY: Create or update draft marks
export const createOrUpdateDraftMarksService = async (
  facultyId: number,
  data: {
    subjectId: number;
    assessmentName: string;
    assessmentType: AssessmentType;
    maxMarks: number;
    students: {
      studentId: number;
      obtainedMarks: number;
    }[];
  }
) => {
  const {
    subjectId,
    assessmentName,
    assessmentType,
    maxMarks,
    students,
  } = data;

  if (
    !assessmentName?.trim() ||
    assessmentName.trim().length > 100
  ) {
    throw new ServiceError(
      'Assessment name is required and must not exceed 100 characters.'
    );
  }

  if (!Object.values(AssessmentType).includes(assessmentType)) {
    throw new ServiceError('Invalid assessment type.');
  }

  if (!Array.isArray(students) || students.length === 0) {
    throw new ServiceError(
      'At least one student marks entry is required.'
    );
  }

  if (students.length > 200) {
    throw new ServiceError(
      'Maximum 200 students can be processed at once.'
    );
  }

  const studentIds = students.map((item) =>
    Number(item.studentId)
  );

  if (
    studentIds.some(
      (id) => !Number.isInteger(id) || id <= 0
    ) ||
    new Set(studentIds).size !== studentIds.length
  ) {
    throw new ServiceError(
      'Student IDs must be valid and unique in the request.'
    );
  }

  await validateFacultyAssignment(facultyId, subjectId);

  const subject = await getEligibleSubject(subjectId);

  for (const item of students) {
    validateMarks(
      Number(item.obtainedMarks),
      Number(maxMarks)
    );
  }

  return AppDataSource.transaction(async (manager) => {
    const userRepo = manager.getRepository(User);
    const marksRepo = manager.getRepository(Marks);

    const eligibleStudents = await userRepo.find({
      where: {
        id: In(studentIds),
        role: UserRole.STUDENT,
        departmentId: subject.departmentId,
        semester: subject.semester,
        isActive: true,
      },
    });

    if (eligibleStudents.length !== studentIds.length) {
      throw new ServiceError(
        'One or more students are invalid or not eligible for this subject.'
      );
    }

    const savedMarks: Marks[] = [];

    for (const item of students) {
      const existing = await marksRepo.findOne({
        where: {
          studentId: Number(item.studentId),
          subjectId,
          assessmentName: assessmentName.trim(),
        },
      });

      if (
        existing &&
        existing.status !== MarksStatus.DRAFT &&
        existing.status !== MarksStatus.REJECTED
      ) {
        throw new ServiceError(
          `Marks for student ID ${item.studentId} have already been submitted or approved.`
        );
      }

      const mark = existing ?? marksRepo.create();

      mark.studentId = Number(item.studentId);
      mark.subjectId = subjectId;
      mark.facultyId = facultyId;
      mark.assessmentName = assessmentName.trim();
      mark.assessmentType = assessmentType;
      mark.maxMarks = Number(maxMarks);
      mark.obtainedMarks = Number(item.obtainedMarks);
      mark.status = MarksStatus.DRAFT;

      if (existing?.status === MarksStatus.REJECTED) {
        mark.reviewedById = null;
        mark.reviewRemarks = null;
        mark.reviewedAt = null;
        mark.submittedAt = null;
      }

      savedMarks.push(await marksRepo.save(mark));
    }

    return savedMarks;
  });
};

// FACULTY: Get marks entered by logged-in faculty
export const getFacultyMarksService = async (
  facultyId: number,
  subjectId?: number
) => {
  const query = marksRepository()
    .createQueryBuilder('marks')
    .leftJoinAndSelect('marks.student', 'student')
    .leftJoinAndSelect('marks.subject', 'subject')
    .where('marks.facultyId = :facultyId', {
      facultyId,
    });

  if (subjectId !== undefined) {
    await validateFacultyAssignment(facultyId, subjectId);

    query.andWhere('marks.subjectId = :subjectId', {
      subjectId,
    });
  }

  const result = await query
    .orderBy('marks.updatedAt', 'DESC')
    .getMany();

  return result.map(sanitizeMarks);
};

// FACULTY: Submit draft marks for an assessment
export const submitMarksService = async (
  facultyId: number,
  subjectId: number,
  assessmentName: string
) => {
  if (!assessmentName?.trim()) {
    throw new ServiceError('Assessment name is required.');
  }

  await validateFacultyAssignment(facultyId, subjectId);

  const assessment = await marksRepository().find({
    where: {
      facultyId,
      subjectId,
      assessmentName: assessmentName.trim(),
      status: MarksStatus.DRAFT,
    },
  });

  if (assessment.length === 0) {
    throw new ServiceError(
      'No draft marks found for this assessment.',
      404
    );
  }

  const assessmentIds = assessment.map((item) => item.id);

  await marksRepository().update(
    {
      id: In(assessmentIds),
    },
    {
      status: MarksStatus.SUBMITTED,
      submittedAt: new Date(),
      reviewedById: null,
      reviewRemarks: null,
      reviewedAt: null,
    }
  );

  const result = await marksRepository().find({
    where: {
      id: In(assessmentIds),
    },
    relations: {
      student: true,
      subject: true,
    },
  });

  return result.map(sanitizeMarks);
};

// ADMIN: Get all submitted marks awaiting review
export const getPendingMarksForAdminService = async () => {
  const result = await marksRepository().find({
    where: {
      status: MarksStatus.SUBMITTED,
    },
    relations: {
      student: true,
      subject: true,
      faculty: true,
    },
    order: {
      submittedAt: 'ASC',
    },
  });

  return result.map(sanitizeMarks);
};

// ADMIN: Approve or reject submitted marks
export const reviewMarksService = async (
  adminId: number,
  subjectId: number,
  assessmentName: string,
  decision: 'APPROVED' | 'REJECTED',
  remarks?: string
) => {
  if (!['APPROVED', 'REJECTED'].includes(decision)) {
    throw new ServiceError(
      'Decision must be APPROVED or REJECTED.'
    );
  }

  if (!assessmentName?.trim()) {
    throw new ServiceError('Assessment name is required.');
  }

  if (remarks && remarks.length > 500) {
    throw new ServiceError(
      'Review remarks must not exceed 500 characters.'
    );
  }

  const admin = await userRepository().findOne({
    where: {
      id: adminId,
      role: UserRole.ADMIN,
      isActive: true,
    },
  });

  if (!admin) {
    throw new ServiceError(
      'Admin not found or inactive.',
      403
    );
  }

  const submittedMarks = await marksRepository().find({
    where: {
      subjectId,
      assessmentName: assessmentName.trim(),
      status: MarksStatus.SUBMITTED,
    },
  });

  if (submittedMarks.length === 0) {
    throw new ServiceError(
      'No submitted marks found for this assessment.',
      404
    );
  }

  const submittedIds = submittedMarks.map(
    (item) => item.id
  );

  await marksRepository().update(
    {
      id: In(submittedIds),
    },
    {
      status:
        decision === 'APPROVED'
          ? MarksStatus.APPROVED
          : MarksStatus.REJECTED,
      reviewedById: adminId,
      reviewRemarks: remarks?.trim() || null,
      reviewedAt: new Date(),
    }
  );

  // Fetch the updated records using their IDs
  const result = await marksRepository().find({
    where: {
      id: In(submittedIds),
    },
    relations: {
      student: true,
      subject: true,
      faculty: true,
      reviewedBy: true,
    },
  });

  return result.map(sanitizeMarks);
};

// STUDENT: Get only approved marks
export const getStudentMarksService = async (
  studentId: number
) => {
  const result = await marksRepository().find({
    where: {
      studentId,
      status: MarksStatus.APPROVED,
    },
    relations: {
      subject: true,
      faculty: true,
      reviewedBy: true,
    },
    order: {
      updatedAt: 'DESC',
    },
  });

  return result.map(sanitizeMarks);
};
