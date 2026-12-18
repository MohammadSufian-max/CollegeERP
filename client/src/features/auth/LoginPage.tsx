import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { AxiosError } from "axios";
import {
  GraduationCap,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  BookOpen,
  Users,
  Copy,
} from "lucide-react";

import { loginUser } from "./authApi";
import { useAuthStore } from "@/stores/authStore";
import type { LoginResponse, UserRole } from "@/types/auth";

const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const roleRoutes: Record<UserRole, string> = {
  ADMIN: "/admin",
  FACULTY: "/faculty",
  STUDENT: "/student",
};

export default function LoginPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const loginMutation = useMutation<
    LoginResponse,
    AxiosError<{ message?: string }>,
    LoginFormValues
  >({
    mutationFn: loginUser,

    onSuccess: (data) => {
      setAuth(data.token, data.user);
      navigate(roleRoutes[data.user.role], { replace: true });
    },
  });

  const onSubmit = (values: LoginFormValues) => {
    loginMutation.mutate(values);
  };

  const copyDemoCredentials = async () => {
  const credentials =
    "Email: admin@collegeerp.com\nPassword: Admin@123456789";

  await navigator.clipboard.writeText(credentials);
};

  const errorMessage =
    loginMutation.error?.response?.data?.message ||
    (loginMutation.error
      ? "Unable to login. Please check your credentials."
      : "");

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#080E1B] px-4 py-10 text-white">
      {/* Background effects */}
      <div className="pointer-events-none absolute -left-40 -top-40 h-96 w-96 rounded-full bg-cyan-500/10 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-40 -right-20 h-96 w-96 rounded-full bg-violet-600/15 blur-[120px]" />

      <div className="relative grid w-full max-w-6xl overflow-hidden rounded-3xl border border-slate-700/70 bg-[#101A2B]/90 shadow-2xl shadow-black/40 lg:grid-cols-2">
        {/* Left panel */}
        <section className="relative hidden min-h-[680px] flex-col justify-between overflow-hidden border-r border-slate-700/70 bg-gradient-to-br from-[#10243A] via-[#101A2B] to-[#171333] p-12 lg:flex">
          <div className="absolute -right-24 top-20 h-72 w-72 rounded-full border border-cyan-400/10" />
          <div className="absolute -right-12 top-32 h-48 w-48 rounded-full border border-violet-400/10" />

          <div className="relative flex items-center gap-3">
            <div className="rounded-xl bg-cyan-400/10 p-3 text-cyan-300 ring-1 ring-cyan-300/20">
              <GraduationCap size={30} />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-wide">
                College ERP
              </h1>
              <p className="text-xs text-slate-400">
                Campus Management System
              </p>
            </div>
          </div>

          <div className="relative space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/5 px-4 py-2 text-xs font-medium text-cyan-300">
              <span className="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_10px_#06D6E9]" />
              One platform. Every possibility.
            </div>

            <h2 className="max-w-lg text-4xl font-bold leading-tight xl:text-5xl">
              Your campus,
              <br />
              <span className="bg-gradient-to-r from-cyan-300 via-blue-400 to-violet-400 bg-clip-text text-transparent">
                connected.
              </span>
            </h2>

            <p className="max-w-md leading-7 text-slate-400">
              Access academics, attendance, results and campus
              resources through one unified platform.
            </p>

            <div className="grid max-w-md grid-cols-3 gap-3 pt-5">
              {[
                { icon: BookOpen, label: "Academics" },
                { icon: Users, label: "Community" },
                { icon: ShieldCheck, label: "Secure Access" },
              ].map(({ icon: Icon, label }) => (
                <div
                  key={label}
                  className="rounded-xl border border-slate-700/70 bg-white/[0.03] p-4"
                >
                  <Icon className="mb-3 text-cyan-300" size={21} />
                  <p className="text-xs text-slate-300">{label}</p>
                </div>
              ))}
            </div>
          </div>

          <p className="relative text-xs text-slate-500">
            © 2026 College ERP. All rights reserved.
          </p>
        </section>

        {/* Right panel */}
        <section className="flex min-h-[680px] items-center justify-center p-7 sm:p-12">
          <div className="w-full max-w-md">
            <div className="mb-10 lg:hidden">
              <div className="mb-3 inline-flex rounded-xl bg-cyan-400/10 p-3 text-cyan-300">
                <GraduationCap size={30} />
              </div>
              <h1 className="text-xl font-bold">College ERP</h1>
              <p className="text-sm text-slate-400">
                Campus Management System
              </p>
            </div>

            <div className="mb-8">
              <p className="mb-3 text-sm font-medium text-cyan-300">
                WELCOME BACK
              </p>
              <h2 className="text-3xl font-bold tracking-tight">
                Sign in to your account
              </h2>
              <p className="mt-3 text-sm leading-6 text-slate-400">
                Enter your credentials to access your campus dashboard.
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  Email address
                </label>

                <div className="relative">
                  <Mail
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                  />
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@college.edu"
                    {...register("email")}
                    className="w-full rounded-xl border border-slate-700 bg-[#0B1423] py-3.5 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/10"
                  />
                </div>

                {errors.email && (
                  <p className="mt-2 text-xs text-rose-400">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  Password
                </label>

                <div className="relative">
                  <LockKeyhole
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                  />

                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    {...register("password")}
                    className="w-full rounded-xl border border-slate-700 bg-[#0B1423] py-3.5 pl-11 pr-12 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/10"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 transition hover:text-cyan-300"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>

                {errors.password && (
                  <p className="mt-2 text-xs text-rose-400">
                    {errors.password.message}
                  </p>
                )}
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
                >
                  {errorMessage}
                </div>
              )}
              
              {/* DEMO ADMIN CREDENTIALS */}
<div className="mt-6 rounded-xl border border-cyan-400/20 bg-cyan-400/5 p-4">
  <div className="mb-3 flex items-center justify-between">
    <div>
      <h3 className="text-sm font-semibold text-cyan-300">
        Demo Admin Credentials
      </h3>
      <p className="mt-1 text-xs text-slate-400">
        Use these credentials to explore the admin panel.
      </p>
    </div>

    <ShieldCheck size={20} className="text-cyan-400" />
  </div>

  <div className="space-y-2">
    <div className="rounded-lg border border-white/5 bg-[#0B1423] px-3 py-2">
      <p className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
        Email
      </p>
      <p className="mt-1 text-sm text-slate-200">
        admin@collegeerp.com
      </p>
    </div>

    <div className="rounded-lg border border-white/5 bg-[#0B1423] px-3 py-2">
      <p className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
        Password
      </p>
      <p className="mt-1 break-all text-sm text-slate-200">
        Admin@123456789
      </p>
    </div>
  </div>

  <button
    type="button"
    onClick={copyDemoCredentials}
    className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-cyan-400/20 bg-cyan-400/10 py-2 text-xs font-medium text-cyan-300 transition hover:bg-cyan-400/15"
  >
    <Copy size={14} />
    Copy Demo Credentials
  </button>
</div>

              <button
                type="submit"
                disabled={loginMutation.isPending}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 py-3.5 text-sm font-semibold text-white shadow-lg shadow-cyan-900/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loginMutation.isPending ? "Signing in..." : "Sign in"}
                {!loginMutation.isPending && <ArrowRight size={18} />}
              </button>
            </form>

            <div className="mt-8 flex items-center justify-center gap-2 text-xs text-slate-500">
              <ShieldCheck size={15} className="text-cyan-400" />
              Secure authentication powered by College ERP
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}