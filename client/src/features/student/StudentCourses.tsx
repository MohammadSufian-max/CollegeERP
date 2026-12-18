import {
  BookOpen,
  Search,
  GraduationCap,
  Clock3,
  Layers3,
  ArrowUpRight,
  CheckCircle2,
  Loader2,
  BookMarked,
  ArrowLeft,
  Filter,
  X,
  UserRound,
  Target,
  ListChecks,
  User,
  BookOpenCheck,
  ClipboardCheck,
  FileText,
  LayoutDashboard,
  CalendarDays,
  ClipboardList,
} from "lucide-react";

import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import DashboardSidebar from "@/components/layouts/DashboardSidebar";
import DashboardHeader from "@/components/layouts/DashboardHeader";
import type { DashboardNavItem } from "@/components/layouts/DashboardSidebar";

import { useAuthStore } from "@/stores/authStore";
import api from "@/api/axios";

type ApiResponse<T> = {
  success: boolean;
  message?: string;
  data: T;
};

type Course = {
  id: number;
  title: string;
  courseCode: string;
  category: string;
  description?: string;
  duration: number;
  status: string;
  level?: "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | string;
  faculty?: {
    fullName?: string;
    email?: string;
  };
  modules?: {
    id: number;
    title: string;
    description?: string | null;
    sequenceNumber?: number;
    lessons?: {
      id: number;
      title: string;
      sequenceNumber?: number;
    }[];
  }[];
};

type Enrollment = {
  id: number;
  courseId: number;
  status: string;
};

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

