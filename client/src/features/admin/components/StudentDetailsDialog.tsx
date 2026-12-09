
import { useEffect, useState } from "react";
import axios from "axios";
import {
  X,
  UserRound,
  Mail,
  GraduationCap,
  Building2,
  CalendarDays,
  ShieldCheck,
  Hash,
  Phone,
  Loader2,
} from "lucide-react";

interface StudentDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  studentId: number | string | null;
  token: string;
}

interface StudentDetails {
  id: number;
  fullName: string;
  email: string;
  role: string;
  departmentName?: string;
  department?: {
    name?: string;
  };
  semester?: number;
  enrollmentNo?: string;
  phone?: string;
  isActive: boolean;
  createdAt?: string;
}

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

function DetailItem({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value?: string | number | null;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-slate-900/60 p-4">
      <div className="mb-2 flex items-center gap-2 text-xs text-slate-400">
        <Icon size={15} />
        {label}
      </div>
      <p className="break-words text-sm font-medium text-slate-100">
        {value ?? "Not available"}
      </p>
    </div>
  );
}

export default function StudentDetailsDialog({
  open,
  onOpenChange,
  studentId,
  token,
}: StudentDetailsDialogProps) {
  const [student, setStudent] = useState<StudentDetails | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open || !studentId) return;

    let cancelled = false;

    const fetchStudent = async () => {
      try {
        setLoading(true);
        setError("");
        setStudent(null);

        const response = await axios.get(
          `${API_URL}/admin/users/${studentId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = response.data?.user ?? response.data?.data ?? response.data;

        if (!cancelled) {
          setStudent(data);
        }
      } catch (err: any) {
        if (!cancelled) {
          setError(
            err.response?.data?.message ||
              "Unable to load student details."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchStudent();

    return () => {
      cancelled = true;
    };
  }, [open, studentId, token]);

  if (!open) return null;

  const department =
    student?.departmentName || student?.department?.name;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-[#111c30] shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/10 bg-[#111c30] px-6 py-5">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Student Profile
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Student information and academic details
            </p>
          </div>

          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6">
          {loading && (
            <div className="flex min-h-56 items-center justify-center gap-3 text-slate-300">
              <Loader2 className="animate-spin" size={22} />
              Loading student details...
            </div>
          )}

          {!loading && error && (
            <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-5 text-sm text-red-300">
              {error}
            </div>
          )}

          {!loading && student && (
            <>
              <div className="mb-6 flex flex-col gap-4 rounded-xl border border-cyan-400/10 bg-gradient-to-r from-cyan-500/10 to-blue-500/10 p-5 sm:flex-row sm:items-center">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-cyan-500/15 text-cyan-300">
                  <UserRound size={28} />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="break-words text-xl font-semibold text-white">
                    {student.fullName}
                  </h3>
                  <p className="mt-1 break-all text-sm text-slate-400">
                    {student.email}
                  </p>
                </div>

                <span
                  className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${
                    student.isActive
                      ? "bg-emerald-500/15 text-emerald-400"
                      : "bg-red-500/15 text-red-400"
                  }`}
                >
                  {student.isActive ? "Active" : "Inactive"}
                </span>
              </div>

              <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
                <UserRound size={17} className="text-cyan-400" />
                Personal Information
              </div>

              <div className="mb-6 grid gap-3 sm:grid-cols-2">
                <DetailItem
                  icon={Hash}
                  label="Student ID"
                  value={student.id}
                />
                <DetailItem
                  icon={Mail}
                  label="Email Address"
                  value={student.email}
                />
                <DetailItem
                  icon={Phone}
                  label="Phone Number"
                  value={student.phone}
                />
                <DetailItem
                  icon={ShieldCheck}
                  label="Account Role"
                  value={student.role}
                />
              </div>

              <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
                <GraduationCap size={18} className="text-cyan-400" />
                Academic Information
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <DetailItem
                  icon={Building2}
                  label="Department"
                  value={department}
                />
                <DetailItem
                  icon={GraduationCap}
                  label="Current Semester"
                  value={
                    student.semester
                      ? `Semester ${student.semester}`
                      : undefined
                  }
                />
                <DetailItem
                  icon={Hash}
                  label="Enrollment Number"
                  value={student.enrollmentNo}
                />
                <DetailItem
                  icon={CalendarDays}
                  label="Account Created"
                  value={
                    student.createdAt
                      ? new Date(student.createdAt).toLocaleDateString(
                          "en-IN"
                        )
                      : undefined
                  }
                />
              </div>
            </>
          )}
        </div>

        <div className="flex justify-end border-t border-white/10 px-6 py-4">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="rounded-xl border border-white/10 px-5 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-white/5"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
