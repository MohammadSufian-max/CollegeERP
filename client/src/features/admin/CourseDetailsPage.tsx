
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  BookOpen,
  Users,
  GraduationCap,
  Layers,
  Loader2,
  AlertCircle,
  ChevronRight,
  RefreshCw,
  UsersRound,
  Search,
  LayoutDashboard,
  Building2,
  CalendarDays,
  ClipboardCheck,
  FileText,
  ShieldCheck,
} from "lucide-react";

import DashboardSidebar from "@/components/layouts/DashboardSidebar";
import DashboardHeader from "@/components/layouts/DashboardHeader";
import type { DashboardNavItem } from "@/components/layouts/DashboardSidebar";
import { useAuthStore } from "@/stores/authStore";
import api from "@/api/axios";
import { getCourseById } from "./courseApi";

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

interface CourseStudent {
  id: number;
  fullName: string;
  email: string;
  departmentName?: string | null;
  semester?: number | null;
  progressPercentage: number;
  completedLessons: number;
  pendingLessons: number;
  totalLessons: number;
}

export default function CourseDetailsPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();

  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState("");

  const id = Number(courseId);
  const validId = Number.isSafeInteger(id) && id > 0;

  const {
    data: course,
    isLoading: courseLoading,
    isError: courseError,
    refetch: refetchCourse,
  } = useQuery({
    queryKey: ["admin-course-details", id],
    queryFn: () => getCourseById(id),
    enabled: validId,
  });

  const {
    data: students = [],
    isLoading: studentsLoading,
    isError: studentsError,
    refetch: refetchStudents,
  } = useQuery({
    queryKey: ["admin-course-students", id],
    queryFn: async () => {
      const response = await api.get(
        `/admin/users?role=STUDENT&courseId=${id}`
      );

      return (
        response.data?.users ??
        response.data?.data?.users ??
        []
      ) as CourseStudent[];
    },
    enabled: validId,
  });

  const filteredStudents = students.filter((student) =>
    `${student.fullName} ${student.email}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const totalLessons =
    course?.modules?.reduce(
      (total: number, module: any) =>
        total + (module.lessons?.length ?? 0),
      0
    ) ?? 0;

  const averageProgress =
    students.length > 0
      ? Math.round(
          students.reduce(
            (total, student) =>
              total + (student.progressPercentage ?? 0),
            0
          ) / students.length
        )
      : 0;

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
            pageTitle="Course Details"
            userName={user?.fullName ?? "Administrator"}
            roleLabel="Administrator"
            onMenuClick={() => setMobileOpen(true)}
          />

          <div className="mx-auto max-w-[1600px] space-y-6 p-5 sm:p-8">
            <button
              onClick={() => navigate("/admin/courses")}
              className="flex items-center gap-2 text-sm text-slate-400 hover:text-cyan-300"
            >
              <ArrowLeft size={17} />
              Back to Courses
            </button>

            {courseLoading && (
              <div className="flex min-h-[350px] items-center justify-center gap-3 text-slate-400">
                <Loader2 className="animate-spin text-cyan-400" />
                Loading course details...
              </div>
            )}

            {(!validId || courseError) && (
              <div className="rounded-2xl border border-rose-500/20 bg-rose-500/10 p-6">
                <div className="flex items-center gap-2 text-rose-300">
                  <AlertCircle size={20} />
                  {!validId
                    ? "Invalid course ID."
                    : "Unable to load course details."}
                </div>
                {validId && (
                  <button
                    onClick={() => refetchCourse()}
                    className="mt-4 flex items-center gap-2 text-sm text-cyan-300"
                  >
                    <RefreshCw size={15} /> Retry
                  </button>
                )}
              </div>
            )}

            {!courseLoading && !courseError && course && (
              <>
                {/* Course Banner */}
                <section className="relative overflow-hidden rounded-2xl border border-slate-700 bg-gradient-to-br from-[#10253A] via-[#101A2B] to-[#171B3B] p-6 sm:p-8">
                  <div className="pointer-events-none absolute -right-10 -top-20 h-64 w-64 rounded-full bg-cyan-500/10 blur-3xl" />

                  <div className="relative flex flex-col justify-between gap-5 md:flex-row md:items-center">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <span>Courses</span>
                        <ChevronRight size={13} />
                        <span className="text-cyan-300">Course Details</span>
                      </div>

                      <h1 className="mt-3 text-2xl font-bold text-white sm:text-3xl">
                        {course.title}
                      </h1>

                      <p className="mt-2 text-sm text-slate-400">
                        {course.courseCode} · {course.category || "General"}
                      </p>

                      <div className="mt-4 flex flex-wrap gap-2">
                        <span className="rounded-full bg-cyan-400/10 px-3 py-1 text-xs text-cyan-300">
                          {course.level}
                        </span>
                        <span className="rounded-full bg-emerald-400/10 px-3 py-1 text-xs text-emerald-300">
                          {course.status}
                        </span>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/10 p-5">
                      <BookOpen size={28} className="text-cyan-300" />
                      <p className="mt-3 text-xs text-slate-400">
                        Course Duration
                      </p>
                      <p className="mt-1 text-2xl font-bold text-white">
                        {course.duration ?? 0} Hours
                      </p>
                    </div>
                  </div>
                </section>

                {/* Statistics */}
                <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <StatCard
                    label="Enrolled Students"
                    value={students.length}
                    icon={Users}
                    color="text-cyan-300"
                  />
                  <StatCard
                    label="Total Modules"
                    value={course.modules?.length ?? 0}
                    icon={Layers}
                    color="text-violet-300"
                  />
                  <StatCard
                    label="Total Lessons"
                    value={totalLessons}
                    icon={BookOpen}
                    color="text-blue-300"
                  />
                  <StatCard
                    label="Average Progress"
                    value={`${averageProgress}%`}
                    icon={GraduationCap}
                    color="text-emerald-300"
                  />
                </section>

                {/* Course Information */}
                <section className="rounded-2xl border border-slate-800 bg-[#0E1728] p-5 sm:p-6">
                  <h2 className="mb-4 font-semibold text-white">
                    Course Information
                  </h2>

                  <p className="text-sm leading-6 text-slate-400">
                    {course.description || "No course description available."}
                  </p>

                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <Info label="Faculty" value={course.faculty?.fullName} />
                    <Info label="Course Code" value={course.courseCode} />
                    <Info label="Category" value={course.category} />
                    <Info label="Level" value={course.level} />
                  </div>
                </section>

                {/* Modules */}
                <section className="rounded-2xl border border-slate-800 bg-[#0E1728] p-5 sm:p-6">
                  <h2 className="mb-5 font-semibold text-white">
                    Course Modules
                  </h2>

                  {(course.modules ?? []).length === 0 ? (
                    <p className="text-sm text-slate-500">
                      No modules added to this course yet.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {(course.modules ?? []).map((module: any) => (
                        <div
                          key={module.id}
                          className="rounded-xl border border-slate-800 bg-[#080E1B] p-4"
                        >
                          <div className="flex items-center gap-3">
                            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-400/10 text-sm font-semibold text-cyan-300">
                              {module.sequenceNumber}
                            </span>
                            <div>
                              <p className="font-medium text-slate-200">
                                {module.title}
                              </p>
                              <p className="mt-1 text-xs text-slate-500">
                                {module.lessons?.length ?? 0} lessons
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Enrolled Students */}
                <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0E1728]">
                  <div className="flex flex-col justify-between gap-4 border-b border-slate-800 p-5 sm:flex-row sm:items-center">
                    <div>
                      <h2 className="font-semibold text-white">
                        Enrolled Students
                      </h2>
                      <p className="mt-1 text-xs text-slate-500">
                        Students enrolled in this course and their learning progress.
                      </p>
                    </div>

                    <div className="relative">
                      <Search
                        size={16}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                      />
                      <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search students..."
                        className="h-10 w-full rounded-xl border border-slate-700 bg-[#080E1B] pl-9 pr-3 text-sm outline-none focus:border-cyan-400 sm:w-64"
                      />
                    </div>
                  </div>

                  {studentsLoading ? (
                    <div className="flex justify-center gap-2 py-12 text-sm text-slate-400">
                      <Loader2 size={18} className="animate-spin" />
                      Loading students...
                    </div>
                  ) : studentsError ? (
                    <div className="p-6 text-sm text-rose-300">
                      Unable to load enrolled students.
                      <button
                        onClick={() => refetchStudents()}
                        className="ml-2 text-cyan-300"
                      >
                        Retry
                      </button>
                    </div>
                  ) : filteredStudents.length === 0 ? (
                    <div className="py-12 text-center text-sm text-slate-500">
                      No enrolled students found.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[750px] text-left">
                        <thead className="bg-[#0A1322] text-xs uppercase text-slate-500">
                          <tr>
                            <th className="px-5 py-4">Student</th>
                            <th className="px-5 py-4">Department</th>
                            <th className="px-5 py-4">Completed</th>
                            <th className="px-5 py-4">Pending</th>
                            <th className="px-5 py-4">Progress</th>
                            <th className="px-5 py-4 text-right">Details</th>
                          </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-800">
                          {filteredStudents.map((student) => (
                            <tr
                              key={student.id}
                              onClick={() =>
                                navigate(
                                  `/admin/courses/${id}/students/${student.id}`
                                )
                              }
                              className="cursor-pointer transition hover:bg-cyan-400/5"
                            >
                              <td className="px-5 py-4">
                                <p className="text-sm font-medium text-white">
                                  {student.fullName}
                                </p>
                                <p className="mt-1 text-xs text-slate-500">
                                  {student.email}
                                </p>
                              </td>
                              <td className="px-5 py-4 text-sm text-slate-400">
                                {student.departmentName ?? "—"}
                              </td>
                              <td className="px-5 py-4 text-sm text-emerald-300">
                                {student.completedLessons ?? 0}
                              </td>
                              <td className="px-5 py-4 text-sm text-amber-300">
                                {student.pendingLessons ?? 0}
                              </td>
                              <td className="px-5 py-4">
                                <div className="flex items-center gap-3">
                                  <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-700">
                                    <div
                                      className="h-full rounded-full bg-cyan-400"
                                      style={{
                                        width: `${Math.min(100, Math.max(0, student.progressPercentage ?? 0))}%`,
                                      }}
                                    />
                                  </div>
                                  <span className="text-xs text-slate-300">
                                    {student.progressPercentage ?? 0}%
                                  </span>
                                </div>
                              </td>
                              <td className="px-5 py-4 text-right">
                                <ChevronRight
                                  size={18}
                                  className="ml-auto text-cyan-300"
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  color,
}: {
  label: string;
  value: string | number;
  icon: React.ElementType;
  color: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-[#0E1728] p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">{label}</p>
        <Icon size={20} className={color} />
      </div>
      <p className="mt-4 text-2xl font-bold text-white">{value}</p>
    </div>
  );
}

function Info({
  label,
  value,
}: {
  label: string;
  value?: string | null;
}) {
  return (
    <div>
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-sm font-medium text-slate-200">
        {value || "Not available"}
      </p>
    </div>
  );
}
