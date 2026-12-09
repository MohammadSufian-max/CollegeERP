import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  GraduationCap,
  LayoutDashboard,
  UserRound,
  CalendarDays,
  BookOpen,
  ClipboardCheck,
  FileText,
  Settings,
  LogOut,
  Bell,
  ChevronDown,
  Search,
  RefreshCw,
  Save,
  Send,
  Users,
  Award,
  AlertCircle,
  CheckCircle2,
  Clock3,
  XCircle,
} from "lucide-react";

import api from "@/api/axios";
import { useAuthStore } from "@/stores/authStore";

type AssessmentType =
  | "INTERNAL"
  | "MID_TERM"
  | "END_TERM"
  | "ASSIGNMENT"
  | "PRACTICAL";

type MarksStatus = "DRAFT" | "SUBMITTED" | "APPROVED" | "REJECTED";

interface Subject {
  assignmentId: number;
  subjectId: number;
  name: string;
  code: string;
  credits: number;
  semester: number;
  departmentId: number;
  departmentName: string;
  assignedAt: string;
}

interface Timetable {
  id: number;
  subjectId: number;
  subjectName: string;
  subjectCode: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  roomNumber: string;
  isActive: boolean;
}

interface Student {
  id: number;
  fullName: string;
  email: string;
}

interface MarkRecord {
  id: number;
  studentId: number;
  subjectId: number;
  facultyId: number;
  assessmentName: string;
  assessmentType: AssessmentType;
  maxMarks: number | string;
  obtainedMarks: number | string;
  status: MarksStatus;
  reviewRemarks?: string | null;
  submittedAt?: string | null;
  reviewedAt?: string | null;
  updatedAt?: string;
  student?: {
    id: number;
    fullName: string;
    email: string;
  };
  subject?: {
    id: number;
    name: string;
    code: string;
  };
}

interface StudentEntry {
  studentId: number;
  fullName: string;
  email: string;
}

const marksSchema = z
  .object({
    assessmentName: z
      .string()
      .trim()
      .min(1, "Assessment name is required.")
      .max(100, "Assessment name must not exceed 100 characters."),
    assessmentType: z.enum([
      "INTERNAL",
      "MID_TERM",
      "END_TERM",
      "ASSIGNMENT",
      "PRACTICAL",
    ]),
    maxMarks: z.number().positive("Maximum marks must be greater than zero."),
    students: z.array(
      z.object({
        studentId: z.number(),
        obtainedMarks: z
          .string()
          .trim()
          .min(1, "Enter marks for every student.")
          .refine(
            (value) => Number.isFinite(Number(value)),
            "Enter valid marks.",
          )
          .refine(
            (value) => Number(value) >= 0,
            "Marks cannot be negative.",
          ),
      }),
    ),
  })
  .superRefine((values, context) => {
    values.students.forEach((student, index) => {
      const obtainedMarks = Number(student.obtainedMarks);

      if (
        student.obtainedMarks.trim() !== "" &&
        Number.isFinite(obtainedMarks) &&
        obtainedMarks > values.maxMarks
      ) {
        context.addIssue({
          code: "custom",
          path: ["students", index, "obtainedMarks"],
          message: `Marks cannot exceed ${values.maxMarks}.`,
        });
      }
    });
  });

type MarksFormValues = z.infer<typeof marksSchema>;

const assessmentOptions: {
  value: AssessmentType;
  label: string;
}[] = [
  { value: "INTERNAL", label: "Internal" },
  { value: "MID_TERM", label: "Mid Term" },
  { value: "END_TERM", label: "End Term" },
  { value: "ASSIGNMENT", label: "Assignment" },
  { value: "PRACTICAL", label: "Practical" },
];

const navigation = [
  { label: "Dashboard", icon: LayoutDashboard, path: "/faculty" },
  { label: "My Profile", icon: UserRound, path: "/faculty/profile" },
  { label: "My Timetable", icon: CalendarDays, path: "/faculty/timetable" },
  { label: "My Subjects", icon: BookOpen, path: "/faculty/subjects" },
  {
    label: "Student Attendance",
    icon: ClipboardCheck,
    path: "/faculty/attendance",
  },
  {
    label: "Marks Management",
    icon: FileText,
    path: "/faculty/marks",
  },
];

