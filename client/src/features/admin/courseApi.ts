
import api from "@/api/axios";

export type CourseLevel = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
export type CourseStatus = "DRAFT" | "PUBLISHED";

export interface CourseFaculty {
  id: number;
  fullName: string;
  email: string;
}

export interface Course {
  id: number;
  title: string;
  courseCode: string;
  description: string | null;
  thumbnail: string | null;
  category: string | null;
  level: CourseLevel;
  facultyId: number;
  faculty?: CourseFaculty;
  duration: number;
  status: CourseStatus;
  modules?: CourseModule[];
  createdAt: string;
  updatedAt: string;
}

export interface CourseModule {
  id: number;
  courseId: number;
  title: string;
  description: string | null;
  sequenceNumber: number;
  lessons?: {
    id: number;
    title: string;
    sequenceNumber: number;
  }[];
}

export interface CoursePayload {
  title: string;
  courseCode: string;
  description: string;
  thumbnail: string;
  category: string;
  level: CourseLevel;
  facultyId: number;
  duration: number;
}

export interface FacultyOption {
  id: number;
  fullName: string;
  email: string;
  role: "FACULTY";
  isActive: boolean;
}

export function normalizeList<T>(data: any, key: string): T[] {
  const result = data?.[key] ?? data?.data?.[key] ?? data?.data ?? [];
  return Array.isArray(result) ? result : [];
}

export async function getCourses(): Promise<Course[]> {
  const response = await api.get("/courses");
  return normalizeList<Course>(response.data, "data");
}

export async function getFaculty(): Promise<FacultyOption[]> {
  const response = await api.get("/admin/users?role=FACULTY");
  return normalizeList<FacultyOption>(response.data, "users");
}

export async function createCourse(payload: CoursePayload) {
  return api.post("/courses", payload);
}

export async function updateCourse(id: number, payload: CoursePayload) {
  return api.put(`/courses/${id}`, payload);
}

export async function updateCourseStatus(
  id: number,
  status: CourseStatus,
) {
  return api.patch(`/courses/${id}/status`, { status });
}

export async function deleteCourse(id: number) {
  return api.delete(`/courses/${id}`);
}

export async function getCourseById(id: number): Promise<Course> {
  const response = await api.get(`/courses/${id}`);
  return response.data?.data ?? response.data;
}


export const getCourseStudents = async (
  courseId: number
): Promise<any[]> => {
  const response = await api.get(
    `/admin/users?role=STUDENT&courseId=${courseId}`
  );

  return normalizeList<any>(response.data, "users");
};