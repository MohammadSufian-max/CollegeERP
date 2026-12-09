
import api from "@/api/axios";

export interface AdminUser {
  id: number;
  fullName: string;
  email: string;
  role: "ADMIN" | "FACULTY" | "STUDENT";
  isActive: boolean;
}

export interface Department {
  id: number;
  name: string;
  code?: string;
  isActive: boolean;
}

export interface Subject {
  id: number;
  name: string;
  code?: string;
  isActive: boolean;
}

interface ListResponse {
  success: boolean;
  count: number;
  [key: string]: unknown;
}

const extractList = <T,>(
  response: ListResponse,
  key: string
): T[] => {
  const data = response[key];

  return Array.isArray(data) ? (data as T[]) : [];
};

export const getAdminDashboardData = async () => {
  const [usersResponse, departmentsResponse, subjectsResponse] =
    await Promise.all([
      api.get<ListResponse>("/admin/users"),
      api.get<ListResponse>("/departments"),
      api.get<ListResponse>("/subjects"),
    ]);

  const users = extractList<AdminUser>(usersResponse.data, "users");

  const departments = extractList<Department>(
    departmentsResponse.data,
    "departments"
  );

  const subjects = extractList<Subject>(
    subjectsResponse.data,
    "subjects"
  );

  return {
    totalStudents: users.filter((user) => user.role === "STUDENT").length,
    totalFaculty: users.filter((user) => user.role === "FACULTY").length,
    totalDepartments: departments.length,
    totalSubjects: subjects.length,

    activeStudents: users.filter(
      (user) => user.role === "STUDENT" && user.isActive
    ).length,

    activeFaculty: users.filter(
      (user) => user.role === "FACULTY" && user.isActive
    ).length,

    departments,
    subjects,
  };
};
