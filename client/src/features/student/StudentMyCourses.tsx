
import {
  BookOpen,
  LayoutDashboard,
  UserRound,
  CalendarDays,
  ClipboardCheck,
  FileText,
  Clock3,
  BookMarked,
  GraduationCap,
  ArrowUpRight,
  CheckCircle2,
  CirclePlay,
  ClipboardList,
  Loader2,
} from "lucide-react";

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import DashboardSidebar from "@/components/layouts/DashboardSidebar";
import DashboardHeader from "@/components/layouts/DashboardHeader";
import type { DashboardNavItem } from "@/components/layouts/DashboardSidebar";

import { useAuthStore } from "@/stores/authStore";
import api from "@/api/axios";

type ApiResponse<T> = {
  success: boolean;
  data: T;
};

type EnrolledCourse = {
  id: number;
  courseId: number;
  status: "ACTIVE" | "COMPLETED";
  enrolledAt: string;
  course: {
    id: number;
    title: string;
    courseCode: string;
    category: string;
    description: string | null;
    duration: number;
    thumbnail?: string | null;
    faculty?: {
      fullName: string;
    };
  };
  totalLessons: number;
  completedLessons: number;
  pendingLessons: number;
  progressPercentage: number;
};

const navigation: DashboardNavItem[] = [
  { label: "Overview", icon: LayoutDashboard, path: "/student" },
  { label: "My Profile", icon: UserRound, path: "/student/profile" },
  { label: "My Timetable", icon: CalendarDays, path: "/student/timetable" },
  { label: "My Attendance", icon: ClipboardCheck, path: "/student/attendance" },
  { label: "Marks & Results", icon: FileText, path: "/student/marks" },
  { label: "My Courses", icon: BookMarked, path: "/student/my-courses" },
  {
  label: "My Quizzes",
  icon: ClipboardList,
  path: "/student/quizzes",
},
];

