
import { useEffect, useState } from "react";
import axios from "axios";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  X,
  UserPlus,
  Loader2,
  User,
  Mail,
  Lock,
  Building2,
  GraduationCap,
} from "lucide-react";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const studentSchema = z.object({
  fullName: z.string().trim().min(3, "Name must be at least 3 characters"),
  email: z.email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  departmentId: z.string().min(1, "Please select a department"),
  semester: z.string().min(1, "Please select a semester"),
});

type StudentFormValues = z.infer<typeof studentSchema>;

interface Department {
  id: number;
  name: string;
  isActive: boolean;
}

interface AddStudentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => void;
  token: string;
}

const inputClass =
  "mt-2 w-full rounded-xl border border-slate-700 bg-[#0b1424] px-4 py-3 text-sm text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/10";

const labelClass = "text-sm font-medium text-slate-300";

export default function AddStudentDialog({
  open,
  onOpenChange,
  onCreated,
  token,
}: AddStudentDialogProps) {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loadingDepartments, setLoadingDepartments] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<StudentFormValues>({
    resolver: zodResolver(studentSchema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      departmentId: "",
      semester: "",
    },
  });

  useEffect(() => {
    if (!open) return;

    const fetchDepartments = async () => {
      try {
        setLoadingDepartments(true);
        setApiError("");

        const response = await axios.get(`${API_URL}/departments`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const departmentList: Department[] =
          response.data.departments ?? [];

        setDepartments(
          departmentList.filter((department) => department.isActive)
        );
      } catch (error) {
        console.error("Departments fetch error:", error);
        setApiError("Unable to load departments. Please try again.");
      } finally {
        setLoadingDepartments(false);
      }
    };

    fetchDepartments();
  }, [open, token]);

  const closeDialog = () => {
    reset();
    setApiError("");
    onOpenChange(false);
  };

  const onSubmit = async (values: StudentFormValues) => {
    try {
      setSubmitting(true);
      setApiError("");

      await axios.post(
        `${API_URL}/admin/users`,
        {
          fullName: values.fullName.trim(),
          email: values.email.trim(),
          password: values.password,
          role: "STUDENT",
          departmentId: Number(values.departmentId),
          semester: Number(values.semester),
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      reset();
      onOpenChange(false);
      onCreated();
    } catch (error) {
      if (axios.isAxiosError(error)) {
        setApiError(
          error.response?.data?.message ||
            "Unable to create student. Please check the details."
        );
      } else {
        setApiError("Something went wrong. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeDialog();
      }}
    >
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-700 bg-[#101c2d] shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-400">
              <UserPlus size={21} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">
                Add New Student
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Create a student account for your institution
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeDialog}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white"
            aria-label="Close dialog"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 p-6">
          <div>
            <label className={labelClass}>Full Name</label>
            <div className="relative">
              <User
                size={17}
                className="absolute left-4 top-[26px] text-slate-500"
              />
              <input
                {...register("fullName")}
                placeholder="Enter student's full name"
                className={`${inputClass} pl-11`}
              />
            </div>
            {errors.fullName && (
              <p className="mt-1 text-xs text-red-400">
                {errors.fullName.message}
              </p>
            )}
          </div>

          <div>
            <label className={labelClass}>Email Address</label>
            <div className="relative">
              <Mail
                size={17}
                className="absolute left-4 top-[26px] text-slate-500"
              />
              <input
                type="email"
                {...register("email")}
                placeholder="student@college.edu"
                className={`${inputClass} pl-11`}
              />
            </div>
            {errors.email && (
              <p className="mt-1 text-xs text-red-400">
                {errors.email.message}
              </p>
            )}
          </div>

          <div>
            <label className={labelClass}>Initial Password</label>
            <div className="relative">
              <Lock
                size={17}
                className="absolute left-4 top-[26px] text-slate-500"
              />
              <input
                type="password"
                {...register("password")}
                placeholder="Minimum 8 characters"
                className={`${inputClass} pl-11`}
              />
            </div>
            {errors.password && (
              <p className="mt-1 text-xs text-red-400">
                {errors.password.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Department</label>
              <div className="relative">
                <Building2
                  size={17}
                  className="absolute left-4 top-[26px] text-slate-500"
                />
                <select
                  {...register("departmentId")}
                  disabled={loadingDepartments}
                  className={`${inputClass} appearance-none pl-11`}
                >
                  <option value="">
                    {loadingDepartments
                      ? "Loading departments..."
                      : "Select department"}
                  </option>
                  {departments.map((department) => (
                    <option key={department.id} value={department.id}>
                      {department.name}
                    </option>
                  ))}
                </select>
              </div>
              {errors.departmentId && (
                <p className="mt-1 text-xs text-red-400">
                  {errors.departmentId.message}
                </p>
              )}
            </div>

            <div>
              <label className={labelClass}>Semester</label>
              <div className="relative">
                <GraduationCap
                  size={17}
                  className="absolute left-4 top-[26px] text-slate-500"
                />
                <select
                  {...register("semester")}
                  className={`${inputClass} appearance-none pl-11`}
                >
                  <option value="">Select semester</option>
                  {Array.from({ length: 8 }, (_, index) => index + 1).map(
                    (semester) => (
                      <option key={semester} value={semester}>
                        Semester {semester}
                      </option>
                    )
                  )}
                </select>
              </div>
              {errors.semester && (
                <p className="mt-1 text-xs text-red-400">
                  {errors.semester.message}
                </p>
              )}
            </div>
          </div>

          {apiError && (
            <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
              {apiError}
            </div>
          )}

          <div className="flex justify-end gap-3 border-t border-slate-800 pt-5">
            <button
              type="button"
              onClick={closeDialog}
              disabled={submitting}
              className="rounded-xl border border-slate-700 px-5 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting || loadingDepartments}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-cyan-900/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && <Loader2 size={16} className="animate-spin" />}
              {submitting ? "Creating..." : "Create Student"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
