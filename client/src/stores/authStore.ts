import { create } from "zustand";
import type { AuthUser } from "@/types/auth";

interface AuthState {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  setAuth: (token: string, user: AuthUser) => void;
  logout: () => void;
}

const getStoredUser = (): AuthUser | null => {
  try {
    const user = localStorage.getItem("college_erp_user");
    return user ? (JSON.parse(user) as AuthUser) : null;
  } catch {
    return null;
  }
};

const getStoredToken = () => localStorage.getItem("college_erp_token");

export const useAuthStore = create<AuthState>((set) => ({
  user: getStoredUser(),
  token: getStoredToken(),
  isAuthenticated: Boolean(getStoredToken() && getStoredUser()),

  setAuth: (token, user) => {
    localStorage.setItem("college_erp_token", token);
    localStorage.setItem("college_erp_user", JSON.stringify(user));

    set({ token, user, isAuthenticated: true });
  },

  logout: () => {
    localStorage.removeItem("college_erp_token");
    localStorage.removeItem("college_erp_user");

    set({ token: null, user: null, isAuthenticated: false });
  },
}));