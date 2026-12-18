
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import {
  LayoutDashboard,
  Users,
  UserRound,
  ShieldCheck,
  Building2,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  FileText,
  GraduationCap,
  Search,
  RefreshCw,
  Loader2,
  BookOpenCheck,
  CheckCircle2,
  Clock3,
  ArrowRight,
  UsersRound,
} from "lucide-react";

import DashboardSidebar from "@/components/layouts/DashboardSidebar";
import DashboardHeader from "@/components/layouts/DashboardHeader";
import type { DashboardNavItem } from "@/components/layouts/DashboardSidebar";

import { useAuthStore } from "@/stores/authStore";
import {
  getCourses,
  getCourseStudents,
  type Course,
} from "./courseApi";

interface CourseStudent {
  id: number;
  fullName: string;
  email: string;
  departmentName?: string | null;
  semester?: number | null;
  progressPercentage?: number;
  completedLessons?: number;
  pendingLessons?: number;
  totalLessons?: number;
}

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

function getErrorMessage(error: unknown) {
  const err = error as {
    response?: { data?: { message?: string } };
    message?: string;
  };

  return (
    err?.response?.data?.message ||
    err?.message ||
    "Something went wrong."
  );
}

export default function CourseEnrolledStudentsPage() {
  const navigate = useNavigate();

  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [search, setSearch] = useState("");

  const {
    data: courses = [],
    isLoading: coursesLoading,
    isError: coursesError,
    refetch: refetchCourses,
  } = useQuery<Course[]>({
    queryKey: ["admin-courses"],
    queryFn: getCourses,
  });

  useEffect(() => {
    if (!selectedCourseId && courses.length > 0) {
      setSelectedCourseId(String(courses[0].id));
    }
  }, [courses, selectedCourseId]);

  const selectedCourse = courses.find(
    (course) => String(course.id) === selectedCourseId
  );

  const {
    data: students = [],
    isLoading: studentsLoading,
    isError: studentsError,
    error: studentsErrorObject,
    refetch: refetchStudents,
    isFetching,
  } = useQuery<CourseStudent[]>({
    queryKey: ["admin-course-students", selectedCourseId],
    queryFn: () => getCourseStudents(Number(selectedCourseId)),
    enabled: !!selectedCourseId,
  });

  const filteredStudents = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return students;

    return students.filter(
      (student) =>
        student.fullName?.toLowerCase().includes(term) ||
        student.email?.toLowerCase().includes(term)
    );
  }, [students, search]);

  const totalCompleted = students.reduce(
    (total, student) => total + (student.completedLessons ?? 0),
    0
  );

  const totalPending = students.reduce(
    (total, student) => total + (student.pendingLessons ?? 0),
    0
  );

  const handleStudentClick = (studentId: number) => {
    navigate(
      `/admin/courses/${selectedCourseId}/students/${studentId}`
    );
  };

  return (
    <div className="min-h-screen bg-[#080E1B] text-slate-100">
      <div className="flex min-h-screen">
        <DashboardSidebar
          portalLabel="Administration"
          navigation={navigation}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
          onLogout={logout}
        />

        <main className="min-w-0 flex-1 lg:ml-64">
          <DashboardHeader
            portalLabel="Administration"
            pageTitle="Enrolled Students"
            userName={user?.fullName ?? "Administrator"}
            roleLabel="Administrator"
            onMenuClick={() => setMobileOpen(true)}
          />

          <div className="mx-auto max-w-[1600px] space-y-7 p-5 sm:p-8">
            {/* PAGE HEADING */}
            <section>
              <div className="mb-2 flex items-center gap-2 text-xs text-slate-500">
                <span>Administration</span>
                <span>/</span>
                <span className="text-cyan-300">Enrolled Students</span>
              </div>

              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Enrolled Students
              </h1>

              <p className="mt-2 text-sm text-slate-400">
                Monitor student enrollment and learning progress across courses.
              </p>
            </section>

            {/* COURSE SELECTOR */}
            <section className="rounded-2xl border border-slate-800 bg-[#0E1728] p-5">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div className="flex-1">
                  <label className="mb-2 block text-sm font-medium text-slate-300">
                    Select Course
                  </label>

                  <select
                    value={selectedCourseId}
                    onChange={(event) => {
                      setSelectedCourseId(event.target.value);
                      setSearch("");
                    }}
                    disabled={coursesLoading || courses.length === 0}
                    className="h-12 w-full rounded-xl border border-slate-700 bg-[#080E1B] px-4 text-sm text-white outline-none focus:border-cyan-400"
                  >
                    <option value="">
                      {coursesLoading
                        ? "Loading courses..."
                        : "Select a course"}
                    </option>

                    {courses.map((course) => (
                      <option key={course.id} value={course.id}>
                        {course.title} ({course.courseCode})
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    refetchCourses();
                    if (selectedCourseId) refetchStudents();
                  }}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-700 px-5 text-sm font-medium text-slate-300 transition hover:border-cyan-400/40 hover:text-cyan-300"
                >
                  <RefreshCw
                    size={16}
                    className={isFetching ? "animate-spin" : ""}
                  />
                  Refresh
                </button>
              </div>

              {selectedCourse && (
                <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-800 pt-5">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300">
                    <GraduationCap size={22} />
                  </div>

                  <div>
                    <h3 className="font-semibold text-white">
                      {selectedCourse.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      {selectedCourse.courseCode} · {selectedCourse.level}
                    </p>
                  </div>

                  <span
                    className={`ml-auto rounded-full px-3 py-1 text-xs ${
                      selectedCourse.status === "PUBLISHED"
                        ? "bg-emerald-400/10 text-emerald-300"
                        : "bg-amber-400/10 text-amber-300"
                    }`}
                  >
                    {selectedCourse.status}
                  </span>
                </div>
              )}
            </section>

            {/* SUMMARY CARDS */}
            <section className="grid gap-4 sm:grid-cols-3">
              <StatCard
                title="Enrolled Students"
                value={students.length}
                icon={Users}
                color="text-cyan-300"
              />

              <StatCard
                title="Lessons Completed"
                value={totalCompleted}
                icon={CheckCircle2}
                color="text-emerald-300"
              />

              <StatCard
                title="Lessons Pending"
                value={totalPending}
                icon={Clock3}
                color="text-amber-300"
              />
            </section>

            {/* STUDENT LIST */}
            <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0E1728]">
              <div className="flex flex-col justify-between gap-4 border-b border-slate-800 p-5 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-semibold text-white">
                    Student Directory
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    {filteredStudents.length} student(s) found
                  </p>
                </div>

                <div className="relative w-full sm:max-w-sm">
                  <Search
                    size={17}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                  />

                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search student name or email..."
                    className="h-11 w-full rounded-xl border border-slate-700 bg-[#080E1B] pl-11 pr-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400"
                  />
                </div>
              </div>

              {coursesLoading ? (
                <LoadingState message="Loading courses..." />
              ) : coursesError ? (
                <ErrorState
                  message="Failed to load courses."
                  onRetry={() => refetchCourses()}
                />
              ) : courses.length === 0 ? (
                <EmptyState message="No courses are available." />
              ) : !selectedCourseId ? (
                <EmptyState message="Select a course to view enrolled students." />
              ) : studentsLoading ? (
                <LoadingState message="Loading enrolled students..." />
              ) : studentsError ? (
                <ErrorState
                  message={getErrorMessage(studentsErrorObject)}
                  onRetry={() => refetchStudents()}
                />
              ) : filteredStudents.length === 0 ? (
                <EmptyState
                  message={
                    students.length === 0
                      ? "No students enrolled in this course."
                      : "No students match your search."
                  }
                />
              ) : (
                <div className="divide-y divide-slate-800">
                  {filteredStudents.map((student) => {
                    const progress = Math.min(
                      100,
                      Math.max(0, student.progressPercentage ?? 0)
                    );

                    return (
                      <button
                        key={student.id}
                        type="button"
                        onClick={() => handleStudentClick(student.id)}
                        className="group flex w-full flex-col gap-4 p-5 text-left transition hover:bg-cyan-400/[0.04] sm:flex-row sm:items-center"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-cyan-400/10 bg-cyan-400/10 text-cyan-300">
                            <UserRound size={21} />
                          </div>

                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-white group-hover:text-cyan-300">
                              {student.fullName}
                            </p>

                            <p className="mt-1 truncate text-xs text-slate-500">
                              {student.email}
                            </p>

                            {(student.departmentName || student.semester) && (
                              <p className="mt-1 text-xs text-slate-500">
                                {student.departmentName ?? "Department not assigned"}
                                {student.semester
                                  ? ` · Semester ${student.semester}`
                                  : ""}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="w-full sm:max-w-xs">
                          <div className="mb-2 flex items-center justify-between">
                            <span className="text-xs text-slate-400">
                              Learning Progress
                            </span>
                            <span className="text-sm font-bold text-cyan-300">
                              {progress}%
                            </span>
                          </div>

                          <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-500 transition-all"
                              style={{ width: `${progress}%` }}
                            />
                          </div>

                          <div className="mt-2 flex justify-between text-xs text-slate-500">
                            <span>
                              {student.completedLessons ?? 0} completed
                            </span>
                            <span>
                              {student.pendingLessons ?? 0} pending
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center justify-end gap-2 text-sm font-medium text-cyan-300 sm:w-32">
                          View Progress
                          <ArrowRight
                            size={17}
                            className="transition group-hover:translate-x-1"
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}

function StatCard({
  title,
  value,
  icon: Icon,
  color,
}: {
  title: string;
  value: number;
  icon: React.ElementType;
  color: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-[#0E1728] p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">{title}</p>
        <Icon size={20} className={color} />
      </div>
      <p className="mt-3 text-3xl font-bold text-white">{value}</p>
    </div>
  );
}

function LoadingState({ message }: { message: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-sm text-slate-400">
      <Loader2 size={20} className="animate-spin text-cyan-300" />
      {message}
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="py-16 text-center">
      <BookOpenCheck size={34} className="mx-auto text-slate-600" />
      <p className="mt-3 text-sm text-slate-400">{message}</p>
    </div>
  );
}

function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="py-12 text-center">
      <p className="text-sm text-rose-300">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-3 inline-flex items-center gap-2 text-sm text-cyan-300 hover:text-cyan-200"
      >
        <RefreshCw size={14} />
        Try Again
      </button>
    </div>
  );
}