const getErrorMessage = (error: unknown, fallback: string) => {
  const response = error as {
    response?: { data?: { message?: string } };
  };

  return response.response?.data?.message || fallback;
};

const getStatusStyle = (status: MarksStatus) => {
  switch (status) {
    case "DRAFT":
      return {
        className: "border-amber-400/20 bg-amber-400/10 text-amber-300",
        icon: Clock3,
      };

    case "SUBMITTED":
      return {
        className: "border-blue-400/20 bg-blue-400/10 text-blue-300",
        icon: Send,
      };

    case "APPROVED":
      return {
        className: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
        icon: CheckCircle2,
      };

    case "REJECTED":
      return {
        className: "border-rose-400/20 bg-rose-400/10 text-rose-300",
        icon: XCircle,
      };
  }
};

export default function MarksManagement() {
  const navigate = useNavigate();

  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [timetables, setTimetables] = useState<Timetable[]>([]);
  const [marks, setMarks] = useState<MarkRecord[]>([]);
  const [students, setStudents] = useState<StudentEntry[]>([]);

  const [selectedSubjectId, setSelectedSubjectId] = useState("");

  // React Hook Form + Zod
  const {
    register,
    control,
    watch,
    getValues,
    setValue,
    handleSubmit,
    formState: { errors: formErrors },
  } = useForm<MarksFormValues>({
    resolver: zodResolver(marksSchema),
    defaultValues: {
      assessmentName: "",
      assessmentType: "INTERNAL",
      maxMarks: 100,
      students: [],
    },
  });

  const { replace } = useFieldArray({
    control,
    name: "students",
  });

  const assessmentName = watch("assessmentName");
  const maxMarks = watch("maxMarks");
  const studentMarkValues = watch("students") ?? [];

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [loading, setLoading] = useState(true);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const initials = useMemo(() => {
    return (user?.fullName ?? "Faculty")
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part: string) => part[0])
      .join("")
      .toUpperCase();
  }, [user?.fullName]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const selectedSubject = useMemo(
    () =>
      subjects.find(
        (subject) => String(subject.subjectId) === selectedSubjectId,
      ),
    [subjects, selectedSubjectId],
  );

  const subjectTimetable = useMemo(
    () =>
      timetables.find(
        (item) =>
          item.isActive &&
          String(item.subjectId) === selectedSubjectId,
      ),
    [timetables, selectedSubjectId],
  );

  const assessmentMarks = useMemo(() => {
    if (!selectedSubjectId || !assessmentName.trim()) return [];

    return marks.filter(
      (mark) =>
        mark.subjectId === Number(selectedSubjectId) &&
        mark.assessmentName.toLowerCase() ===
          assessmentName.trim().toLowerCase(),
    );
  }, [marks, selectedSubjectId, assessmentName]);

