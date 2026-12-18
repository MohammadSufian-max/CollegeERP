
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AxiosError } from "axios";

import DashboardSidebar from "@/components/layouts/DashboardSidebar";
import DashboardHeader from "@/components/layouts/DashboardHeader";
import type { DashboardNavItem } from "@/components/layouts/DashboardSidebar";

import api from "@/api/axios";
import { useAuthStore } from "@/stores/authStore";

import {
  LayoutDashboard,
  
  CalendarDays,
  BookOpen,
  ClipboardCheck,
  FileText,
  
  GraduationCap,
  BookMarked,
  Layers3,
  Search,
  RefreshCw,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Clock3,
  Users,
  Filter,
  Hash,
} from "lucide-react";

interface Course {
  id: number;
  title: string;
  courseCode: string;
  description: string;
  thumbnail: string | null;
  category: string;
  level: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
  facultyId: number;
  faculty: {
    id: number;
    fullName: string;
    email: string;
  };
  duration: number;
  status: "DRAFT" | "PUBLISHED";
  createdAt: string;
  updatedAt: string;
}

interface CoursesResponse {
  success: boolean;
  count: number;
  data: Course[];
}

const navigation: DashboardNavItem[] = [
  { label: "Overview", path: "/faculty", icon: LayoutDashboard },
  { label: "My Profile", path: "/faculty/profile", icon: Users },
  { label: "My Timetable", path: "/faculty/timetable", icon: CalendarDays },
  { label: "My Subjects", path: "/faculty/subjects", icon: BookOpen },
  { label: "Student Attendance", path: "/faculty/attendance", icon: ClipboardCheck },
  { label: "Marks Management", path: "/faculty/marks", icon: FileText },
  { label: "My Courses", path: "/faculty/courses", icon: GraduationCap },
];