export default function StudentCourses() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  // Available published courses
  const {
    data: coursesData,
    isLoading: coursesLoading,
    isError: coursesError,
  } = useQuery<ApiResponse<Course[]>>({
    queryKey: ["student", "available-courses"],
    queryFn: async () => {
      const response = await api.get("/student/learning/courses");
      return response.data;
    },
    staleTime: 0,
    refetchOnWindowFocus: true,
  });

  // Current student's enrollments
  const {
    data: enrollmentData,
    isLoading: enrollmentsLoading,
  } = useQuery<ApiResponse<Enrollment[]>>({
    queryKey: ["student", "my-enrollments"],
    queryFn: async () => {
      const response = await api.get("/student/learning/my-courses");
      return response.data;
    },
    staleTime: 0,
    refetchOnWindowFocus: true,
  });

  const courses = (coursesData?.data ?? []).filter(
    (course) => course.status === "PUBLISHED"
  );

  const enrollments = enrollmentData?.data ?? [];

  const enrolledCourseIds = useMemo(
    () => new Set(enrollments.map((item) => item.courseId)),
    [enrollments]
  );

  const categories = [
    "All",
    ...Array.from(
      new Set(courses.map((course) => course.category).filter(Boolean))
    ),
  ];

  const filteredCourses = courses.filter((course) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      course.title.toLowerCase().includes(searchText) ||
      course.courseCode.toLowerCase().includes(searchText) ||
      course.category.toLowerCase().includes(searchText);

    const matchesCategory =
      selectedCategory === "All" ||
      course.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  // Course enrollment
  const enrollmentMutation = useMutation({
    mutationFn: async (courseId: number) => {
      const response = await api.post(
        `/student/learning/courses/${courseId}/enroll`
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["student", "my-enrollments"],
      });

      queryClient.invalidateQueries({
        queryKey: ["student", "dashboard", "enrollments"],
      });

      setSelectedCourse(null);
    },
  });

  const isEnrolled = (courseId: number) =>
    enrolledCourseIds.has(courseId);

  return (
    <div className="min-h-screen bg-[#080E1B] text-slate-100">
      <div className="flex min-h-screen">

        {/* SIDEBAR */}
        <DashboardSidebar
          portalLabel="Student"
          navigation={navigation}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
          onLogout={handleLogout}
        />

        {/* MAIN CONTENT */}
        <main className="min-w-0 flex-1 lg:ml-64">

          {/* HEADER */}
          <DashboardHeader
            portalLabel="Student"
            pageTitle="My Courses"
            userName={user?.fullName ?? "Student"}
            roleLabel="Student"
            onMenuClick={() => setMobileOpen(true)}
          />

          <div className="mx-auto max-w-[1600px] space-y-7 p-5 sm:p-8">
            <button
              type="button"
              onClick={() => navigate("/student/my-courses")}
              className="mb-5 inline-flex items-center gap-2 rounded-lg border border-white/10 bg-[#101A2B] px-4 py-2 text-sm text-slate-300 transition hover:border-cyan-400/30 hover:text-cyan-300"
            >
              <ArrowLeft size={17} />
              Back to My Courses
            </button>

            {/* PAGE TITLE */}
            <section>
              <p className="mb-2 text-sm text-cyan-300">
                Learning & Development
              </p>

              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Explore Courses
              </h1>

              <p className="mt-2 text-sm text-slate-400">
                Discover courses, enroll and start your learning journey.
              </p>
            </section>

            {/* SUMMARY */}
            <section className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-cyan-400/15 bg-gradient-to-br from-[#12263D] to-[#101A2B] p-5">
                <div className="flex items-center gap-4">
                  <div className="rounded-xl bg-cyan-400/10 p-3 text-cyan-300">
                    <BookOpen size={24} />
                  </div>

                  <div>
                    <p className="text-sm text-slate-400">
                      Available Courses
                    </p>
                    <p className="mt-1 text-2xl font-bold text-white">
                      {coursesLoading ? "..." : courses.length}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-violet-400/15 bg-gradient-to-br from-[#171A35] to-[#101A2B] p-5">
                <div className="flex items-center gap-4">
                  <div className="rounded-xl bg-violet-400/10 p-3 text-violet-300">
                    <BookMarked size={24} />
                  </div>

                  <div>
                    <p className="text-sm text-slate-400">
                      My Enrollments
                    </p>
                    <p className="mt-1 text-2xl font-bold text-white">
                      {enrollmentsLoading ? "..." : enrollments.length}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* SEARCH AND FILTER */}
            <section className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative w-full lg:max-w-md">
                <Search
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                />

                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search courses by name or code..."
                  className="w-full rounded-xl border border-white/10 bg-[#101A2B] py-3 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400/40"
                />
              </div>

              <div className="flex items-center gap-3">
                <Filter size={18} className="text-slate-500" />

                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="min-w-40 rounded-xl border border-white/10 bg-[#101A2B] px-4 py-3 text-sm text-slate-300 outline-none focus:border-cyan-400/40"
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>
            </section>

            {/* COURSE LIST */}
            <section>
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h2 className="font-semibold text-white">
                    Available Courses
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Browse and select a course to enroll
                  </p>
                </div>

                <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-400">
                  {filteredCourses.length} Courses
                </span>
              </div>

              {coursesLoading ? (
                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                  {[1, 2, 3].map((item) => (
                    <div
                      key={item}
                      className="h-72 animate-pulse rounded-2xl border border-white/10 bg-[#101A2B]"
                    />
                  ))}
                </div>
              ) : coursesError ? (
                <div className="rounded-2xl border border-red-400/20 bg-red-400/5 p-8 text-center">
                  <p className="font-medium text-red-300">
                    Unable to load courses
                  </p>
                  <p className="mt-2 text-sm text-slate-400">
                    Please check your connection and try again.
                  </p>
                </div>
              ) : filteredCourses.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-[#101A2B] p-12 text-center">
                  <BookOpen
                    size={40}
                    className="mx-auto text-slate-600"
                  />
                  <h3 className="mt-4 font-semibold text-white">
                    No courses found
                  </h3>
                  <p className="mt-2 text-sm text-slate-500">
                    Try changing your search or category filter.
                  </p>
                </div>
              ) : (
                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                  {filteredCourses.map((course) => {
                    const enrolled = isEnrolled(course.id);

                    return (
                      <article
                        key={course.id}
                        className="group overflow-hidden rounded-2xl border border-white/10 bg-[#101A2B] transition duration-300 hover:-translate-y-1 hover:border-cyan-400/30 hover:shadow-xl hover:shadow-cyan-950/20"
                      >
                        {/* CARD BANNER */}
                        <div className="relative flex h-36 items-center justify-center overflow-hidden bg-gradient-to-br from-[#142D48] via-[#172442] to-[#242044]">
                          <div className="absolute -right-8 -top-10 h-36 w-36 rounded-full bg-cyan-400/10 blur-2xl" />

                          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-cyan-300">
                            <GraduationCap size={34} />
                          </div>

                          {enrolled && (
                            <span className="absolute right-4 top-4 flex items-center gap-1 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-300">
                              <CheckCircle2 size={13} />
                              Enrolled
                            </span>
                          )}
                        </div>

                        {/* CARD CONTENT */}
                        <div className="p-5">
                          <div className="mb-3 flex flex-wrap items-center gap-2">
                            <span className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-xs font-medium text-cyan-300">
                              {course.courseCode}
                            </span>

                            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-400">
                              {course.category}
                            </span>
                          </div>

                          <h3 className="line-clamp-2 text-lg font-semibold text-white transition group-hover:text-cyan-300">
                            {course.title}
                          </h3>

                          <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-slate-400">
                            {course.description ||
                              "Explore this course and start learning."}
                          </p>

                          {/* COURSE DETAILS */}
                          <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-white/10 pt-4 text-xs text-slate-400">
                            <div className="flex items-center gap-2">
                              <Layers3 size={15} className="text-violet-400" />
                              {course.modules?.length ?? 0} Modules
                            </div>

                            <div className="flex items-center gap-2">
                              <Clock3 size={15} className="text-cyan-400" />
                              {course.duration} Hours
                            </div>
                          </div>

                          {/* ACTIONS */}
                          <div className="mt-5 flex gap-3">
                            <button
                              type="button"
                              onClick={() => setSelectedCourse(course)}
                              className="flex-1 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-medium text-slate-300 transition hover:border-cyan-400/30 hover:text-white"
                            >
                              View Details
                            </button>

                            <button
                              type="button"
                              disabled={
                                enrolled ||
                                enrollmentMutation.isPending ||
                                enrollmentsLoading
                              }
                              onClick={() =>
                                enrollmentMutation.mutate(course.id)
                              }
                              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-cyan-500 px-4 py-3 text-sm font-semibold text-[#081321] transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {enrollmentMutation.isPending &&
                              enrollmentMutation.variables === course.id ? (
                                <Loader2 size={17} className="animate-spin" />
                              ) : enrolled ? (
                                <CheckCircle2 size={17} />
                              ) : (
                                <ArrowUpRight size={17} />
                              )}

                              {enrolled ? "Enrolled" : "Enroll Now"}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {/* ENROLLMENT ERROR */}
            {enrollmentMutation.isError && (
              <div className="rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300">
                {(
                  enrollmentMutation.error as {
                    response?: { data?: { message?: string } };
                  }
                )?.response?.data?.message ??
                  "Unable to enroll in this course. Please try again."}
              </div>
            )}

            {/* COURSE DETAILS MODAL */}
            {selectedCourse && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-md sm:p-6"
                onClick={() => setSelectedCourse(null)}
              >
                <div
                  className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-cyan-400/15 bg-[#0D1728] shadow-2xl shadow-black/50"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Modal header */}
                  <div className="relative overflow-hidden border-b border-white/10 bg-gradient-to-br from-[#142D48] via-[#172442] to-[#242044] p-6 sm:p-8">
                    <div className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full bg-cyan-400/10 blur-3xl" />
                    <div className="pointer-events-none absolute -bottom-20 left-1/3 h-40 w-40 rounded-full bg-violet-500/10 blur-3xl" />

                    <div className="relative flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="mb-4 flex flex-wrap items-center gap-2">
                          <span className="rounded-full border border-cyan-400/25 bg-cyan-400/10 px-3 py-1 text-xs font-semibold text-cyan-300">
                            {selectedCourse.courseCode}
                          </span>

                          {selectedCourse.category && (
                            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300">
                              {selectedCourse.category}
                            </span>
                          )}

                          {selectedCourse.level && (
                            <span className="rounded-full border border-violet-400/20 bg-violet-400/10 px-3 py-1 text-xs font-medium text-violet-300">
                              {selectedCourse.level.charAt(0) +
                                selectedCourse.level.slice(1).toLowerCase()}
                            </span>
                          )}
                        </div>

                        <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                          {selectedCourse.title}
                        </h2>

                        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
                          {selectedCourse.description ||
                            "Explore the course overview, curriculum and learning information below."}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedCourse(null)}
                        aria-label="Close course details"
                        className="shrink-0 rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 transition hover:border-cyan-400/30 hover:bg-white/10 hover:text-white"
                      >
                        <X size={20} />
                      </button>
                    </div>

                    {/* Course quick facts */}
                    <div className="relative mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
                      <div className="rounded-xl border border-white/10 bg-[#081321]/45 p-4">
                        <Layers3 size={19} className="text-violet-300" />
                        <p className="mt-3 text-xl font-bold text-white">
                          {selectedCourse.modules?.length ?? 0}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          Modules
                        </p>
                      </div>

                      <div className="rounded-xl border border-white/10 bg-[#081321]/45 p-4">
                        <Clock3 size={19} className="text-cyan-300" />
                        <p className="mt-3 text-xl font-bold text-white">
                          {selectedCourse.duration ?? 0}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          Learning hours
                        </p>
                      </div>

                      <div className="col-span-2 rounded-xl border border-white/10 bg-[#081321]/45 p-4 sm:col-span-1">
                        <BookOpenCheck size={19} className="text-emerald-300" />
                        <p className="mt-3 text-xl font-bold text-white">
                          {(selectedCourse.modules ?? []).reduce(
                            (total, module) =>
                              total + (module.lessons?.length ?? 0),
                            0
                          )}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          Lessons listed
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Scrollable modal body */}
                  <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-5 sm:p-7">

                    {/* Course overview */}
                    <section>
                      <div className="mb-3 flex items-center gap-2">
                        <div className="rounded-lg bg-cyan-400/10 p-2 text-cyan-300">
                          <BookOpen size={18} />
                        </div>
                        <h3 className="font-semibold text-white">
                          Course overview
                        </h3>
                      </div>

                      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                        <p className="text-sm leading-7 text-slate-300">
                          {selectedCourse.description ||
                            "The instructor has not added a detailed course description yet."}
                        </p>
                      </div>
                    </section>

                    {/* Instructor */}
                    <section>
                      <div className="mb-3 flex items-center gap-2">
                        <div className="rounded-lg bg-violet-400/10 p-2 text-violet-300">
                          <User size={18} />
                        </div>
                        <h3 className="font-semibold text-white">
                          Instructor
                        </h3>
                      </div>

                      <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4">
                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-violet-400/10 text-violet-300">
                          <GraduationCap size={22} />
                        </div>

                        <div>
                          <p className="text-sm font-semibold text-white">
                            {selectedCourse.faculty?.fullName ||
                              "Instructor not assigned"}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            Course instructor
                          </p>
                        </div>
                      </div>
                    </section>

                    {/* Curriculum */}
                    <section>
                      <div className="mb-3 flex items-center gap-2">
                        <div className="rounded-lg bg-violet-400/10 p-2 text-violet-300">
                          <ListChecks size={18} />
                        </div>

                        <div>
                          <h3 className="font-semibold text-white">
                            Course curriculum
                          </h3>
                          <p className="mt-1 text-xs text-slate-500">
                            Modules and lessons included in this course
                          </p>
                        </div>
                      </div>

                      {(selectedCourse.modules?.length ?? 0) > 0 ? (
                        <div className="space-y-3">
                          {[...(selectedCourse.modules ?? [])]
                            .sort(
                              (a, b) =>
                                (a.sequenceNumber ?? 0) -
                                (b.sequenceNumber ?? 0)
                            )
                            .map((module, index) => (
                              <div
                                key={module.id}
                                className="overflow-hidden rounded-xl border border-white/10 bg-white/[0.03]"
                              >
                                <div className="flex items-start gap-3 p-4">
                                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-400/10 text-xs font-bold text-violet-300">
                                    {index + 1}
                                  </span>

                                  <div className="min-w-0 flex-1">
                                    <p className="font-medium text-white">
                                      {module.title}
                                    </p>

                                    {module.description && (
                                      <p className="mt-1 text-xs leading-5 text-slate-400">
                                        {module.description}
                                      </p>
                                    )}

                                    <p className="mt-2 text-xs text-slate-500">
                                      {module.lessons?.length ?? 0} lessons
                                    </p>
                                  </div>
                                </div>

                                {(module.lessons?.length ?? 0) > 0 && (
                                  <div className="border-t border-white/10 bg-black/10 px-4 py-3">
                                    <div className="space-y-2 pl-11">
                                      {[...(module.lessons ?? [])]
                                        .sort(
                                          (a, b) =>
                                            (a.sequenceNumber ?? 0) -
                                            (b.sequenceNumber ?? 0)
                                        )
                                        .map((lesson, lessonIndex) => (
                                          <div
                                            key={lesson.id}
                                            className="flex items-center gap-2 text-sm text-slate-400"
                                          >
                                            <span className="text-cyan-400">
                                              {lessonIndex + 1}.
                                            </span>
                                            <span>{lesson.title}</span>
                                          </div>
                                        ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            ))}
                        </div>
                      ) : (
                        <div className="rounded-xl border border-dashed border-white/10 bg-white/[0.02] p-5 text-center">
                          <Layers3
                            size={25}
                            className="mx-auto text-slate-500"
                          />
                          <p className="mt-3 text-sm font-medium text-slate-300">
                            Curriculum not available yet
                          </p>
                          <p className="mt-1 text-xs leading-5 text-slate-500">
                            Module and lesson details will appear here once the
                            instructor adds them to this course.
                          </p>
                        </div>
                      )}
                    </section>

                    {/* Learning information */}
                    <section>
                      <div className="mb-3 flex items-center gap-2">
                        <div className="rounded-lg bg-emerald-400/10 p-2 text-emerald-300">
                          <Target size={18} />
                        </div>

                        <h3 className="font-semibold text-white">
                          Learning information
                        </h3>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                          <p className="text-xs text-slate-500">
                            Course level
                          </p>
                          <p className="mt-2 text-sm font-semibold text-white">
                            {selectedCourse.level
                              ? selectedCourse.level.charAt(0) +
                                selectedCourse.level.slice(1).toLowerCase()
                              : "Not specified"}
                          </p>
                        </div>

                        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                          <p className="text-xs text-slate-500">
                            Estimated duration
                          </p>
                          <p className="mt-2 text-sm font-semibold text-white">
                            {selectedCourse.duration ?? 0} hours
                          </p>
                        </div>
                      </div>
                    </section>
                  </div>

                  {/* Sticky enrollment footer */}
                  <div className="border-t border-white/10 bg-[#0A1322] p-4 sm:px-7 sm:py-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-sm font-semibold text-white">
                          Ready to start learning?
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          Enroll to access the course content.
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={
                          isEnrolled(selectedCourse.id) ||
                          enrollmentMutation.isPending ||
                          enrollmentsLoading
                        }
                        onClick={() =>
                          enrollmentMutation.mutate(selectedCourse.id)
                        }
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-6 py-3 text-sm font-semibold text-[#081321] transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                      >
                        {isEnrolled(selectedCourse.id) ? (
                          <>
                            <CheckCircle2 size={18} />
                            Already Enrolled
                          </>
                        ) : enrollmentMutation.isPending ? (
                          <>
                            <Loader2 size={18} className="animate-spin" />
                            Enrolling...
                          </>
                        ) : (
                          <>
                            <BookOpen size={18} />
                            Enroll in this Course
                            <ArrowUpRight size={17} />
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <footer className="border-t border-slate-800 pt-5 text-xs text-slate-600">
              College ERP · Student Portal
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}