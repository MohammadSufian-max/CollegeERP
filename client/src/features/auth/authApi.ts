import api from "@/api/axios";
import type { LoginPayload, LoginResponse, AuthUser } from "@/types/auth";

export const loginUser = async (
  payload: LoginPayload
): Promise<LoginResponse> => {
  const response = await api.post<LoginResponse>("/auth/login", payload);
  return response.data;
};

export const getCurrentUser = async (): Promise<AuthUser> => {
  const response = await api.get<{ user: AuthUser }>("/auth/me");
  return response.data.user;
};