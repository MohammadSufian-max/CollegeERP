
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import DashboardSidebar from "@/components/layouts/DashboardSidebar";
import DashboardHeader from "@/components/layouts/DashboardHeader";
import type { DashboardNavItem } from "@/components/layouts/DashboardSidebar";

import { useAuthStore } from "@/stores/authStore";
import api from "@/api/axios";

import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock3,
  GraduationCap,
  Loader2,
  RefreshCw,
  UserRound,
  LayoutDashboard,
  UsersRound,
  Activity,
  Users,
  Building2,
  CalendarDays,
  ClipboardCheck,
  FileText,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";

// TYPES
interface Lesson {
  id: number;
  title: string;
  isCompleted: boolean;
}

interface StudentProgress {
  courseId: number;
  student: {
    id: number;
    fullName: string;
    email: string;
  };
  course: {
    id: number;
    title: string;
    courseCode?: string;
  };
  totalLessons: number;
  completedLessons: number;
  pendingLessons: number;
  progressPercentage: number;
  lessons: Lesson[];
}

// ADMIN NAVIGATION
const navigation: DashboardNavItem[] = [
  { label: "Overview", path: "/admin", icon: LayoutDashboard },
  { label: "Students", path: "/admin/students", icon: Users },
  { label: "Faculty", path: "/admin/faculty", icon: GraduationCap },
  { label: "Departments", path: "/admin/departments", icon: Building2 },
  { label: "Subjects", path: "/admin/subjects", icon: BookOpen },
  { label: "Courses", path: "/admin/courses", icon: BookOpen },
  {
  label: "Enrolled Students",
  path: "/admin/enrolled-students",
  icon: UsersRound,
},
  { label: "Timetable", path: "/admin/timetable", icon: CalendarDays },
  { label: "Attendance", path: "/admin/attendance", icon: ClipboardCheck },
  { label: "Marks & Results", path: "/admin/marks", icon: FileText },
  { label: "Access Control", path: "/admin/access-control", icon: ShieldCheck },
  
];

