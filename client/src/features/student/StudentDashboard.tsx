import {
  GraduationCap,
  LayoutDashboard,
  UserRound,
  CalendarDays,
  ClipboardCheck,
  FileText,
  BookMarked,
  BookOpen,
  Clock3,
  CalendarCheck,
  ArrowUpRight,
  ClipboardList,
  RefreshCw,
  AlertCircle,
  Loader2,
} from "lucide-react";

import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";

import DashboardSidebar from "@/components/layouts/DashboardSidebar";
import DashboardHeader from "@/components/layouts/DashboardHeader";
import type { DashboardNavItem } from "@/components/layouts/DashboardSidebar";

import {
  useStudentAttendance,
  useStudentMarks,
  useStudentTimetable,
} from "@/features/student/studentApi";

// ============================================
// NAVIGATION
// ============================================

const navigation: DashboardNavItem[] = [
  {
    label: "Overview",
    icon: LayoutDashboard,
    path: "/student",
  },
  {
    label: "My Profile",
    icon: UserRound,
    path: "/student/profile",
  },
  {
    label: "My Timetable",
    icon: CalendarDays,
    path: "/student/timetable",
  },
  {
    label: "My Attendance",
    icon: ClipboardCheck,
    path: "/student/attendance",
  },
  {
    label: "Marks & Results",
    icon: FileText,
    path: "/student/marks",
  },
  {
    label: "My Courses",
    icon: BookMarked,
    path: "/student/my-courses",
  },
  {
    label: "My Quizzes",
    icon: ClipboardList,
    path: "/student/quizzes",
  },
];

// ============================================
// REUSABLE PIE CHART
// ============================================

type PieChartProps = {
  firstValue: number;
  secondValue: number;
  firstLabel: string;
  secondLabel: string;
  firstColor: string;
  secondColor: string;
  centerValue: string;
  centerLabel: string;
};

function PieChart({
  firstValue,
  secondValue,
  firstLabel,
  secondLabel,
  firstColor,
  secondColor,
  centerValue,
  centerLabel,
}: PieChartProps) {
  const total = firstValue + secondValue;

  const circumference = 2 * Math.PI * 42;

  const firstPercentage = total > 0 ? (firstValue / total) * 100 : 0;

  const firstLength = (firstPercentage / 100) * circumference;

  const secondLength = circumference - firstLength;

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row">
      <div className="relative h-44 w-44 shrink-0">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
          <circle
            cx="50"
            cy="50"
            r="42"
            fill="none"
            stroke="#263449"
            strokeWidth="11"
          />

          {total > 0 && (
            <>
              <circle
                cx="50"
                cy="50"
                r="42"
                fill="none"
                stroke={firstColor}
                strokeWidth="11"
                strokeDasharray={`${firstLength} ${circumference}`}
                strokeLinecap="butt"
              />

              {secondValue > 0 && firstValue > 0 && (
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  fill="none"
                  stroke={secondColor}
                  strokeWidth="11"
                  strokeDasharray={`${secondLength} ${circumference}`}
                  strokeDashoffset={-firstLength}
                  strokeLinecap="butt"
                />
              )}
            </>
          )}
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold text-white">{centerValue}</span>
          <span className="mt-1 text-xs text-slate-400">{centerLabel}</span>
        </div>
      </div>

      <div className="w-full space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span
              className="h-3 w-3 rounded-full"
              style={{ backgroundColor: firstColor }}
            />
            <span className="text-sm text-slate-400">{firstLabel}</span>
          </div>

          <span className="font-semibold text-white">{firstValue}</span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span
              className="h-3 w-3 rounded-full"
              style={{ backgroundColor: secondColor }}
            />
            <span className="text-sm text-slate-400">{secondLabel}</span>
          </div>

          <span className="font-semibold text-white">{secondValue}</span>
        </div>

        <div className="border-t border-white/10 pt-3">
          <p className="text-xs text-slate-500">Total: {total}</p>
        </div>
      </div>
    </div>
  );
}

// ============================================
// DASHBOARD
// ============================================

