
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  ArrowLeft,
  Eye,
  EyeOff,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";

import api from "@/api/axios";

// ZOD VALIDATION
const passwordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "Current password is required"),

    newPassword: z
      .string()
      .min(8, "Password must be at least 8 characters long"),

    confirmPassword: z
      .string()
      .min(1, "Please confirm your new password"),
  })
  .refine(
    (data) => data.newPassword === data.confirmPassword,
    {
      message: "Passwords do not match",
      path: ["confirmPassword"],
    }
  )
  .refine(
    (data) => data.currentPassword !== data.newPassword,
    {
      message: "New password must be different from current password",
      path: ["newPassword"],
    }
  );

type PasswordFormValues = z.infer<typeof passwordSchema>;

export default function SettingsPage() {
  const navigate = useNavigate();

  const [showPasswords, setShowPasswords] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [apiError, setApiError] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  // SUBMIT PASSWORD
  const onSubmit = async (data: PasswordFormValues) => {
    setSuccessMessage("");
    setApiError("");

    try {
      const response = await api.post("/auth/change-password", {
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      });

      setSuccessMessage(
        response.data.message || "Password changed successfully."
      );

      reset();
      setShowPasswords(false);
    } catch (error: any) {
      setApiError(
        error.response?.data?.message ||
          "Unable to change password. Please try again."
      );
    }
  };

  const inputClass =
    "w-full rounded-xl border border-slate-700 bg-[#0B1425] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/10";

  return (
    <div className="min-h-full bg-[#080E1B] p-6 text-white md:p-8">
      <div className="mx-auto max-w-4xl">

        {/* BACK BUTTON */}
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mb-6 inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#101A2D] px-4 py-2.5 text-sm text-slate-300 transition hover:border-cyan-400/50 hover:bg-cyan-400/10 hover:text-cyan-300"
        >
          <ArrowLeft size={17} />
          Back
        </button>

        {/* PAGE HEADING */}
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-white">
            Settings
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Manage your account security and password.
          </p>
        </div>

        {/* CHANGE PASSWORD CARD */}
        <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#101A2D] shadow-xl">

          {/* CARD HEADER */}
          <div className="flex items-center gap-4 border-b border-slate-800 p-6">
            <div className="rounded-xl bg-cyan-400/10 p-3">
              <LockKeyhole
                size={23}
                className="text-cyan-400"
              />
            </div>

            <div>
              <h2 className="text-lg font-semibold text-white">
                Change Password
              </h2>

              <p className="mt-1 text-sm text-slate-400">
                Update your account password securely.
              </p>
            </div>
          </div>

          {/* FORM */}
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-5 p-6"
          >

            {/* CURRENT PASSWORD */}
            <div className="space-y-2">
              <label
                htmlFor="currentPassword"
                className="block text-sm font-medium text-slate-300"
              >
                Current Password
              </label>

              <input
                id="currentPassword"
                type={showPasswords ? "text" : "password"}
                placeholder="Enter current password"
                autoComplete="current-password"
                {...register("currentPassword")}
                className={inputClass}
              />

              {errors.currentPassword && (
                <p className="text-xs text-rose-400">
                  {errors.currentPassword.message}
                </p>
              )}
            </div>

            {/* NEW PASSWORD */}
            <div className="space-y-2">
              <label
                htmlFor="newPassword"
                className="block text-sm font-medium text-slate-300"
              >
                New Password
              </label>

              <input
                id="newPassword"
                type={showPasswords ? "text" : "password"}
                placeholder="Enter new password"
                autoComplete="new-password"
                {...register("newPassword")}
                className={inputClass}
              />

              {errors.newPassword && (
                <p className="text-xs text-rose-400">
                  {errors.newPassword.message}
                </p>
              )}
            </div>

            {/* CONFIRM PASSWORD */}
            <div className="space-y-2">
              <label
                htmlFor="confirmPassword"
                className="block text-sm font-medium text-slate-300"
              >
                Confirm New Password
              </label>

              <input
                id="confirmPassword"
                type={showPasswords ? "text" : "password"}
                placeholder="Confirm new password"
                autoComplete="new-password"
                {...register("confirmPassword")}
                className={inputClass}
              />

              {errors.confirmPassword && (
                <p className="text-xs text-rose-400">
                  {errors.confirmPassword.message}
                </p>
              )}
            </div>

            {/* SHOW / HIDE PASSWORD */}
            <button
              type="button"
              onClick={() => setShowPasswords((prev) => !prev)}
              className="flex items-center gap-2 text-sm text-slate-400 transition hover:text-cyan-400"
            >
              {showPasswords ? (
                <EyeOff size={17} />
              ) : (
                <Eye size={17} />
              )}

              {showPasswords ? "Hide passwords" : "Show passwords"}
            </button>

            {/* API ERROR */}
            {apiError && (
              <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-sm text-rose-400">
                {apiError}
              </div>
            )}

            {/* SUCCESS MESSAGE */}
            {successMessage && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-400">
                <ShieldCheck size={18} />
                {successMessage}
              </div>
            )}

            {/* SUBMIT */}
            <div className="border-t border-slate-800 pt-5">
              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-xl bg-cyan-500 px-6 py-3 text-sm font-semibold text-[#08111F] transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting ? "Updating..." : "Update Password"}
              </button>
            </div>

          </form>
        </div>
      </div>
    </div>
  );
}