// STAT CARD
function StatCard({
  label,
  value,
  icon,
  color,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  color: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-[#101A2B] p-5 transition duration-200 hover:border-slate-700">
      <div className="mb-4 flex items-center justify-between">
        <div className={`rounded-xl bg-white/[0.04] p-3 ${color}`}>
          {icon}
        </div>
      </div>

      <p className="text-2xl font-bold text-white">
        {value}
      </p>

      <p className="mt-1 text-sm text-slate-400">
        {label}
      </p>
    </div>
  );
}

// MAIN PAGE
export default function StudentLessonProgressPage() {
  const { courseId, studentId } = useParams();
  const navigate = useNavigate();

  // ADMIN AUTH
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const [mobileOpen, setMobileOpen] = useState(false);

  // VALIDATION
  const validIds =
    !!courseId &&
    !!studentId &&
    Number.isSafeInteger(Number(courseId)) &&
    Number(courseId) > 0 &&
    Number.isSafeInteger(Number(studentId)) &&
    Number(studentId) > 0;

  // FETCH STUDENT PROGRESS
  const {
    data: progress,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useQuery<StudentProgress>({
    queryKey: [
      "admin-student-lesson-progress",
      courseId,
      studentId,
    ],
    queryFn: async () => {
      const response = await api.get(
        `/admin/courses/${courseId}/students/${studentId}/progress`
      );

      return response.data?.data;
    },
    enabled: validIds,
  });

  const percentage = Math.min(
    100,
    Math.max(0, progress?.progressPercentage ?? 0)
  );

  return (
    <div className="min-h-screen bg-[#080E1B] text-slate-100">
      <div className="flex min-h-screen">

        {/* ADMIN SIDEBAR */}
        <DashboardSidebar
          portalLabel="Administration"
          navigation={navigation}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
          onLogout={logout}
        />

        {/* MAIN CONTENT */}
        <main className="min-w-0 flex-1 lg:ml-64">

          {/* ADMIN HEADER */}
          <DashboardHeader
            portalLabel="Administration"
            pageTitle="Student Learning Progress"
            userName={user?.fullName ?? "Administrator"}
            roleLabel="Administrator"
            onMenuClick={() => setMobileOpen(true)}
          />

          <div className="mx-auto max-w-[1600px] space-y-6 p-5 sm:p-8">

            {/* BACK NAVIGATION */}
            <button
              type="button"
              onClick={() => navigate(`/admin/courses/${courseId}`)}
              className="inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-cyan-300"
            >
              <ArrowLeft size={17} />
              Back to Course Details
            </button>

            {/* PAGE HEADING */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="mb-2 flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-cyan-400" />
                  <p className="text-sm font-medium text-cyan-300">
                    Course Management
                  </p>
                </div>

                <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  Student Learning Progress
                </h1>

                <p className="mt-2 text-sm text-slate-400">
                  Monitor lesson completion and track individual student performance.
                </p>
              </div>

              <button
                type="button"
                onClick={() => refetch()}
                disabled={!validIds || isFetching}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#101A2B] px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:border-cyan-400/40 hover:bg-cyan-400/5 hover:text-cyan-300 disabled:opacity-50"
              >
                <RefreshCw
                  size={16}
                  className={isFetching ? "animate-spin" : ""}
                />
                Refresh
              </button>
            </div>

            {/* INVALID ID */}
            {!validIds && (
              <div className="rounded-2xl border border-rose-500/20 bg-rose-500/10 p-6">
                <div className="flex items-center gap-3 text-rose-300">
                  <AlertCircle size={20} />
                  <p className="font-medium">
                    Invalid course ID or student ID.
                  </p>
                </div>
              </div>
            )}

            {/* LOADING */}
            {validIds && isLoading && (
              <div className="flex min-h-[400px] flex-col items-center justify-center gap-4 rounded-2xl border border-slate-800 bg-[#101A2B]">
                <Loader2
                  size={34}
                  className="animate-spin text-cyan-400"
                />
                <p className="text-sm text-slate-400">
                  Loading student progress...
                </p>
              </div>
            )}

            {/* ERROR */}
            {validIds && !isLoading && (isError || !progress) && (
              <div className="rounded-2xl border border-rose-500/20 bg-[#101A2B] p-8 text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-400">
                  <AlertCircle size={26} />
                </div>

                <h2 className="font-semibold text-white">
                  Unable to load student progress
                </h2>

                <p className="mt-2 text-sm text-slate-400">
                  Something went wrong while fetching the progress information.
                </p>

                <button
                  type="button"
                  onClick={() => refetch()}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-[#080E1B] transition hover:bg-cyan-300"
                >
                  <RefreshCw size={16} />
                  Try Again
                </button>
              </div>
            )}

            {/* SUCCESS CONTENT */}
            {validIds && !isLoading && !isError && progress && (
              <>

                {/* STUDENT AND COURSE INFORMATION */}
                <div className="grid gap-5 lg:grid-cols-2">

                  {/* STUDENT CARD */}
                  <section className="relative overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-br from-[#10253A] via-[#101A2B] to-[#101A2B] p-6">
                    <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-cyan-400/10 blur-3xl" />

                    <div className="relative flex items-center gap-4">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-cyan-400/20 bg-cyan-400/10 text-cyan-300">
                        <UserRound size={26} />
                      </div>

                      <div className="min-w-0">
                        <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                          Student Information
                        </p>

                        <h2 className="mt-1 truncate text-lg font-semibold text-white">
                          {progress.student?.fullName ?? `Student #${studentId}`}
                        </h2>

                        <p className="mt-1 truncate text-sm text-slate-400">
                          {progress.student?.email ?? "Email unavailable"}
                        </p>
                      </div>
                    </div>

                    <div className="relative mt-5 border-t border-white/5 pt-4">
                      <p className="text-xs text-slate-500">
                        Student ID
                      </p>
                      <p className="mt-1 text-sm font-medium text-slate-300">
                        #{progress.student?.id ?? studentId}
                      </p>
                    </div>
                  </section>

                  {/* COURSE CARD */}
                  <section className="relative overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-br from-[#211C3C] via-[#101A2B] to-[#101A2B] p-6">
                    <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-violet-400/10 blur-3xl" />

                    <div className="relative flex items-center gap-4">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-violet-400/20 bg-violet-400/10 text-violet-300">
                        <GraduationCap size={27} />
                      </div>

                      <div className="min-w-0">
                        <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                          Course Information
                        </p>

                        <h2 className="mt-1 truncate text-lg font-semibold text-white">
                          {progress.course?.title ?? `Course #${courseId}`}
                        </h2>

                        <p className="mt-1 text-sm text-slate-400">
                          {progress.course?.courseCode ?? "Course code unavailable"}
                        </p>
                      </div>
                    </div>

                    <div className="relative mt-5 border-t border-white/5 pt-4">
                      <p className="text-xs text-slate-500">
                        Course ID
                      </p>
                      <p className="mt-1 text-sm font-medium text-slate-300">
                        #{progress.course?.id ?? courseId}
                      </p>
                    </div>
                  </section>
                </div>

                {/* OVERALL PROGRESS */}
                <section className="rounded-2xl border border-slate-800 bg-[#101A2B] p-6 sm:p-7">

                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <div className="rounded-lg bg-cyan-400/10 p-2 text-cyan-300">
                          <Activity size={18} />
                        </div>

                        <h2 className="font-semibold text-white">
                          Overall Course Progress
                        </h2>
                      </div>

                      <p className="mt-2 text-sm text-slate-400">
                        Student's lesson completion overview.
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-3xl font-bold tracking-tight text-cyan-300">
                        {percentage}%
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Course completed
                      </p>
                    </div>
                  </div>

                  {/* PROGRESS BAR */}
                  <div className="mt-7 h-3 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-500 shadow-[0_0_15px_rgba(34,211,238,0.25)] transition-all duration-700"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>

                  <div className="mt-3 flex justify-between text-xs text-slate-500">
                    <span>0% Completed</span>
                    <span>100% Completed</span>
                  </div>
                </section>

                {/* STATISTICS */}
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">

                  <StatCard
                    label="Total Lessons"
                    value={progress.totalLessons}
                    icon={<BookOpen size={21} />}
                    color="text-cyan-300"
                  />

                  <StatCard
                    label="Completed Lessons"
                    value={progress.completedLessons}
                    icon={<CheckCircle2 size={21} />}
                    color="text-emerald-400"
                  />

                  <StatCard
                    label="Pending Lessons"
                    value={progress.pendingLessons}
                    icon={<Clock3 size={21} />}
                    color="text-amber-400"
                  />

                </div>

                {/* LESSON-WISE PROGRESS */}
                <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#101A2B]">

                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 p-5 sm:p-6">
                    <div>
                      <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-cyan-400/10 p-2.5 text-cyan-300">
                          <BookOpen size={20} />
                        </div>

                        <h2 className="font-semibold text-white">
                          Lesson-wise Progress
                        </h2>
                      </div>

                      <p className="mt-2 text-sm text-slate-400">
                        Track the completion status of every lesson.
                      </p>
                    </div>

                    <span className="rounded-full border border-slate-700 bg-slate-800/70 px-3 py-1.5 text-xs font-medium text-slate-300">
                      {progress.lessons?.length ?? 0} Lessons
                    </span>
                  </div>

                  {!progress.lessons?.length ? (
                    <div className="flex flex-col items-center justify-center px-5 py-14 text-center">
                      <div className="mb-4 rounded-2xl bg-slate-800 p-4 text-slate-500">
                        <BookOpen size={28} />
                      </div>

                      <h3 className="font-medium text-slate-200">
                        No lessons found
                      </h3>

                      <p className="mt-2 text-sm text-slate-500">
                        There are no lessons available in this course.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-800/80">

                      {progress.lessons.map((lesson, index) => (
                        <div
                          key={lesson.id}
                          className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 transition hover:bg-white/[0.02] sm:px-6"
                        >

                          <div className="flex min-w-0 items-center gap-4">

                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-800/70 text-sm font-semibold text-slate-400">
                              {String(index + 1).padStart(2, "0")}
                            </div>

                            <div className="min-w-0">
                              <p className="truncate font-medium text-slate-200">
                                {lesson.title}
                              </p>

                              <p className="mt-1 text-xs text-slate-500">
                                Lesson ID: {lesson.id}
                              </p>
                            </div>

                          </div>

                          {lesson.isCompleted ? (
                            <span className="inline-flex shrink-0 items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-xs font-semibold text-emerald-300">
                              <CheckCircle2 size={14} />
                              Completed
                            </span>
                          ) : (
                            <span className="inline-flex shrink-0 items-center gap-2 rounded-full border border-amber-400/20 bg-amber-400/10 px-3 py-1.5 text-xs font-semibold text-amber-300">
                              <Clock3 size={14} />
                              Pending
                            </span>
                          )}

                        </div>
                      ))}

                    </div>
                  )}
                </section>

                {/* FOOTER */}
                <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-5 text-xs text-slate-500">
                  <span>
                    College ERP · Administration Portal
                  </span>

                  <span>
                    Midnight Campus Theme
                  </span>
                </footer>

                {/* BACKGROUND FETCH INDICATOR */}
                {isFetching && (
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Loader2 size={13} className="animate-spin text-cyan-400" />
                    Refreshing student progress...
                  </div>
                )}

              </>
            )}

          </div>
        </main>
      </div>
    </div>
  );
}