const assessmentStatus = useMemo(() => {
  if (assessmentMarks.length === 0) return null;

  const statuses = new Set(assessmentMarks.map((mark) => mark.status));

  if (statuses.has("DRAFT")) return "DRAFT";
  if (statuses.has("REJECTED")) return "REJECTED";
  if (statuses.has("SUBMITTED")) return "SUBMITTED";
  if (statuses.has("APPROVED")) return "APPROVED";

  return null;
}, [assessmentMarks]);

  // Load subjects, timetable and marks
  const loadInitialData = useCallback(async () => {
    setError("");

    try {
      const [subjectsResponse, timetableResponse, marksResponse] =
        await Promise.all([
          api.get("/faculty/subjects"),
          api.get("/faculty/timetable"),
          api.get("/faculty/marks"),
        ]);

      const subjectList: Subject[] =
        subjectsResponse.data?.subjects ?? [];

      const timetableList: Timetable[] =
        timetableResponse.data?.timetables ?? [];

      const marksList: MarkRecord[] =
        marksResponse.data?.data ?? [];

      setSubjects(subjectList);
      setTimetables(timetableList);
      setMarks(marksList);

      setSelectedSubjectId((current) => {
        if (
          current &&
          subjectList.some(
            (subject) => String(subject.subjectId) === current,
          )
        ) {
          return current;
        }

        return subjectList.length
          ? String(subjectList[0].subjectId)
          : "";
      });
    } catch (err) {
      setError(
        getErrorMessage(err, "Failed to load marks management data."),
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Load students for selected subject
  const loadStudents = useCallback(async () => {
    setStudents([]);
    replace([]);

    if (!selectedSubjectId) return;

    const matchingTimetable = timetables.find(
      (item) =>
        item.isActive &&
        String(item.subjectId) === selectedSubjectId,
    );

    if (!matchingTimetable) {
      setError(
        "No active timetable was found for this subject. Student list cannot be loaded.",
      );
      return;
    }

    setStudentsLoading(true);

    try {
      const response = await api.get(
        `/faculty/attendance/${matchingTimetable.id}/students`,
      );

      const studentList: Student[] = response.data?.students ?? [];

      const existingMarks = marks.filter(
        (mark) =>
          mark.subjectId === Number(selectedSubjectId) &&
          mark.assessmentName.toLowerCase() ===
            getValues("assessmentName").trim().toLowerCase(),
      );

      const roster: StudentEntry[] = studentList.map((student) => ({
        studentId: student.id,
        fullName: student.fullName,
        email: student.email,
      }));

      setStudents(roster);

      replace(
        roster.map((student) => {
          const existing = existingMarks.find(
            (mark) => mark.studentId === student.studentId,
          );

          return {
            studentId: student.studentId,
            obtainedMarks:
              existing &&
              (existing.status === "DRAFT" ||
                existing.status === "REJECTED")
                ? String(existing.obtainedMarks)
                : "",
          };
        }),
      );
    } catch (err) {
      setError(
        getErrorMessage(err, "Failed to fetch students for this subject."),
      );
    } finally {
      setStudentsLoading(false);
    }
  }, [selectedSubjectId, timetables, marks, getValues, replace]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  useEffect(() => {
    if (selectedSubjectId && timetables.length > 0) {
      loadStudents();
    } else {
      setStudents([]);
      replace([]);
    }
  }, [selectedSubjectId, timetables, loadStudents, replace]);

  // Load existing marks when assessment name changes
  useEffect(() => {
    if (students.length === 0) return;

    const name = assessmentName.trim().toLowerCase();

    const existingMarks = name
      ? marks.filter(
          (mark) =>
            mark.subjectId === Number(selectedSubjectId) &&
            mark.assessmentName.toLowerCase() === name,
        )
      : [];

    replace(
      students.map((student) => {
        const existing = existingMarks.find(
          (mark) => mark.studentId === student.studentId,
        );

        return {
          studentId: student.studentId,
          obtainedMarks:
            existing &&
            (existing.status === "DRAFT" ||
              existing.status === "REJECTED")
              ? String(existing.obtainedMarks)
              : "",
        };
      }),
    );
  }, [assessmentName, selectedSubjectId, marks, students, replace]);

  // Save draft using React Hook Form validation
  const handleSaveDraft = handleSubmit(async (values) => {
    setError("");
    setSuccessMessage("");

    if (!selectedSubjectId) {
      setError("Please select a subject.");
      return;
    }

    if (values.students.length === 0) {
      setError("No students are available for this subject.");
      return;
    }

const invalid = values.students.some((student) => {
  const obtained = Number(student.obtainedMarks);
  return (
    !Number.isFinite(obtained) ||
    obtained < 0 ||
    obtained > values.maxMarks
  );
});

if (invalid) {
  setError("Obtained marks must be between 0 and maximum marks.");
  return;
}

    setSaving(true);

    try {
      await api.post("/faculty/marks", {
        subjectId: Number(selectedSubjectId),
        assessmentName: values.assessmentName.trim(),
        assessmentType: values.assessmentType,
        maxMarks: values.maxMarks,
        students: values.students.map((student) => ({
          studentId: student.studentId,
          obtainedMarks: Number(student.obtainedMarks),
        })),
      });

      setSuccessMessage("Draft marks saved successfully.");

      await loadInitialData();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to save draft marks."));
    } finally {
      setSaving(false);
    }
  });

  // Submit marks for admin review
  const handleSubmitMarks = async () => {
    setError("");
    setSuccessMessage("");

    if (!selectedSubjectId || !assessmentName.trim()) {
      setError("Select a subject and enter an assessment name.");
      return;
    }

    if (
      !assessmentMarks.length ||
      !assessmentMarks.some((mark) => mark.status === "DRAFT")
    ) {
      setError("No draft marks found for this assessment.");
      return;
    }

    const confirmed = window.confirm(
      `Submit "${assessmentName.trim()}" marks for admin review? You will not be able to edit them after submission unless they are rejected.`,
    );

    if (!confirmed) return;

    setSubmitting(true);

    try {
      await api.post(
        `/faculty/marks/${selectedSubjectId}/submit`,
        {
          assessmentName: assessmentName.trim(),
        },
      );

      setSuccessMessage(
        "Marks submitted successfully for admin review.",
      );

      await loadInitialData();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to submit marks."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadInitialData();
  };

  const statusCounts = useMemo(
    () => ({
      draft: marks.filter((mark) => mark.status === "DRAFT").length,
      submitted: marks.filter((mark) => mark.status === "SUBMITTED").length,
      approved: marks.filter((mark) => mark.status === "APPROVED").length,
      rejected: marks.filter((mark) => mark.status === "REJECTED").length,
    }),
    [marks],
  );

  const visibleMarks = useMemo(() => {
    return marks.filter((mark) => {
      const matchesStatus =
        statusFilter === "ALL" || mark.status === statusFilter;

      const matchesSearch =
        mark.assessmentName
          .toLowerCase()
          .includes(searchTerm.toLowerCase()) ||
        mark.student?.fullName
          ?.toLowerCase()
          .includes(searchTerm.toLowerCase()) ||
        mark.subject?.name
          ?.toLowerCase()
          .includes(searchTerm.toLowerCase());

      return matchesStatus && matchesSearch;
    });
  }, [marks, statusFilter, searchTerm]);

  return (
    <div className="min-h-screen bg-[#080E1B] text-slate-100">
      <div className="flex min-h-screen">
        {/* Sidebar */}
        <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-800 bg-[#0D1626] lg:flex">
          <div className="flex h-20 items-center gap-3 border-b border-slate-800 px-6">
            <div className="rounded-xl bg-cyan-400/10 p-2.5 text-cyan-300">
              <GraduationCap size={25} />
            </div>

            <div>
              <h1 className="font-bold tracking-wide">College ERP</h1>
              <p className="text-xs text-slate-500">Faculty Portal</p>
            </div>
          </div>

          <div className="px-4 pt-7">
            <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
              Main Menu
            </p>

            <nav className="space-y-1">
              {navigation.map(({ label, icon: Icon, path }) => {
                const active = path === "/faculty/marks";

                return (
                  <button
                    key={label}
                    onClick={() => navigate(path)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${
                      active
                        ? "border border-cyan-400/10 bg-cyan-400/10 font-medium text-cyan-300"
                        : "text-slate-500 hover:bg-white/5 hover:text-slate-200"
                    }`}
                  >
                    <Icon size={18} />
                    {label}

                    {active && (
                      <span className="ml-auto h-1.5 w-1.5 rounded-full bg-cyan-300" />
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="mt-auto space-y-2 border-t border-slate-800 p-4">
            <button className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-400 hover:bg-white/5">
              <Settings size={18} /> Settings
            </button>

            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-rose-400 hover:bg-rose-400/10"
            >
              <LogOut size={18} /> Sign out
            </button>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          {/* Header */}
          <header className="sticky top-0 z-10 flex h-20 items-center justify-between border-b border-slate-800 bg-[#080E1B]/90 px-5 backdrop-blur-xl sm:px-8">
            <div>
              <p className="text-xs text-slate-500">Faculty Portal</p>
              <h2 className="text-sm font-semibold sm:text-base">
                Marks Management
              </h2>
            </div>

            <div className="flex items-center gap-3 sm:gap-5">
              <button className="relative rounded-xl border border-slate-700 p-2.5 text-slate-400 hover:text-cyan-300">
                <Bell size={18} />
              </button>

              <div className="flex items-center gap-2 border-l border-slate-800 pl-3 sm:pl-5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 text-sm font-bold text-white">
                  {initials}
                </div>

                <div className="hidden sm:block">
                  <p className="max-w-32 truncate text-sm font-medium">
                    {user?.fullName ?? "Faculty"}
                  </p>
                  <p className="text-xs text-slate-500">Faculty</p>
                </div>

                <ChevronDown
                  size={15}
                  className="hidden text-slate-500 sm:block"
                />
              </div>
            </div>
          </header>

          {/* Page Body */}
          <div className="space-y-7 p-5 sm:p-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h1 className="text-2xl font-bold tracking-tight">
                  Marks Management
                </h1>

                <p className="mt-1 text-sm text-slate-400">
                  Enter student marks, save drafts and submit assessments for review.
                </p>
              </div>

              <button
                onClick={handleRefresh}
                disabled={refreshing || loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-[#101A2B] px-4 py-2.5 text-sm text-slate-300 transition hover:border-cyan-400/40 hover:text-cyan-300 disabled:opacity-50"
              >
                <RefreshCw
                  size={16}
                  className={refreshing ? "animate-spin" : ""}
                />
                Refresh
              </button>
            </div>

            {/* Feedback */}
            {error && (
              <div className="flex items-start gap-3 rounded-xl border border-rose-400/20 bg-rose-400/10 p-4 text-sm text-rose-300">
                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                <p>{error}</p>
              </div>
            )}

            {successMessage && (
              <div className="flex items-start gap-3 rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-4 text-sm text-emerald-300">
                <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
                <p>{successMessage}</p>
              </div>
            )}

            {/* Statistics */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                {
                  label: "Draft Marks",
                  value: statusCounts.draft,
                  icon: FileText,
                  color: "text-amber-300",
                  bg: "bg-amber-400/10",
                },
                {
                  label: "Submitted",
                  value: statusCounts.submitted,
                  icon: Send,
                  color: "text-blue-300",
                  bg: "bg-blue-400/10",
                },
                {
                  label: "Approved",
                  value: statusCounts.approved,
                  icon: Award,
                  color: "text-emerald-300",
                  bg: "bg-emerald-400/10",
                },
                {
                  label: "Rejected",
                  value: statusCounts.rejected,
                  icon: XCircle,
                  color: "text-rose-300",
                  bg: "bg-rose-400/10",
                },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.label}
                    className="rounded-2xl border border-slate-800 bg-[#101A2B] p-5"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-slate-400">{item.label}</p>

                      <div className={`rounded-xl p-2.5 ${item.bg} ${item.color}`}>
                        <Icon size={19} />
                      </div>
                    </div>

                    <p className="mt-4 text-3xl font-bold tabular-nums">
                      {loading ? "—" : item.value}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      Student mark records
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Enter Marks */}
            <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#101A2B]">
              <div className="flex flex-col gap-2 border-b border-slate-800 px-5 py-5 sm:px-6">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-cyan-400/10 p-2.5 text-cyan-300">
                    <FileText size={20} />
                  </div>

                  <div>
                    <h2 className="font-semibold">Enter Student Marks</h2>
                    <p className="text-xs text-slate-500">
                      Create or update draft marks for an assessment.
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-6 p-5 sm:p-6">
                {/* Assessment Form */}
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
                  <div>
                    <label className="mb-2 block text-xs font-medium text-slate-400">
                      Select Subject
                    </label>

                    <select
                      value={selectedSubjectId}
                      onChange={(event) => {
                        setSelectedSubjectId(event.target.value);
                        setValue("assessmentName", "");
                        replace([]);
                        setStudents([]);
                      }}
                      disabled={loading || subjects.length === 0}
                      className="w-full rounded-xl border border-slate-700 bg-[#080E1B] px-3 py-3 text-sm text-slate-200 outline-none transition focus:border-cyan-400/50"
                    >
                      <option value="">Choose subject</option>

                      {subjects.map((subject) => (
                        <option
                          key={subject.subjectId}
                          value={subject.subjectId}
                        >
                          {subject.code} — {subject.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-medium text-slate-400">
                      Assessment Name
                    </label>

                    <input
                      {...register("assessmentName")}
                      maxLength={100}
                      placeholder="e.g. Internal Assessment 1"
                      className="w-full rounded-xl border border-slate-700 bg-[#080E1B] px-3 py-3 text-sm text-slate-200 outline-none transition placeholder:text-slate-600 focus:border-cyan-400/50"
                    />

                    {formErrors.assessmentName && (
                      <p className="mt-1 text-xs text-rose-400">
                        {formErrors.assessmentName.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-medium text-slate-400">
                      Assessment Type
                    </label>

                    <select
                      {...register("assessmentType")}
                      className="w-full rounded-xl border border-slate-700 bg-[#080E1B] px-3 py-3 text-sm text-slate-200 outline-none transition focus:border-cyan-400/50"
                    >
                      {assessmentOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-medium text-slate-400">
                      Maximum Marks
                    </label>

                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      {...register("maxMarks", {
                        valueAsNumber: true,
                      })}
                      placeholder="100"
                      className="w-full rounded-xl border border-slate-700 bg-[#080E1B] px-3 py-3 text-sm text-slate-200 outline-none transition placeholder:text-slate-600 focus:border-cyan-400/50"
                    />

                    {formErrors.maxMarks && (
                      <p className="mt-1 text-xs text-rose-400">
                        {formErrors.maxMarks.message}
                      </p>
                    )}
                  </div>
                </div>

                {selectedSubject && (
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-slate-800 bg-[#080E1B]/70 px-4 py-3 text-xs text-slate-400">
                    <span>
                      <span className="text-slate-500">Department:</span>{" "}
                      <span className="text-slate-200">
                        {selectedSubject.departmentName}
                      </span>
                    </span>

                    <span>
                      <span className="text-slate-500">Semester:</span>{" "}
                      <span className="text-slate-200">
                        {selectedSubject.semester}
                      </span>
                    </span>

                    <span>
                      <span className="text-slate-500">Credits:</span>{" "}
                      <span className="text-slate-200">
                        {selectedSubject.credits}
                      </span>
                    </span>
                  </div>
                )}

                {subjectTimetable && (
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    <CalendarDays size={15} className="text-cyan-300" />
                    Student list linked to this subject's active timetable:

                    <span className="text-slate-200">
                      {subjectTimetable.dayOfWeek} ·{" "}
                      {subjectTimetable.startTime}–{subjectTimetable.endTime}
                    </span>
                  </div>
                )}

                {/* Student List */}
                <div className="overflow-hidden rounded-xl border border-slate-800">
                  <div className="flex flex-col justify-between gap-2 border-b border-slate-800 bg-[#0D1626] px-4 py-4 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-2">
                      <Users size={17} className="text-cyan-300" />

                      <h3 className="text-sm font-semibold">
                        Student List
                      </h3>

                      <span className="rounded-full bg-cyan-400/10 px-2 py-0.5 text-xs text-cyan-300">
                        {students.length}
                      </span>
                    </div>

                    <p className="text-xs text-slate-500">
                      Enter marks out of {maxMarks || "—"}
                    </p>
                  </div>

                  {studentsLoading ? (
                    <div className="flex items-center justify-center gap-2 p-12 text-sm text-slate-400">
                      <RefreshCw size={17} className="animate-spin" />
                      Loading students...
                    </div>
                  ) : students.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-12 text-center">
                      <Users size={30} className="text-slate-600" />

                      <p className="mt-3 text-sm font-medium text-slate-300">
                        No students to display
                      </p>

                      <p className="mt-1 max-w-sm text-xs text-slate-500">
                        Select a subject with an active timetable to load its students.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="max-h-[440px] overflow-auto">
                        <table className="w-full min-w-[600px] text-left">
                          <thead className="sticky top-0 bg-[#0D1626] text-xs text-slate-400">
                            <tr>
                              <th className="px-4 py-3 font-medium">#</th>
                              <th className="px-4 py-3 font-medium">Student</th>
                              <th className="px-4 py-3 font-medium">Email</th>
                              <th className="px-4 py-3 font-medium">
                                Obtained Marks
                              </th>
                              <th className="px-4 py-3 text-right font-medium">
                                Maximum
                              </th>
                            </tr>
                          </thead>

                          <tbody className="divide-y divide-slate-800/80">
                            {students.map((student, index) => {
                              const locked = assessmentMarks.some(
                                (mark) =>
                                  mark.studentId === student.studentId &&
                                  mark.status !== "DRAFT" &&
                                  mark.status !== "REJECTED",
                              );

                              return (
                                <tr
                                  key={student.studentId}
                                  className="transition hover:bg-white/[0.02]"
                                >
                                  <td className="px-4 py-3 text-xs text-slate-500">
                                    {index + 1}
                                  </td>

                                  <td className="px-4 py-3">
                                    <p className="text-sm font-medium text-slate-200">
                                      {student.fullName}
                                    </p>

                                    <p className="text-xs text-slate-500">
                                      ID: {student.studentId}
                                    </p>
                                  </td>

                                  <td className="px-4 py-3 text-xs text-slate-400">
                                    {student.email}
                                  </td>

                                  <td className="px-4 py-3">
                                    <input
                                      type="number"
                                      min="0"
                                      max={maxMarks}
                                      step="0.01"
                                      {...register(
                                        `students.${index}.obtainedMarks`,
                                      )}
                                      disabled={locked}
                                      placeholder="Enter marks"
                                      className="w-32 rounded-lg border border-slate-700 bg-[#080E1B] px-3 py-2 text-sm text-slate-200 outline-none transition placeholder:text-slate-600 focus:border-cyan-400/50 disabled:cursor-not-allowed disabled:opacity-50"
                                    />

                                    {formErrors.students?.[index]
                                      ?.obtainedMarks && (
                                      <p className="mt-1 text-xs text-rose-400">
                                        {
                                          formErrors.students[index]
                                            ?.obtainedMarks?.message
                                        }
                                      </p>
                                    )}
                                  </td>

                                  <td className="px-4 py-3 text-right text-xs text-slate-500">
                                    {maxMarks || "—"}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      <div className="flex flex-col justify-between gap-3 border-t border-slate-800 bg-[#0D1626] px-4 py-4 sm:flex-row sm:items-center">
                        <p className="text-xs text-slate-500">
                          {
                            studentMarkValues.filter(
                              (student) =>
                                student?.obtainedMarks?.trim() !== "",
                            ).length
                          }{" "}
                          of {students.length} students have marks entered.
                        </p>

                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={handleSaveDraft}
                            disabled={
                              saving ||
                              submitting ||
                              studentsLoading ||
                              students.length === 0 ||
                              assessmentStatus === "SUBMITTED" ||
                              assessmentStatus === "APPROVED"
                            }
                            className="inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-400/20 bg-cyan-400/10 px-4 py-2.5 text-sm font-medium text-cyan-300 transition hover:bg-cyan-400/20 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {saving ? (
                              <RefreshCw
                                size={16}
                                className="animate-spin"
                              />
                            ) : (
                              <Save size={16} />
                            )}

                            {saving ? "Saving..." : "Save Draft"}
                          </button>

                          <button
                            onClick={handleSubmitMarks}
                            disabled={
                              submitting ||
                              saving ||
                              assessmentStatus !== "DRAFT"
                            }
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {submitting ? (
                              <RefreshCw
                                size={16}
                                className="animate-spin"
                              />
                            ) : (
                              <Send size={16} />
                            )}

                            {submitting
                              ? "Submitting..."
                              : "Submit for Review"}
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {assessmentStatus && (
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    Current assessment status:

                    <span
                      className={`rounded-full border px-2.5 py-1 ${
                        getStatusStyle(assessmentStatus).className
                      }`}
                    >
                      {assessmentStatus}
                    </span>

                    {assessmentStatus === "REJECTED" && (
                      <span className="text-rose-300">
                        You can update rejected marks and save them again.
                      </span>
                    )}
                  </div>
                )}
              </div>
            </section>

            {/* Existing Marks */}
            <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#101A2B]">
              <div className="flex flex-col justify-between gap-4 border-b border-slate-800 p-5 sm:flex-row sm:items-center sm:px-6">
                <div>
                  <h2 className="font-semibold">Assessment Records</h2>

                  <p className="mt-1 text-xs text-slate-500">
                    View the marks entered by you and their review status.
                  </p>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <div className="relative">
                    <Search
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                    />

                    <input
                      value={searchTerm}
                      onChange={(event) => setSearchTerm(event.target.value)}
                      placeholder="Search records..."
                      className="w-full rounded-xl border border-slate-700 bg-[#080E1B] py-2.5 pl-9 pr-3 text-sm text-slate-200 outline-none placeholder:text-slate-600 focus:border-cyan-400/50 sm:w-52"
                    />
                  </div>

                  <select
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                    className="rounded-xl border border-slate-700 bg-[#080E1B] px-3 py-2.5 text-sm text-slate-300 outline-none focus:border-cyan-400/50"
                  >
                    <option value="ALL">All Status</option>
                    <option value="DRAFT">Draft</option>
                    <option value="SUBMITTED">Submitted</option>
                    <option value="APPROVED">Approved</option>
                    <option value="REJECTED">Rejected</option>
                  </select>
                </div>
              </div>

              {loading ? (
                <div className="flex items-center justify-center gap-2 p-12 text-sm text-slate-400">
                  <RefreshCw size={17} className="animate-spin" />
                  Loading assessment records...
                </div>
              ) : visibleMarks.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-12 text-center">
                  <FileText size={30} className="text-slate-600" />

                  <p className="mt-3 text-sm font-medium text-slate-300">
                    No assessment records found
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    Records will appear here after you save marks.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-left">
                    <thead className="bg-[#0D1626] text-xs text-slate-400">
                      <tr>
                        <th className="px-5 py-3 font-medium">Student</th>
                        <th className="px-5 py-3 font-medium">Subject</th>
                        <th className="px-5 py-3 font-medium">Assessment</th>
                        <th className="px-5 py-3 font-medium">Marks</th>
                        <th className="px-5 py-3 font-medium">Status</th>
                        <th className="px-5 py-3 font-medium">
                          Review Remarks
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-800/80">
                      {visibleMarks.map((mark) => {
                        const statusStyle = getStatusStyle(mark.status);
                        const StatusIcon = statusStyle.icon;

                        return (
                          <tr
                            key={mark.id}
                            className="transition hover:bg-white/[0.02]"
                          >
                            <td className="px-5 py-4">
                              <p className="text-sm font-medium text-slate-200">
                                {mark.student?.fullName ??
                                  `Student #${mark.studentId}`}
                              </p>

                              <p className="text-xs text-slate-500">
                                ID: {mark.studentId}
                              </p>
                            </td>

                            <td className="px-5 py-4">
                              <p className="text-sm text-slate-300">
                                {mark.subject?.name ??
                                  `Subject #${mark.subjectId}`}
                              </p>

                              <p className="text-xs text-slate-500">
                                {mark.subject?.code ?? ""}
                              </p>
                            </td>

                            <td className="px-5 py-4">
                              <p className="text-sm text-slate-300">
                                {mark.assessmentName}
                              </p>

                              <p className="text-xs text-slate-500">
                                {assessmentOptions.find(
                                  (option) =>
                                    option.value === mark.assessmentType,
                                )?.label ?? mark.assessmentType}
                              </p>
                            </td>

                            <td className="px-5 py-4 text-sm font-medium tabular-nums text-slate-200">
                              {Number(mark.obtainedMarks)} /{" "}
                              {Number(mark.maxMarks)}
                            </td>

                            <td className="px-5 py-4">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs ${statusStyle.className}`}
                              >
                                <StatusIcon size={13} />
                                {mark.status}
                              </span>
                            </td>

                            <td className="max-w-48 px-5 py-4 text-xs text-slate-400">
                              {mark.reviewRemarks || "—"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="border-t border-slate-800 px-5 py-3 text-xs text-slate-500">
                Showing {visibleMarks.length} of {marks.length} records
              </div>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}