export default function StudentDashboard() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const firstName = user?.fullName?.split(" ")[0] ?? "Student";

  // Actual API queries
  const {
    data: attendanceData,
    isLoading: attendanceLoading,
    isError: attendanceError,
    refetch: refetchAttendance,
  } = useStudentAttendance();

  const {
    data: marksData,
    isLoading: marksLoading,
    isError: marksError,
    refetch: refetchMarks,
  } = useStudentMarks();

  const {
    data: timetableData,
    isLoading: timetableLoading,
    isError: timetableError,
    refetch: refetchTimetable,
  } = useStudentTimetable();

  // ============================================
  // ATTENDANCE CALCULATIONS
  // ============================================

  const attendanceSummary = useMemo(() => {
    const records = attendanceData?.attendance ?? [];

    const present = records.filter((item) => item.status === "PRESENT").length;

    const absent = records.filter((item) => item.status === "ABSENT").length;

    const total = present + absent;

    const percentage = total > 0 ? Math.round((present / total) * 100) : 0;

    return {
      present,
      absent,
      total,
      percentage,
    };
  }, [attendanceData]);

  // ============================================
  // MARKS CALCULATIONS
  // ============================================

  const marksSummary = useMemo(() => {
    const records = marksData?.marks ?? [];

    const obtained = records.reduce(
      (total, item) => total + Number(item.obtainedMarks || 0),
      0,
    );

    const maximum = records.reduce(
      (total, item) => total + Number(item.maxMarks || 0),
      0,
    );

    const remaining = Math.max(maximum - obtained, 0);

    const percentage = maximum > 0 ? Math.round((obtained / maximum) * 100) : 0;

    const subjects = new Set(records.map((item) => item.subjectId));

    return {
      obtained,
      maximum,
      remaining,
      percentage,
      assessmentCount: records.length,
      subjectCount: subjects.size,
    };
  }, [marksData]);

  // ============================================
  // TIMETABLE CALCULATIONS
  // ============================================

  const todayClasses = useMemo(() => {
    const today = new Date()
      .toLocaleDateString("en-US", { weekday: "long" })
      .toUpperCase();

    return (timetableData?.timetables ?? []).filter(
      (item) => item.isActive && item.dayOfWeek.toUpperCase() === today,
    );
  }, [timetableData]);

  const subjectCount = useMemo(() => {
    const timetables = timetableData?.timetables ?? [];

    return new Set(timetables.map((item) => item.subjectId)).size;
  }, [timetableData]);

  const isLoading = attendanceLoading || marksLoading || timetableLoading;

  const hasError = attendanceError || marksError || timetableError;

  const refreshDashboard = () => {
    void refetchAttendance();
    void refetchMarks();
    void refetchTimetable();
  };

  // ============================================
  // RENDER
  // ============================================

  return (
    <div className="min-h-screen bg-[#080E1B] text-slate-100">
      <div className="flex min-h-screen">
        {/* SIDEBAR - UNCHANGED */}
        <DashboardSidebar
          portalLabel="Student"
          navigation={navigation}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
          onLogout={handleLogout}
        />

        {/* MAIN CONTENT */}
        <main className="min-w-0 flex-1 lg:ml-64">
          {/* HEADER - UNCHANGED */}
          <DashboardHeader
            portalLabel="Student"
            pageTitle="Dashboard Overview"
            userName={user?.fullName ?? "Student"}
            roleLabel="Student"
            onMenuClick={() => setMobileOpen(true)}
          />

          <div className="mx-auto max-w-[1600px] space-y-8 p-5 sm:p-8">
            {/* WELCOME */}
            <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="mb-2 text-sm text-cyan-300">
                  Welcome back, {firstName}
                </p>

                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  Student Dashboard
                </h1>

                <p className="mt-2 text-sm text-slate-400">
                  Your academic performance and student activities at a glance.
                </p>
              </div>

              <button
                type="button"
                onClick={refreshDashboard}
                disabled={isLoading}
                className="flex items-center justify-center gap-2 self-start rounded-xl border border-white/10 bg-[#101A2B] px-4 py-3 text-sm text-slate-300 transition hover:border-cyan-400/30 hover:text-cyan-300 disabled:opacity-50"
              >
                <RefreshCw
                  size={16}
                  className={isLoading ? "animate-spin" : ""}
                />
                Refresh
              </button>
            </section>

            {/* ERROR MESSAGE */}
            {hasError && (
              <div className="flex flex-col gap-3 rounded-xl border border-red-400/20 bg-red-400/5 p-4 sm:flex-row sm:items-center">
                <AlertCircle className="shrink-0 text-red-400" size={20} />

                <p className="text-sm text-red-300">
                  Some dashboard data could not be loaded. Other available data
                  is still displayed.
                </p>
              </div>
            )}

            {/* ACADEMIC PERFORMANCE */}
            <section>
              <div className="mb-5">
                <h2 className="font-semibold text-white">
                  Academic Performance
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Your attendance and examination performance.
                </p>
              </div>

              <div className="grid gap-5 xl:grid-cols-2">
                {/* ATTENDANCE PIE CHART */}
                <article className="rounded-2xl border border-slate-800 bg-[#101A2B] p-5 sm:p-6">
                  <div className="mb-6 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <ClipboardCheck size={20} className="text-cyan-300" />
                        <h3 className="font-semibold text-white">
                          Attendance Overview
                        </h3>
                      </div>

                      <p className="mt-2 text-xs text-slate-500">
                        Present and absent lecture records
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigate("/student/attendance")}
                      className="rounded-lg p-2 text-slate-400 transition hover:bg-white/5 hover:text-cyan-300"
                      aria-label="View attendance"
                    >
                      <ArrowUpRight size={19} />
                    </button>
                  </div>

                  {attendanceLoading ? (
                    <div className="flex h-44 items-center justify-center">
                      <Loader2 className="animate-spin text-cyan-400" />
                    </div>
                  ) : attendanceError ? (
                    <p className="py-12 text-center text-sm text-red-300">
                      Unable to load attendance.
                    </p>
                  ) : attendanceSummary.total === 0 ? (
                    <div className="py-12 text-center">
                      <ClipboardCheck
                        className="mx-auto text-slate-600"
                        size={35}
                      />
                      <p className="mt-3 text-sm text-slate-400">
                        No attendance records available yet.
                      </p>
                    </div>
                  ) : (
                    <>
                      <PieChart
                        firstValue={attendanceSummary.present}
                        secondValue={attendanceSummary.absent}
                        firstLabel="Present"
                        secondLabel="Absent"
                        firstColor="#34D399"
                        secondColor="#F87171"
                        centerValue={`${attendanceSummary.percentage}%`}
                        centerLabel="Attendance"
                      />

                      <div className="mt-6 rounded-xl border border-white/5 bg-white/[0.03] p-4">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-slate-400">
                            Attendance Percentage
                          </span>

                          <span
                            className={`font-semibold ${
                              attendanceSummary.percentage >= 75
                                ? "text-emerald-300"
                                : "text-red-300"
                            }`}
                          >
                            {attendanceSummary.percentage}%
                          </span>
                        </div>
                      </div>
                    </>
                  )}
                </article>

                {/* MARKS PIE CHART */}
                <article className="rounded-2xl border border-slate-800 bg-[#101A2B] p-5 sm:p-6">
                  <div className="mb-6 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <AwardIcon />
                        <h3 className="font-semibold text-white">
                          Marks Overview
                        </h3>
                      </div>

                      <p className="mt-2 text-xs text-slate-500">
                        Obtained marks against maximum marks
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigate("/student/marks")}
                      className="rounded-lg p-2 text-slate-400 transition hover:bg-white/5 hover:text-cyan-300"
                      aria-label="View marks"
                    >
                      <ArrowUpRight size={19} />
                    </button>
                  </div>

                  {marksLoading ? (
                    <div className="flex h-44 items-center justify-center">
                      <Loader2 className="animate-spin text-cyan-400" />
                    </div>
                  ) : marksError ? (
                    <p className="py-12 text-center text-sm text-red-300">
                      Unable to load marks.
                    </p>
                  ) : marksSummary.maximum === 0 ? (
                    <div className="py-12 text-center">
                      <FileText className="mx-auto text-slate-600" size={35} />
                      <p className="mt-3 text-sm text-slate-400">
                        No approved marks available yet.
                      </p>
                    </div>
                  ) : (
                    <>
                      <PieChart
                        firstValue={marksSummary.obtained}
                        secondValue={marksSummary.remaining}
                        firstLabel="Obtained"
                        secondLabel="Remaining"
                        firstColor="#38BDF8"
                        secondColor="#FBBF24"
                        centerValue={`${marksSummary.percentage}%`}
                        centerLabel="Score"
                      />

                      <div className="mt-6 rounded-xl border border-white/5 bg-white/[0.03] p-4">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-slate-400">
                            Total Marks
                          </span>

                          <span className="font-semibold text-white">
                            {marksSummary.obtained} / {marksSummary.maximum}
                          </span>
                        </div>

                        <p className="mt-2 text-xs text-slate-500">
                          Based on {marksSummary.assessmentCount} approved
                          assessments.
                        </p>
                      </div>
                    </>
                  )}
                </article>
              </div>
            </section>

            {/* ============================================
    ACADEMIC SUMMARY
============================================ */}

            <section>
              <div className="mb-5">
                <h2 className="font-semibold text-white">Academic Summary</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Your academic activities at a glance.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {/* TODAY'S CLASSES */}
                <button
                  type="button"
                  onClick={() => navigate("/student/timetable")}
                  className="group rounded-2xl border border-slate-800 bg-[#101A2B] p-5 text-left transition hover:-translate-y-1 hover:border-cyan-400/30"
                >
                  <div className="flex items-center justify-between">
                    <div className="rounded-xl bg-blue-400/10 p-3 text-blue-300">
                      <Clock3 size={22} />
                    </div>
                    <ArrowUpRight
                      size={18}
                      className="text-slate-600 transition group-hover:text-cyan-300"
                    />
                  </div>

                  <p className="mt-5 text-sm text-slate-400">Today's Classes</p>

                  <p className="mt-2 text-3xl font-bold text-white">
                    {timetableLoading ? "..." : todayClasses.length}
                  </p>

                  <p className="mt-2 text-xs text-slate-500">
                    Scheduled for today
                  </p>
                </button>

                {/* MY SUBJECTS */}
                <button
                  type="button"
                  onClick={() => navigate("/student/timetable")}
                  className="group rounded-2xl border border-slate-800 bg-[#101A2B] p-5 text-left transition hover:-translate-y-1 hover:border-cyan-400/30"
                >
                  <div className="flex items-center justify-between">
                    <div className="rounded-xl bg-amber-400/10 p-3 text-amber-300">
                      <BookOpen size={22} />
                    </div>
                    <ArrowUpRight
                      size={18}
                      className="text-slate-600 transition group-hover:text-cyan-300"
                    />
                  </div>

                  <p className="mt-5 text-sm text-slate-400">My Subjects</p>

                  <p className="mt-2 text-3xl font-bold text-white">
                    {timetableLoading || marksLoading
                      ? "..."
                      : Math.max(subjectCount, marksSummary.subjectCount)}
                  </p>

                  <p className="mt-2 text-xs text-slate-500">
                    Unique subjects in academic records
                  </p>
                </button>

                {/* APPROVED ASSESSMENTS */}
                <button
                  type="button"
                  onClick={() => navigate("/student/marks")}
                  className="group rounded-2xl border border-slate-800 bg-[#101A2B] p-5 text-left transition hover:-translate-y-1 hover:border-cyan-400/30"
                >
                  <div className="flex items-center justify-between">
                    <div className="rounded-xl bg-violet-400/10 p-3 text-violet-300">
                      <FileText size={22} />
                    </div>
                    <ArrowUpRight
                      size={18}
                      className="text-slate-600 transition group-hover:text-cyan-300"
                    />
                  </div>

                  <p className="mt-5 text-sm text-slate-400">
                    Approved Assessments
                  </p>

                  <p className="mt-2 text-3xl font-bold text-white">
                    {marksLoading ? "..." : marksSummary.assessmentCount}
                  </p>

                  <p className="mt-2 text-xs text-slate-500">
                    Published marks records
                  </p>
                </button>
              </div>
            </section>

            {/* ============================================
    TODAY'S TIMETABLE
============================================ */}

            <section>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-white">
                    Today's Timetable
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Your scheduled classes for today.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => navigate("/student/timetable")}
                  className="flex items-center gap-1 text-sm text-cyan-300 transition hover:text-cyan-200"
                >
                  View Full Timetable
                  <ArrowUpRight size={16} />
                </button>
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#101A2B]">
                {timetableLoading ? (
                  <div className="flex justify-center p-10">
                    <Loader2 className="animate-spin text-cyan-400" />
                  </div>
                ) : timetableError ? (
                  <div className="p-8 text-center text-sm text-red-300">
                    Unable to load timetable.
                  </div>
                ) : todayClasses.length === 0 ? (
                  <div className="p-10 text-center">
                    <CalendarDays
                      size={36}
                      className="mx-auto text-slate-600"
                    />
                    <p className="mt-3 font-medium text-slate-300">
                      No classes scheduled for today
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Enjoy your free time!
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-white/5">
                    {todayClasses
                      .slice()
                      .sort((a, b) => a.startTime.localeCompare(b.startTime))
                      .map((item, index) => (
                        <div
                          key={item.id}
                          className="flex flex-col justify-between gap-4 p-5 transition hover:bg-white/[0.02] sm:flex-row sm:items-center"
                        >
                          <div className="flex items-center gap-4">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300">
                              <BookOpen size={21} />
                            </div>

                            <div>
                              <h3 className="font-semibold text-white">
                                {item.subjectName || "Subject"}
                              </h3>

                              <p className="mt-1 text-xs text-slate-400">
                                {item.subjectCode || "Code unavailable"}
                              </p>

                              <p className="mt-1 text-xs text-slate-500">
                                Faculty: {item.facultyName || "Not available"}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-5 sm:gap-8">
                            <div>
                              <p className="text-xs text-slate-500">Time</p>
                              <p className="mt-1 text-sm font-medium text-white">
                                {item.startTime.slice(0, 5)} –{" "}
                                {item.endTime.slice(0, 5)}
                              </p>
                            </div>

                            <div>
                              <p className="text-xs text-slate-500">Room</p>
                              <p className="mt-1 text-sm font-medium text-white">
                                {item.roomNumber || "N/A"}
                              </p>
                            </div>

                            <span className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-xs text-cyan-300">
                              Class {index + 1}
                            </span>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </section>

            {/* ============================================
    STUDENT SERVICES
============================================ */}

            <section>
              <div className="mb-5">
                <h2 className="font-semibold text-white">Student Services</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Quickly access your academic information and learning tools.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {[
                  {
                    label: "My Profile",
                    description: "Manage your personal information.",
                    icon: UserRound,
                    path: "/student/profile",
                    color: "cyan",
                  },
                  {
                    label: "My Timetable",
                    description: "View your complete class schedule.",
                    icon: CalendarDays,
                    path: "/student/timetable",
                    color: "blue",
                  },
                  {
                    label: "My Attendance",
                    description: "Track your attendance records.",
                    icon: CalendarCheck,
                    path: "/student/attendance",
                    color: "violet",
                  },
                  {
                    label: "Marks & Results",
                    description: "Check your academic performance.",
                    icon: FileText,
                    path: "/student/marks",
                    color: "amber",
                  },
                  {
                    label: "My Courses",
                    description: "Continue learning your enrolled courses.",
                    icon: BookMarked,
                    path: "/student/my-courses",
                    color: "emerald",
                  },
                  {
                    label: "My Quizzes",
                    description: "Attempt quizzes and review your results.",
                    icon: ClipboardList,
                    path: "/student/quizzes",
                    color: "rose",
                  },
                ].map((item) => {
                  const Icon = item.icon;

                  const colors: Record<string, string> = {
                    cyan: "bg-cyan-400/10 text-cyan-300 ring-cyan-400/20",
                    blue: "bg-blue-400/10 text-blue-300 ring-blue-400/20",
                    violet:
                      "bg-violet-400/10 text-violet-300 ring-violet-400/20",
                    amber: "bg-amber-400/10 text-amber-300 ring-amber-400/20",
                    emerald:
                      "bg-emerald-400/10 text-emerald-300 ring-emerald-400/20",
                    rose: "bg-rose-400/10 text-rose-300 ring-rose-400/20",
                  };

                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => navigate(item.path)}
                      className="group rounded-2xl border border-slate-800 bg-[#101A2B] p-5 text-left transition duration-200 hover:-translate-y-1 hover:border-cyan-400/30 hover:shadow-lg hover:shadow-cyan-950/20"
                    >
                      <div className="flex items-center justify-between">
                        <div
                          className={`rounded-xl p-3 ring-1 ${colors[item.color]}`}
                        >
                          <Icon size={21} />
                        </div>

                        <ArrowUpRight
                          size={19}
                          className="text-slate-600 transition group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-cyan-300"
                        />
                      </div>

                      <h3 className="mt-5 font-semibold text-white">
                        {item.label}
                      </h3>

                      <p className="mt-2 text-xs leading-5 text-slate-500">
                        {item.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* ============================================
    STUDENT PORTAL INFORMATION
============================================ */}

            <section className="rounded-2xl border border-cyan-400/10 bg-cyan-400/[0.04] p-5 sm:p-6">
              <div className="flex items-start gap-4">
                <div className="rounded-xl bg-cyan-400/10 p-3 text-cyan-300">
                  <GraduationCap size={22} />
                </div>

                <div>
                  <h2 className="font-semibold text-white">
                    Your Student Portal
                  </h2>

                  <p className="mt-2 text-sm leading-6 text-slate-400">
                    Access your academic information, monitor your performance,
                    manage your courses and stay updated with your learning
                    activities.
                  </p>
                </div>
              </div>
            </section>

            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-5 text-xs text-slate-600">
              <span>College ERP · Student Portal</span>
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}

// Small icon component for the marks chart heading
function AwardIcon() {
  return <FileText size={20} className="text-emerald-300" />;
}
