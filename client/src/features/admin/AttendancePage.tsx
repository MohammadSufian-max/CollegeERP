
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  GraduationCap,
  LayoutDashboard,
  Users,
  Building2,
  BookOpen,
  CalendarDays,
  ShieldCheck,
  ClipboardCheck,
  FileText,
  Settings,
  LogOut,
  Bell,
  ChevronDown,
  Search,
  RefreshCw,
  Filter,
  X,
  CheckCircle2,
  XCircle,
  Clock3,
  ChevronLeft,
  ChevronRight,
  Pencil,
} from "lucide-react";

import api from "@/api/axios";
import { useAuthStore } from "@/stores/authStore";

type AttendanceStatus = "PRESENT" | "ABSENT";

interface AttendanceRecord {
  id: number;
  lectureDate: string;
  status: AttendanceStatus;
  student: {
    id: number;
    fullName: string;
    email: string;
  };
  timetable: {
    id: number;
    semester: number;
    dayOfWeek: string;
    startTime: string;
    endTime: string;
    roomNumber: string | null;
  };
  department: {
    id: number;
    name: string;
  };
  subject: {
    id: number;
    name: string;
    code: string;
  };
  markedById: number;
  correctedById: number | null;
  correctionReason: string | null;
  correctedAt: string | null;
}

interface AttendanceResponse {
  success: boolean;
  attendance: AttendanceRecord[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

interface Filters {
  date: string;
  departmentId: string;
  semester: string;
  subjectId: string;
  studentId: string;
  status: string;
}

const navItems = [
  { label: "Overview", icon: LayoutDashboard, path: "/admin" },
  { label: "Students", icon: GraduationCap, path: "/admin/students" },
  { label: "Faculty", icon: Users, path: "/admin/faculty" },
  { label: "Departments", icon: Building2, path: "/admin/departments" },
  { label: "Subjects", icon: BookOpen, path: "/admin/subjects" },
  { label: "Timetable", icon: CalendarDays, path: "/admin/timetable" },
  { label: "Attendance", icon: ClipboardCheck, path: "/admin/attendance" },
  { label: "Marks & Results", icon: FileText, path: "/admin/marks" },
  {
  label: "Access Control",
  icon: ShieldCheck,
  path: "/admin/access-control",
},
];

const initialFilters: Filters = {
  date: "",
  departmentId: "",
  semester: "",
  subjectId: "",
  studentId: "",
  status: "",
};

export default function AttendancePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const [filters, setFilters] = useState<Filters>(initialFilters);
  const [page, setPage] = useState(1);
  const [selectedRecord, setSelectedRecord] =
    useState<AttendanceRecord | null>(null);
  const [correctionStatus, setCorrectionStatus] =
    useState<AttendanceStatus>("PRESENT");
  const [correctionReason, setCorrectionReason] = useState("");

  const limit = 10;

  const {
    data,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["admin-attendance", filters, page],
    queryFn: async () => {
      const params: Record<string, string | number> = {
        page,
        limit,
      };

      Object.entries(filters).forEach(([key, value]) => {
        if (value.trim()) {
          params[key] = value.trim();
        }
      });

      const response = await api.get<AttendanceResponse>(
        "/admin/attendance",
        { params }
      );

      return response.data;
    },
  });

  const attendance = data?.attendance ?? [];
  const pagination = data?.pagination;

  const presentCount = attendance.filter(
    (record) => record.status === "PRESENT"
  ).length;

  const absentCount = attendance.filter(
    (record) => record.status === "ABSENT"
  ).length;

  const attendanceRate =
    attendance.length > 0
      ? Math.round((presentCount / attendance.length) * 100)
      : 0;

