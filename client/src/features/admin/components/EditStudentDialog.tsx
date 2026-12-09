
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Loader2,
  X,
  UserRound,
  Mail,
  Phone,
  Hash,
  Building2,
  GraduationCap,
} from "lucide-react";
import api from "@/api/axios";

interface EditStudentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  studentId: number | null;
  onUpdated?: () => void;
}

interface Department {
  id: number;
  name: string;
  isActive: boolean;
}

interface StudentDetails {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  enrollmentNo: string | null;
  departmentId: number;
  semester: number;
}

const initialForm = {
  fullName: "",
  email: "",
  phone: "",
  enrollmentNo: "",
  departmentId: "",
  semester: "",
};

export default function EditStudentDialog({
  open,
  onOpenChange,
  studentId,
  onUpdated,
}: EditStudentDialogProps) {
  const queryClient = useQueryClient();

  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const { data: departments = [], isLoading: departmentsLoading } =
    useQuery({
      queryKey: ["active-departments"],
      queryFn: async () => {
        const response = await api.get("/departments");
        return (response.data.departments ?? []) as Department[];
      },
      enabled: open,
    });

  const {
    data: student,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["admin-student-details", studentId],
    queryFn: async () => {
      const response = await api.get(`/admin/users/${studentId}`);
      return response.data.user as StudentDetails;
    },
    enabled: open && !!studentId,
  });

  useEffect(() => {
    if (!student) return;

    setForm({
      fullName: student.fullName ?? "",
      email: student.email ?? "",
      phone: student.phone ?? "",
      enrollmentNo: student.enrollmentNo ?? "",
      departmentId: String(student.departmentId ?? ""),
      semester: String(student.semester ?? ""),
    });

    setError("");
    setSuccess("");
  }, [student]);

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!studentId) {
        throw new Error("Student not selected");
      }

      return api.patch(`/admin/users/${studentId}`, {
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        enrollmentNo: form.enrollmentNo.trim(),
        departmentId: Number(form.departmentId),
        semester: Number(form.semester),
      });
    },

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["admin-students"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["admin-student-details", studentId],
        }),
        queryClient.invalidateQueries({
          queryKey: ["admin-dashboard"],
        }),
      ]);

      setSuccess("Student profile updated successfully.");

      onUpdated?.();

      setTimeout(() => {
        onOpenChange(false);
        setSuccess("");
      }, 700);
    },

    onError: (err: any) => {
      setError(
        err.response?.data?.message ||
          "Unable to update student profile."
      );
    },
  });

  const updateField = (
    field: keyof typeof initialForm,
    value: string
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!form.fullName.trim()) {
      setError("Full name is required.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    if (form.phone.trim() && form.phone.trim().length > 20) {
      setError("Phone number cannot exceed 20 characters.");
      return;
    }

    if (form.enrollmentNo.trim().length > 50) {
      setError("Enrollment number cannot exceed 50 characters.");
      return;
    }

    if (!form.departmentId || !form.semester) {
      setError("Please select department and semester.");
      return;
    }

    updateMutation.mutate();
  };

  if (!open) return null;

  const inputClass =
    "w-full rounded-xl border border-slate-700 bg-[#0B1423] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/10";

  const labelClass =
    "mb-2 flex items-center gap-2 text-sm font-medium text-slate-300";

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-[#111c30] shadow-2xl [scrollbar-color:#334155_#111c30] [scrollbar-width:thin]">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/10 bg-[#111c30] px-6 py-5">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Edit Student Profile
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Update personal and academic information
            </p>
          </div>

          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
            aria-label="Close dialog"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-7 p-6">
          {isLoading && (
            <div className="flex min-h-48 items-center justify-center gap-3 text-sm text-slate-400">
              <Loader2 size={20} className="animate-spin" />
              Loading student information...
            </div>
          )}

          {isError && (
            <p className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
              Unable to load student information.
            </p>
          )}

          {!isLoading && !isError && (
            <>
              {/* Personal Information */}
              <section>
                <div className="mb-5 flex items-center gap-2 border-b border-white/10 pb-3">
                  <UserRound size={19} className="text-cyan-400" />
                  <h3 className="font-semibold text-white">
                    Personal Information
                  </h3>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>
                      <UserRound size={15} className="text-cyan-400" />
                      Full Name *
                    </label>
                    <input
                      className={inputClass}
                      value={form.fullName}
                      onChange={(e) =>
                        updateField("fullName", e.target.value)
                      }
                      placeholder="Enter full name"
                      maxLength={100}
                      required
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      <Mail size={15} className="text-cyan-400" />
                      Email Address *
                    </label>
                    <input
                      type="email"
                      className={inputClass}
                      value={form.email}
                      onChange={(e) =>
                        updateField("email", e.target.value)
                      }
                      placeholder="Enter email address"
                      maxLength={150}
                      required
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      <Phone size={15} className="text-cyan-400" />
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      className={inputClass}
                      value={form.phone}
                      onChange={(e) =>
                        updateField("phone", e.target.value)
                      }
                      placeholder="Enter phone number"
                      maxLength={20}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      <Hash size={15} className="text-cyan-400" />
                      Enrollment Number
                    </label>
                    <input
                      className={inputClass}
                      value={form.enrollmentNo}
                      onChange={(e) =>
                        updateField("enrollmentNo", e.target.value)
                      }
                      placeholder="Enter enrollment number"
                      maxLength={50}
                    />
                  </div>
                </div>
              </section>

              {/* Academic Information */}
              <section>
                <div className="mb-5 flex items-center gap-2 border-b border-white/10 pb-3">
                  <GraduationCap size={20} className="text-cyan-400" />
                  <h3 className="font-semibold text-white">
                    Academic Information
                  </h3>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>
                      <Building2 size={15} className="text-cyan-400" />
                      Department *
                    </label>

                    <select
                      className={inputClass}
                      value={form.departmentId}
                      onChange={(e) =>
                        updateField("departmentId", e.target.value)
                      }
                      required
                      disabled={departmentsLoading}
                    >
                      <option value="">Select department</option>
                      {departments
                        .filter((department) => department.isActive)
                        .map((department) => (
                          <option
                            key={department.id}
                            value={department.id}
                          >
                            {department.name}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div>
                    <label className={labelClass}>
                      <GraduationCap size={15} className="text-cyan-400" />
                      Semester *
                    </label>

                    <select
                      className={inputClass}
                      value={form.semester}
                      onChange={(e) =>
                        updateField("semester", e.target.value)
                      }
                      required
                    >
                      <option value="">Select semester</option>
                      {Array.from(
                        { length: 8 },
                        (_, index) => index + 1
                      ).map((value) => (
                        <option key={value} value={value}>
                          Semester {value}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </section>
            </>
          )}

          {error && (
            <p className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
              {error}
            </p>
          )}

          {success && (
            <p className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-300">
              {success}
            </p>
          )}

          {/* Footer */}
          <div className="flex flex-wrap justify-end gap-3 border-t border-white/10 pt-5">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              disabled={updateMutation.isPending}
              className="rounded-xl border border-slate-700 px-5 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/5 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={
                isLoading ||
                isError ||
                departmentsLoading ||
                updateMutation.isPending
              }
              className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {updateMutation.isPending && (
                <Loader2 size={17} className="animate-spin" />
              )}
              {updateMutation.isPending
                ? "Saving Changes..."
                : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
