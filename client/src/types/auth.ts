export type UserRole = "ADMIN" | "FACULTY" | "STUDENT";

export interface AuthUser {
  id: number;
  fullName: string;
  email: string;
  role: "ADMIN" | "FACULTY" | "STUDENT";
  isActive: boolean;
  phone: string | null;
  enrollmentNo: string | null;
  departmentId: number | null;
  semester: number | null;
  createdAt: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  token: string;
  user: AuthUser;
}