  const correctionMutation = useMutation({
    mutationFn: async () => {
      if (!selectedRecord) {
        throw new Error("No attendance record selected.");
      }

      const response = await api.patch(
        `/admin/attendance/${selectedRecord.id}/correction`,
        {
          status: correctionStatus,
          reason: correctionReason.trim(),
        }
      );

      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["admin-attendance"],
      });

      setSelectedRecord(null);
      setCorrectionReason("");
    },
  });

  const updateFilter = (key: keyof Filters, value: string) => {
    setFilters((previous) => ({
      ...previous,
      [key]: value,
    }));
    setPage(1);
  };

  const clearFilters = () => {
    setFilters(initialFilters);
    setPage(1);
  };

  const openCorrection = (record: AttendanceRecord) => {
    setSelectedRecord(record);
    setCorrectionStatus(record.status);
    setCorrectionReason("");
    correctionMutation.reset();
  };

  const closeCorrection = () => {
    if (correctionMutation.isPending) return;

    setSelectedRecord(null);
    setCorrectionReason("");
    correctionMutation.reset();
  };

  const formatDate = (date: string) => {
    return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatTime = (time: string) => {
    return new Date(`1970-01-01T${time}`).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const summaryCards = [
    {
      label: "Records on Page",
      value: attendance.length,
      icon: ClipboardCheck,
      color: "text-cyan-300 bg-cyan-400/10",
    },
    {
      label: "Present",
      value: presentCount,
      icon: CheckCircle2,
      color: "text-emerald-300 bg-emerald-400/10",
    },
    {
      label: "Absent",
      value: absentCount,
      icon: XCircle,
      color: "text-rose-300 bg-rose-400/10",
    },
    {
      label: "Attendance Rate",
      value: `${attendanceRate}%`,
      icon: Clock3,
      color: "text-violet-300 bg-violet-400/10",
    },
  ];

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
              <p className="text-xs text-slate-500">Administration</p>
            </div>
          </div>

          <div className="px-4 pt-7">
            <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
              Main Menu
            </p>

            <nav className="space-y-1">
              {navItems.map(({ label, icon: Icon, path }) => {
                const active = label === "Attendance";

                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => navigate(path)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${
                      active
                        ? "border border-cyan-400/10 bg-cyan-400/10 font-medium text-cyan-300"
                        : "text-slate-400 hover:bg-white/5 hover:text-white"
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
            <button
              type="button"
              className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-400 hover:bg-white/5"
            >
              <Settings size={18} />
              Settings
            </button>

            <button
              type="button"
              onClick={logout}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-rose-400 hover:bg-rose-400/10"
            >
              <LogOut size={18} />
              Sign out
            </button>
          </div>
        </aside>

        {/* Main */}
        <main className="min-w-0 flex-1">
          {/* Header */}
          <header className="sticky top-0 z-10 flex h-20 items-center justify-between border-b border-slate-800 bg-[#080E1B]/90 px-5 backdrop-blur-xl sm:px-8">
            <div>
              <p className="text-xs text-slate-500">
                Administration / Attendance
              </p>
              <h2 className="text-sm font-semibold sm:text-base">
                Attendance Management
              </h2>
            </div>

            <div className="flex items-center gap-3 sm:gap-5">
              <button
                type="button"
                className="relative rounded-xl border border-slate-700 p-2.5 text-slate-400"
                aria-label="Notifications"
              >
                <Bell size={18} />
              </button>

              <div className="flex items-center gap-2 border-l border-slate-800 pl-3 sm:pl-5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 text-sm font-bold text-white">
                  {user?.fullName?.charAt(0) ?? "A"}
                </div>
                <div className="hidden sm:block">
                  <p className="max-w-32 truncate text-sm font-medium">
                    {user?.fullName}
                  </p>
                  <p className="text-xs text-slate-500">Administrator</p>
                </div>
                <ChevronDown
                  size={15}
                  className="hidden text-slate-500 sm:block"
                />
              </div>
            </div>
          </header>

          <div className="mx-auto max-w-[1600px] space-y-7 p-5 sm:p-8">
            {/* Heading */}
            <section className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="mb-2 text-sm text-cyan-300">
                  Academic monitoring
                </p>
                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  Attendance
                </h1>
                <p className="mt-2 text-sm text-slate-400">
                  Monitor student attendance and manage historical corrections.
                </p>
              </div>

              <button
                type="button"
                onClick={() => refetch()}
                className="flex items-center gap-2 rounded-xl border border-slate-700 bg-[#101A2B] px-4 py-3 text-sm text-slate-300 transition hover:border-cyan-400/40 hover:text-cyan-300"
              >
                <RefreshCw size={16} />
                Refresh
              </button>
            </section>

            {/* Summary cards */}
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {summaryCards.map(({ label, value, icon: Icon, color }) => (
                <article
                  key={label}
                  className="rounded-2xl border border-slate-800 bg-[#101A2B] p-5"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-slate-400">{label}</p>
                    <div className={`rounded-xl p-2.5 ${color}`}>
                      <Icon size={19} />
                    </div>
                  </div>
                  <p className="mt-4 text-3xl font-bold">
                    {isLoading ? "—" : value}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    Current filtered page
                  </p>
                </article>
              ))}
            </section>

            {/* Attendance records */}
            <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#101A2B]">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 p-5">
                <div>
                  <h2 className="font-semibold">Attendance Records</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    {pagination?.total ?? 0} matching records found
                  </p>
                </div>

                <span className="rounded-lg bg-cyan-400/10 px-3 py-2 text-xs font-medium text-cyan-300">
                  Admin View
                </span>
              </div>

              {/* Filters */}
              <div className="space-y-4 border-b border-slate-800 p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-medium text-slate-300">
                    <Filter size={16} className="text-cyan-300" />
                    Filter Records
                  </div>

                  <button
                    type="button"
                    onClick={clearFilters}
                    className="flex items-center gap-1.5 text-xs text-slate-400 transition hover:text-cyan-300"
                  >
                    <X size={14} />
                    Clear filters
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                  <div>
                    <label className="mb-2 block text-xs text-slate-500">
                      Lecture Date
                    </label>
                    <input
                      type="date"
                      value={filters.date}
                      onChange={(e) => updateFilter("date", e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-[#0B1423] px-3 py-2.5 text-sm text-slate-300 outline-none focus:border-cyan-400/50"
                    />
                  </div>

                  {(
                    [
                      ["departmentId", "Department ID"],
                      ["semester", "Semester"],
                      ["subjectId", "Subject ID"],
                      ["studentId", "Student ID"],
                    ] as const
                  ).map(([key, label]) => (
                    <div key={key}>
                      <label className="mb-2 block text-xs text-slate-500">
                        {label}
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={filters[key]}
                        onChange={(e) => updateFilter(key, e.target.value)}
                        placeholder="All"
                        className="w-full rounded-xl border border-slate-700 bg-[#0B1423] px-3 py-2.5 text-sm text-slate-300 outline-none placeholder:text-slate-600 focus:border-cyan-400/50"
                      />
                    </div>
                  ))}

                  <div>
                    <label className="mb-2 block text-xs text-slate-500">
                      Attendance Status
                    </label>
                    <select
                      value={filters.status}
                      onChange={(e) => updateFilter("status", e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-[#0B1423] px-3 py-2.5 text-sm text-slate-300 outline-none focus:border-cyan-400/50"
                    >
                      <option value="">All Status</option>
                      <option value="PRESENT">Present</option>
                      <option value="ABSENT">Absent</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Error */}
              {isError && (
                <div className="m-5 rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-300">
                  Failed to load attendance records. Check your backend
                  connection and admin session.
                  <button
                    type="button"
                    onClick={() => refetch()}
                    className="ml-2 underline"
                  >
                    Retry
                  </button>
                </div>
              )}

              {/* Table */}
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1100px] text-left">
                  <thead>
                    <tr className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-500">
                      <th className="px-5 py-4 font-medium">Student</th>
                      <th className="px-5 py-4 font-medium">Subject</th>
                      <th className="px-5 py-4 font-medium">Department</th>
                      <th className="px-5 py-4 font-medium">Lecture</th>
                      <th className="px-5 py-4 font-medium">Date</th>
                      <th className="px-5 py-4 font-medium">Status</th>
                      <th className="px-5 py-4 text-right font-medium">
                        Action
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-800/80">
                    {isLoading &&
                      Array.from({ length: 5 }).map((_, index) => (
                        <tr key={index}>
                          {Array.from({ length: 7 }).map((__, cell) => (
                            <td key={cell} className="px-5 py-5">
                              <div className="h-4 animate-pulse rounded bg-slate-800" />
                            </td>
                          ))}
                        </tr>
                      ))}

                    {!isLoading &&
                      !isError &&
                      attendance.map((record) => (
                        <tr
                          key={record.id}
                          className="transition hover:bg-white/[0.025]"
                        >
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-400/10 font-semibold text-cyan-300">
                                {record.student.fullName
                                  ?.charAt(0)
                                  .toUpperCase() ?? "S"}
                              </div>
                              <div>
                                <p className="text-sm font-medium text-slate-200">
                                  {record.student.fullName}
                                </p>
                                <p className="text-xs text-slate-500">
                                  ID: #{record.student.id}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <p className="text-sm text-slate-200">
                              {record.subject.name}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {record.subject.code}
                            </p>
                          </td>

                          <td className="px-5 py-4">
                            <p className="text-sm text-slate-300">
                              {record.department.name}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              Semester {record.timetable.semester}
                            </p>
                          </td>

                          <td className="px-5 py-4">
                            <p className="text-sm text-slate-300">
                              {formatTime(record.timetable.startTime)} -{" "}
                              {formatTime(record.timetable.endTime)}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {record.timetable.roomNumber ?? "Room not assigned"}
                            </p>
                          </td>

                          <td className="px-5 py-4 text-sm text-slate-400">
                            {formatDate(record.lectureDate)}
                          </td>

                          <td className="px-5 py-4">
                            <div className="space-y-1.5">
                              <span
                                className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium ${
                                  record.status === "PRESENT"
                                    ? "bg-emerald-400/10 text-emerald-300"
                                    : "bg-rose-400/10 text-rose-300"
                                }`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${
                                    record.status === "PRESENT"
                                      ? "bg-emerald-400"
                                      : "bg-rose-400"
                                  }`}
                                />
                                {record.status}
                              </span>

                              {record.correctedAt && (
                                <p className="text-[10px] text-amber-300">
                                  Corrected
                                </p>
                              )}
                            </div>
                          </td>

                          <td className="px-5 py-4 text-right">
                            <button
                              type="button"
                              onClick={() => openCorrection(record)}
                              disabled={
                                record.lectureDate >=
                                new Date().toLocaleDateString("en-CA", {
                                  timeZone: "Asia/Kolkata",
                                })
                              }
                              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-cyan-400/40 hover:text-cyan-300 disabled:cursor-not-allowed disabled:opacity-40"
                              title="Correct historical attendance"
                            >
                              <Pencil size={14} />
                              Correct
                            </button>
                          </td>
                        </tr>
                      ))}

                    {!isLoading && !isError && attendance.length === 0 && (
                      <tr>
                        <td colSpan={7} className="px-5 py-16 text-center">
                          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800 text-slate-400">
                            <ClipboardCheck size={23} />
                          </div>
                          <p className="font-medium text-slate-300">
                            No attendance records found
                          </p>
                          <p className="mt-1 text-sm text-slate-500">
                            Try changing your filters or selecting another date.
                          </p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 p-5">
                <p className="text-xs text-slate-500">
                  Showing{" "}
                  {pagination && pagination.total > 0
                    ? (page - 1) * limit + 1
                    : 0}
                  {" - "}
                  {Math.min(page * limit, pagination?.total ?? 0)} of{" "}
                  {pagination?.total ?? 0} records
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1 || isLoading}
                    onClick={() => setPage((current) => current - 1)}
                    className="rounded-lg border border-slate-700 p-2 text-slate-400 transition hover:border-cyan-400/40 hover:text-cyan-300 disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label="Previous page"
                  >
                    <ChevronLeft size={17} />
                  </button>

                  <span className="min-w-20 text-center text-xs text-slate-400">
                    Page {pagination?.page ?? page} of{" "}
                    {pagination?.totalPages ?? 0}
                  </span>

                  <button
                    type="button"
                    disabled={
                      isLoading ||
                      page >= (pagination?.totalPages ?? 0)
                    }
                    onClick={() => setPage((current) => current + 1)}
                    className="rounded-lg border border-slate-700 p-2 text-slate-400 transition hover:border-cyan-400/40 hover:text-cyan-300 disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label="Next page"
                  >
                    <ChevronRight size={17} />
                  </button>
                </div>
              </div>
            </section>

            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-5 text-xs text-slate-600">
              <span>College ERP · Administration Portal</span>
              <span>Midnight Campus Theme</span>
            </footer>
          </div>
        </main>
      </div>

      {/* Historical correction modal */}
      {selectedRecord && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={closeCorrection}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="correction-title"
            className="w-full max-w-lg rounded-2xl border border-slate-700 bg-[#101A2B] p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 id="correction-title" className="text-lg font-semibold">
                  Correct Attendance
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Historical attendance correction
                </p>
              </div>

              <button
                type="button"
                onClick={closeCorrection}
                className="rounded-lg p-2 text-slate-400 hover:bg-white/5"
                aria-label="Close dialog"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mb-5 space-y-3 rounded-xl bg-[#0B1423] p-4">
              <div>
                <p className="text-xs text-slate-500">Student</p>
                <p className="mt-1 text-sm font-medium text-slate-200">
                  {selectedRecord.student.fullName}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Subject</p>
                <p className="mt-1 text-sm text-slate-200">
                  {selectedRecord.subject.name} ({selectedRecord.subject.code})
                </p>
              </div>

              <div className="flex flex-wrap justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-500">Lecture Date</p>
                  <p className="mt-1 text-sm text-slate-200">
                    {formatDate(selectedRecord.lectureDate)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Current Status</p>
                  <p className="mt-1 text-sm font-medium text-amber-300">
                    {selectedRecord.status}
                  </p>
                </div>
              </div>
            </div>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                correctionMutation.mutate();
              }}
              className="space-y-4"
            >
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  New Attendance Status
                </label>

                <div className="grid grid-cols-2 gap-3">
                  {(["PRESENT", "ABSENT"] as AttendanceStatus[]).map(
                    (status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setCorrectionStatus(status)}
                        className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                          correctionStatus === status
                            ? status === "PRESENT"
                              ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300"
                              : "border-rose-400/40 bg-rose-400/10 text-rose-300"
                            : "border-slate-700 text-slate-400 hover:bg-white/5"
                        }`}
                      >
                        {status}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="correction-reason"
                  className="mb-2 block text-sm font-medium text-slate-300"
                >
                  Correction Reason
                  <span className="ml-1 text-rose-400">*</span>
                </label>

                <textarea
                  id="correction-reason"
                  value={correctionReason}
                  onChange={(event) =>
                    setCorrectionReason(event.target.value)
                  }
                  maxLength={500}
                  rows={4}
                  required
                  placeholder="Explain why this attendance record needs correction..."
                  className="w-full resize-none rounded-xl border border-slate-700 bg-[#0B1423] px-4 py-3 text-sm text-slate-200 outline-none placeholder:text-slate-600 focus:border-cyan-400/50"
                />

                <p className="mt-1 text-right text-xs text-slate-500">
                  {correctionReason.length}/500
                </p>
              </div>

              {correctionMutation.isError && (
                <p className="rounded-lg border border-rose-500/20 bg-rose-500/10 p-3 text-sm text-rose-300">
                  {(correctionMutation.error as Error)?.message ||
                    "Unable to correct attendance. Please try again."}
                </p>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeCorrection}
                  disabled={correctionMutation.isPending}
                  className="rounded-xl border border-slate-700 px-4 py-3 text-sm text-slate-300 transition hover:bg-white/5 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    correctionMutation.isPending ||
                    !correctionReason.trim() ||
                    correctionReason.trim().length > 500
                  }
                  className="rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {correctionMutation.isPending
                    ? "Saving..."
                    : "Save Correction"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
