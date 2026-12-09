import api from "@/api/axios";
import { useQuery } from "@tanstack/react-query";

// ============================================
// STUDENT TIMETABLE
// ============================================

export interface TimetableItem {
  id: number;
  departmentId: number;
  departmentName?: string;
  semester: number;
  subjectId: number;
  subjectName?: string;
  subjectCode?: string;
  facultyId: number;
  facultyName?: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  roomNumber: string;
  isActive: boolean;
  createdAt: string;
}

export interface StudentTimetableResponse {
  success: boolean;
  count: number;
  departmentId: number;
  semester: number;
  timetables: TimetableItem[];
}

export const getStudentTimetable =
  async (): Promise<StudentTimetableResponse> => {
    const response = await api.get<StudentTimetableResponse>(
      "/student/timetable"
    );

    return response.data;
  };

export const useStudentTimetable = () => {
  return useQuery({
    queryKey: ["student", "timetable"],
    queryFn: getStudentTimetable,
  });
};

// ============================================
// STUDENT ATTENDANCE
// ============================================

export type AttendanceStatus = "PRESENT" | "ABSENT";

export interface StudentAttendanceItem {
  id: number;
  lectureDate: string;
  status: AttendanceStatus;
  timetableId: number;
  subject: {
    id: number;
    name: string;
    code: string;
  };
  startTime: string;
  endTime: string;
  roomNumber: string;
}

export interface StudentAttendanceResponse {
  count: number;
  attendance: StudentAttendanceItem[];
}

export const getStudentAttendance =
  async (): Promise<StudentAttendanceResponse> => {
    const response = await api.get<StudentAttendanceResponse>(
      "/student/attendance"
    );

    return response.data;
  };

export const useStudentAttendance = () => {
  return useQuery({
    queryKey: ["student", "attendance"],
    queryFn: getStudentAttendance,
  });
};

// ============================================
// STUDENT MARKS & RESULTS
// ============================================

export interface StudentMark {
  id: number;
  studentId: number;
  subjectId: number;
  facultyId: number;
  assessmentName: string;
  assessmentType:
    | "INTERNAL"
    | "MID_TERM"
    | "END_TERM"
    | "ASSIGNMENT"
    | "PRACTICAL";
  maxMarks: number | string;
  obtainedMarks: number | string;
  status: "APPROVED";
  reviewRemarks: string | null;
  submittedAt: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
  subject: {
    id: number;
    name: string;
    code: string;
  };
  faculty: {
    id: number;
    fullName: string;
  };
  reviewedBy: {
    id: number;
    fullName: string;
  } | null;
}

export interface StudentMarksResponse {
  success: boolean;
  count: number;
  marks: StudentMark[];
}

interface StudentMarksApiResponse {
  success: boolean;
  message: string;
  data:
    | StudentMark[]
    | {
        count?: number;
        marks?: StudentMark[];
      };
}

export const getStudentMarks =
  async (): Promise<StudentMarksResponse> => {
    const response = await api.get<StudentMarksApiResponse>(
      "/student/marks"
    );

    const result = response.data.data;

    const marks = Array.isArray(result)
      ? result
      : result?.marks ?? [];

    return {
      success: response.data.success,
      count: Array.isArray(result)
        ? marks.length
        : result?.count ?? marks.length,
      marks,
    };
  };

export const useStudentMarks = () => {
  return useQuery({
    queryKey: ["student", "marks"],
    queryFn: getStudentMarks,
  });
};