export default function StudentMyCourses() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [filter, setFilter] = useState("ALL");

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const {
    data,
    isLoading,
    isError,
  } = useQuery<ApiResponse<EnrolledCourse[]>>({
    queryKey: ["student", "my-courses"],
    queryFn: async () => {
      const response = await api.get("/student/learning/my-courses");
      return response.data;
    },
  });

  const courses = data?.data ?? [];

  const filteredCourses = courses.filter((item) => {
    if (filter === "ALL") return true;
    if (filter === "COMPLETED") return item.status === "COMPLETED";
    if (filter === "IN_PROGRESS") return item.status === "ACTIVE";
    return true;
  });

  const completedCourses = courses.filter(
    (item) => item.status === "COMPLETED"
  ).length;

  const totalLessons = courses.reduce(
    (sum, item) => sum + item.totalLessons,
    0
  );

  const completedLessons = courses.reduce(
    (sum, item) => sum + item.completedLessons,
    0
  );

  const pendingLessons = courses.reduce(
    (sum, item) => sum + item.pendingLessons,
    0
  );

  const overallProgress =
    totalLessons > 0
      ? Math.round((completedLessons / totalLessons) * 100)
      : 0;

  return (
    <div className="min-h-screen bg-[#080E1B] text-slate-100">
      <div className="flex min-h-screen">
        <DashboardSidebar
          portalLabel="Student"
          navigation={navigation}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
          onLogout={handleLogout}
        />

        <main className="min-w-0 flex-1 lg:ml-64">
          <DashboardHeader
            portalLabel="Student"
            pageTitle="My Courses"
            userName={user?.fullName ?? "Student"}
            roleLabel="Student"
            onMenuClick={() => setMobileOpen(true)}
          />

          <div className="mx-auto max-w-[1600px] space-y-8 p-5 sm:p-8">

            {/* PAGE INTRO */}
            <section>
              <p className="mb-2 text-sm text-cyan-300">
                Learning Dashboard
              </p>

              <h1 className="text-2xl font-bold sm:text-3xl">
                My Courses
              </h1>

              <p className="mt-2 text-sm text-slate-400">
                Track your learning progress and continue your enrolled courses.
              </p>
            </section>

            {/* SUMMARY */}
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                {
                  label: "Enrolled Courses",
                  value: courses.length,
                  icon: BookOpen,
                  color: "cyan",
                },
                {
                  label: "Completed Courses",
                  value: completedCourses,
                  icon: CheckCircle2,
                  color: "emerald",
                },
                {
                  label: "Completed Lessons",
                  value: completedLessons,
                  icon: BookMarked,
                  color: "violet",
                },
                {
                  label: "Pending Lessons",
                  value: pendingLessons,
                  icon: Clock3,
                  color: "amber",
                },
              ].map((item) => {
                const Icon = item.icon;

                const styles: Record<string, string> = {
                  cyan: "bg-cyan-400/10 text-cyan-300",
                  emerald: "bg-emerald-400/10 text-emerald-300",
                  violet: "bg-violet-400/10 text-violet-300",
                  amber: "bg-amber-400/10 text-amber-300",
                };

                return (
                  <div
                    key={item.label}
                    className="rounded-2xl border border-white/10 bg-[#101A2B] p-5"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-slate-400">
                          {item.label}
                        </p>
                        <p className="mt-3 text-2xl font-bold text-white">
                          {isLoading ? "..." : item.value}
                        </p>
                      </div>

                      <div className={`rounded-xl p-3 ${styles[item.color]}`}>
                        <Icon size={22} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </section>

            {/* OVERALL PROGRESS */}
            <section className="rounded-2xl border border-cyan-400/20 bg-gradient-to-r from-[#12263D] to-[#171A35] p-6">
              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm text-cyan-300">
                    Overall Learning Progress
                  </p>

                  <h2 className="mt-2 text-3xl font-bold text-white">
                    {isLoading ? "..." : `${overallProgress}%`}
                  </h2>

                  <p className="mt-2 text-sm text-slate-400">
                    {completedLessons} of {totalLessons} lessons completed
                  </p>
                </div>

                <div className="flex h-24 w-24 items-center justify-center rounded-full border-[8px] border-cyan-400/20">
                  <span className="text-xl font-bold text-cyan-300">
                    {isLoading ? "..." : `${overallProgress}%`}
                  </span>
                </div>
              </div>

              <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-cyan-400 transition-all"
                  style={{ width: `${overallProgress}%` }}
                />
              </div>
            </section>

            {/* COURSE FILTERS */}
            <section>
              <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-semibold text-white">
                    Your Learning Courses
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Continue learning where you left off
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {[
                    { label: "All Courses", value: "ALL" },
                    { label: "In Progress", value: "IN_PROGRESS" },
                    { label: "Completed", value: "COMPLETED" },
                  ].map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setFilter(item.value)}
                      className={`rounded-lg px-4 py-2 text-xs font-medium transition ${
                        filter === item.value
                          ? "border border-cyan-400/20 bg-cyan-400/10 text-cyan-300"
                          : "border border-white/10 bg-[#101A2B] text-slate-400 hover:text-white"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {isLoading ? (
                <div className="flex justify-center rounded-2xl border border-white/10 bg-[#101A2B] p-16">
                  <Loader2 className="animate-spin text-cyan-400" size={30} />
                </div>
              ) : isError ? (
                <div className="rounded-2xl border border-red-400/20 bg-red-400/5 p-10 text-center">
                  <p className="font-medium text-red-300">
                    Unable to load your courses
                  </p>
                  <p className="mt-2 text-sm text-slate-400">
                    Please try again later.
                  </p>
                </div>
              ) : filteredCourses.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-[#101A2B] p-12 text-center">
                  <BookOpen className="mx-auto text-slate-600" size={40} />

                  <h3 className="mt-4 font-semibold text-white">
                    No courses found
                  </h3>

                  <p className="mt-2 text-sm text-slate-500">
                    Browse available courses and enroll to start learning.
                  </p>

                  <button
                    type="button"
                    onClick={() => navigate("/student/courses")}
                    className="mt-5 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-semibold text-[#081321] hover:bg-cyan-400"
                  >
                    Explore Courses
                  </button>
                </div>
              ) : (
                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                  {filteredCourses.map((item) => {
                    const course = item.course;
                    const progress = item.progressPercentage ?? 0;

                    return (
                      <article
                        key={item.id}
                        className="overflow-hidden rounded-2xl border border-white/10 bg-[#101A2B] transition hover:border-cyan-400/30"
                      >
                        <div className="relative flex h-32 items-center justify-center bg-gradient-to-br from-[#142D48] to-[#242044]">
                          {course.thumbnail ? (
                            <img
                              src={course.thumbnail}
                              alt={course.title}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <GraduationCap
                              size={38}
                              className="text-cyan-300"
                            />
                          )}

                          <span
                            className={`absolute right-4 top-4 rounded-full border px-3 py-1 text-xs ${
                              item.status === "COMPLETED"
                                ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
                                : "border-cyan-400/20 bg-cyan-400/10 text-cyan-300"
                            }`}
                          >
                            {item.status === "COMPLETED"
                              ? "Completed"
                              : "In Progress"}
                          </span>
                        </div>

                        <div className="p-5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-xs text-cyan-300">
                              {course.courseCode}
                            </span>

                            <span className="text-xs text-slate-500">
                              {course.category}
                            </span>
                          </div>

                          <h3 className="mt-3 line-clamp-2 text-lg font-semibold text-white">
                            {course.title}
                          </h3>

                          <p className="mt-2 line-clamp-2 text-sm text-slate-400">
                            {course.description || "Start learning this course."}
                          </p>

                          <div className="mt-5 flex items-center justify-between text-xs text-slate-400">
                            <span className="flex items-center gap-2">
                              <CheckCircle2 size={15} className="text-emerald-400" />
                              {item.completedLessons}/{item.totalLessons} Lessons
                            </span>

                            <span className="font-semibold text-cyan-300">
                              {progress}%
                            </span>
                          </div>

                          <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
                            <div
                              className="h-full rounded-full bg-cyan-400 transition-all"
                              style={{ width: `${progress}%` }}
                            />
                          </div>

                          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/10 pt-4 text-xs">
                            <div>
                              <p className="text-slate-500">Completed</p>
                              <p className="mt-1 font-semibold text-emerald-300">
                                {item.completedLessons}
                              </p>
                            </div>

                            <div>
                              <p className="text-slate-500">Pending</p>
                              <p className="mt-1 font-semibold text-amber-300">
                                {item.pendingLessons}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                           onClick={() =>
  navigate(`/student/courses/${item.courseId}/learn`)
}
                            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 py-3 text-sm font-semibold text-[#081321] transition hover:bg-cyan-400"
                          >
                            <CirclePlay size={18} />
                            {item.status === "COMPLETED"
                              ? "Review Course"
                              : "Continue Learning"}
                            <ArrowUpRight size={16} />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {/* EXPLORE MORE */}
            <section className="flex flex-col justify-between gap-4 rounded-2xl border border-violet-400/15 bg-violet-400/[0.04] p-6 sm:flex-row sm:items-center">
              <div className="flex items-start gap-4">
                <div className="rounded-xl bg-violet-400/10 p-3 text-violet-300">
                  <GraduationCap size={23} />
                </div>

                <div>
                  <h3 className="font-semibold text-white">
                    Want to learn something new?
                  </h3>
                  <p className="mt-2 text-sm text-slate-400">
                    Explore more published courses available for enrollment.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate("/student/courses")}
                className="flex shrink-0 items-center justify-center gap-2 rounded-xl border border-violet-400/20 bg-violet-400/10 px-5 py-3 text-sm font-medium text-violet-300 transition hover:bg-violet-400/20"
              >
                Browse Courses
                <ArrowUpRight size={17} />
              </button>
            </section>

            <footer className="border-t border-slate-800 pt-5 text-xs text-slate-600">
              College ERP · Student Portal
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}