const formatDate = (date: string) => {
  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "N/A";

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const FacultyCourses = () => {
  const navigate = useNavigate();

  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("ALL");

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery<CoursesResponse, AxiosError>({
    queryKey: ["faculty", "courses"],
    queryFn: async () => {
      const response = await api.get<CoursesResponse>("/courses");
      return response.data;
    },
  });

  const courses = data?.data ?? [];

  const filteredCourses = useMemo(() => {
    const search = searchTerm.toLowerCase().trim();

    return courses.filter((course) => {
      const matchesSearch =
        course.title.toLowerCase().includes(search) ||
        course.courseCode.toLowerCase().includes(search) ||
        course.category.toLowerCase().includes(search);

      const matchesStatus =
        selectedStatus === "ALL" ||
        course.status === selectedStatus;

      return matchesSearch && matchesStatus;
    });
  }, [courses, searchTerm, selectedStatus]);

  const publishedCount = courses.filter(
    (course) => course.status === "PUBLISHED"
  ).length;

  const draftCount = courses.filter(
    (course) => course.status === "DRAFT"
  ).length;

  const totalDuration = courses.reduce(
    (total, course) => total + Number(course.duration || 0),
    0
  );

  return (
    <div className="min-h-screen bg-[#080E1B] text-slate-100">
      <div className="flex min-h-screen">
        <DashboardSidebar
          portalLabel="Faculty"
          navigation={navigation}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
          onLogout={() => {
            logout();
            navigate("/login");
          }}
        />

        <main className="min-w-0 flex-1 lg:ml-64">
          <DashboardHeader
            portalLabel="Faculty"
            pageTitle="Course Management"
            userName={user?.fullName ?? "Faculty"}
            roleLabel="Faculty"
            onMenuClick={() => setMobileOpen(true)}
          />

          <div className="mx-auto max-w-[1600px] space-y-7 p-5 sm:p-8">

            {/* Page Heading */}
            <section className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <button
                  type="button"
                  onClick={() => navigate("/faculty")}
                  className="mb-3 flex items-center gap-2 text-xs text-slate-500 transition hover:text-cyan-300"
                >
                  <ArrowLeft size={14} />
                  Back to Dashboard
                </button>

                <h1 className="text-2xl font-bold text-white">
                  Course Management
                </h1>

                <p className="mt-1 text-sm text-slate-500">
                  Manage your courses, organize modules and create quizzes.
                </p>
              </div>

              <button
                type="button"
                onClick={() => refetch()}
                disabled={isFetching}
                className="flex items-center gap-2 rounded-xl border border-slate-700 bg-[#101A2B] px-4 py-2.5 text-sm text-slate-300 transition hover:border-cyan-500/40 hover:text-cyan-300 disabled:opacity-50"
              >
                <RefreshCw
                  size={16}
                  className={isFetching ? "animate-spin" : ""}
                />
                Refresh
              </button>
            </section>

            {/* Loading */}
            {isLoading && (
              <div className="flex min-h-64 flex-col items-center justify-center gap-4 rounded-2xl border border-slate-800 bg-[#101A2B]">
                <RefreshCw size={30} className="animate-spin text-cyan-400" />
                <p className="text-sm text-slate-400">
                  Loading your courses...
                </p>
              </div>
            )}

            {/* Error */}
            {isError && !isLoading && (
              <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-rose-500/20 bg-[#101A2B] p-6 text-center">
                <div className="rounded-xl bg-rose-500/10 p-3 text-rose-400">
                  <AlertCircle size={26} />
                </div>

                <h3 className="mt-4 font-semibold text-white">
                  Unable to load courses
                </h3>

                <p className="mt-2 max-w-md text-sm text-slate-500">
                  {error.message || "Something went wrong. Please try again."}
                </p>

                <button
                  type="button"
                  onClick={() => refetch()}
                  className="mt-5 rounded-xl bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-[#07111F] hover:bg-cyan-400"
                >
                  Try Again
                </button>
              </div>
            )}

            {/* Loaded Content */}
            {!isLoading && !isError && (
              <>
                {/* Statistics */}
                <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <StatCard
                    icon={GraduationCap}
                    label="Total Courses"
                    value={String(courses.length)}
                    description="Courses assigned to you"
                  />

                  <StatCard
                    icon={BookMarked}
                    label="Published Courses"
                    value={String(publishedCount)}
                    description="Available to students"
                  />

                  <StatCard
                    icon={Layers3}
                    label="Draft Courses"
                    value={String(draftCount)}
                    description="Not yet published"
                  />

                  <StatCard
                    icon={Clock3}
                    label="Total Duration"
                    value={`${totalDuration} hrs`}
                    description="Combined course duration"
                  />
                </section>

                {/* Search and Filters */}
                <section className="rounded-2xl border border-[#26364B] bg-[#101A2B] p-5">
                  <div className="flex flex-col gap-4 md:flex-row md:items-center">
                    <div className="relative flex-1">
                      <Search
                        size={18}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                      />

                      <input
                        type="text"
                        value={searchTerm}
                        onChange={(event) => setSearchTerm(event.target.value)}
                        placeholder="Search course, code or category..."
                        className="w-full rounded-xl border border-slate-700 bg-[#0D1626] py-3 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-500/50"
                      />
                    </div>

                    <div className="flex items-center gap-3">
                      <Filter size={17} className="text-slate-500" />

                      <select
                        value={selectedStatus}
                        onChange={(event) => setSelectedStatus(event.target.value)}
                        className="min-w-[155px] rounded-xl border border-slate-700 bg-[#0D1626] px-4 py-3 text-sm text-slate-300 outline-none focus:border-cyan-500/50"
                      >
                        <option value="ALL">All Status</option>
                        <option value="PUBLISHED">Published</option>
                        <option value="DRAFT">Draft</option>
                      </select>
                    </div>
                  </div>
                </section>

                {/* Course Listing */}
                <section>
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-semibold text-white">
                        My Courses
                      </h2>

                      <p className="mt-1 text-xs text-slate-500">
                        {filteredCourses.length} course(s) found
                      </p>
                    </div>
                  </div>

                  {filteredCourses.length > 0 ? (
                    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                      {filteredCourses.map((course) => (
                        <article
                          key={course.id}
                          className="group overflow-hidden rounded-2xl border border-[#26364B] bg-[#101A2B] transition duration-200 hover:-translate-y-1 hover:border-cyan-500/40"
                        >
                          {/* Course Thumbnail */}
                          <div className="relative flex h-36 items-center justify-center overflow-hidden border-b border-slate-800 bg-gradient-to-br from-[#12263A] via-[#14243B] to-[#211D40]">
                            {course.thumbnail ? (
                              <img
                                src={course.thumbnail}
                                alt={course.title}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <GraduationCap
                                size={65}
                                className="text-cyan-400/30 transition group-hover:scale-110"
                              />
                            )}

                            <span
                              className={`absolute right-4 top-4 rounded-full border px-3 py-1.5 text-xs font-medium ${
                                course.status === "PUBLISHED"
                                  ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
                                  : "border-amber-500/20 bg-amber-500/10 text-amber-300"
                              }`}
                            >
                              {course.status}
                            </span>
                          </div>

                          {/* Course Details */}
                          <div className="space-y-4 p-5">
                            <div>
                              <div className="mb-3 flex flex-wrap gap-2">
                                <span className="rounded-lg bg-cyan-500/10 px-2.5 py-1 text-xs font-medium text-cyan-300">
                                  {course.category}
                                </span>

                                <span className="rounded-lg bg-violet-500/10 px-2.5 py-1 text-xs font-medium text-violet-300">
                                  {course.level}
                                </span>
                              </div>

                              <h3 className="min-h-12 text-base font-semibold leading-6 text-white">
                                {course.title}
                              </h3>

                              <p className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                                <Hash size={14} />
                                {course.courseCode}
                              </p>
                            </div>

                            <p className="min-h-10 line-clamp-2 text-sm leading-5 text-slate-400">
                              {course.description || "No description available."}
                            </p>

                            <div className="flex items-center justify-between border-t border-slate-800 pt-4">
                              <div className="flex items-center gap-2 text-xs text-slate-400">
                                <Clock3 size={15} className="text-cyan-400" />
                                {course.duration} hours
                              </div>

                              <span className="text-xs text-slate-500">
                                Created {formatDate(course.createdAt)}
                              </span>
                            </div>

                            {/* Actions */}
                            <button
                              type="button"
                              onClick={() =>
                                navigate(`/faculty/courses/${course.id}/modules`)
                              }
                              className="flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-3 text-sm font-semibold text-cyan-300 transition hover:border-cyan-400/50 hover:bg-cyan-500/20"
                            >
                              <Layers3 size={17} />
                              Manage Modules
                              <ArrowRight size={16} />
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-slate-800 bg-[#101A2B] p-6 text-center">
                      <div className="rounded-2xl bg-slate-800/70 p-4 text-slate-500">
                        <BookOpen size={30} />
                      </div>

                      <h3 className="mt-4 font-semibold text-white">
                        {courses.length === 0
                          ? "No courses available"
                          : "No matching courses"}
                      </h3>

                      <p className="mt-2 max-w-md text-sm text-slate-500">
                        {courses.length === 0
                          ? "No courses are currently assigned to your account."
                          : "Try changing your search term or status filter."}
                      </p>

                      {(searchTerm || selectedStatus !== "ALL") && (
                        <button
                          type="button"
                          onClick={() => {
                            setSearchTerm("");
                            setSelectedStatus("ALL");
                          }}
                          className="mt-4 text-sm font-medium text-cyan-400 hover:text-cyan-300"
                        >
                          Clear Filters
                        </button>
                      )}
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
};

const StatCard = ({
  icon: Icon,
  label,
  value,
  description,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  description: string;
}) => (
  <div className="rounded-2xl border border-[#26364B] bg-[#101A2B] p-5 transition hover:border-cyan-500/30">
    <div className="flex items-start justify-between">
      <div className="rounded-xl bg-cyan-500/10 p-3 text-cyan-400">
        <Icon size={20} />
      </div>
    </div>

    <p className="mt-5 text-sm text-slate-400">{label}</p>
    <p className="mt-1 text-2xl font-bold text-white">{value}</p>
    <p className="mt-2 text-xs text-slate-500">{description}</p>
  </div>
);

export default FacultyCourses;
