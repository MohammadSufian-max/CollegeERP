import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import DashboardSidebar from "@/components/layouts/DashboardSidebar";
import DashboardHeader from "@/components/layouts/DashboardHeader";
import type { DashboardNavItem } from "@/components/layouts/DashboardSidebar";
import { useAuthStore } from "@/stores/authStore";

import {
  LayoutDashboard,
  Users,
  UsersRound,
  ShieldCheck,
  Building2,
  BookOpen,
  CalendarDays,
  ClipboardCheck,

  FileText,
  Search,
  Plus,
  RefreshCw,
  Trash2,
  X,
  Loader2,
  Filter,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Clock,
  Layers,
  BookOpenCheck,
  Send,
  FileEdit,
} from "lucide-react";

import {
  type Course,
  type CoursePayload,
  type CourseStatus,
  type FacultyOption,
  getCourses,
  getFaculty,
  createCourse,
  updateCourse,
  updateCourseStatus,
  deleteCourse,
} from "./courseApi";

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

const courseSchema = z.object({
  title: z.string().trim().min(3, "Course title must be at least 3 characters"),
  courseCode: z.string().trim().min(2, "Course code is required"),
  description: z.string(),
  thumbnail: z.string(),
  category: z.string(),
  level: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]),
  facultyId: z.string().min(1, "Please select a faculty member"),
  duration: z
    .string()
    .refine(
      (value) =>
        value.trim() !== "" &&
        Number.isFinite(Number(value)) &&
        Number(value) >= 0,
      "Please enter a valid duration",
    )
    .transform(Number),
});

type CourseFormInput = z.input<typeof courseSchema>;
type CourseFormValues = z.output<typeof courseSchema>;
type DialogMode = "ADD" | "EDIT" | null;
type StatusFilter = "ALL" | "DRAFT" | "PUBLISHED";

const ITEMS_PER_PAGE = 8;

function getErrorMessage(error: unknown, fallback: string) {
  const err = error as {
    response?: { data?: { message?: string } };
    message?: string;
  };

  return err?.response?.data?.message || err?.message || fallback;
}



const emptyForm: CourseFormInput = {
  title: "",
  courseCode: "",
  description: "",
  thumbnail: "",
  category: "",
  level: "BEGINNER",
  facultyId: "",
  duration: "0",
};

export default function CourseManagement() {
  const queryClient = useQueryClient();

  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [page, setPage] = useState(1);

  const [dialogMode, setDialogMode] = useState<DialogMode>(null);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [formError, setFormError] = useState("");
  const [actionError, setActionError] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CourseFormInput, any, CourseFormValues>({
    resolver: zodResolver(courseSchema),
    defaultValues: {
      title: "",
      courseCode: "",
      description: "",
      thumbnail: "",
      category: "",
      level: "BEGINNER",
      facultyId: "",
      duration: "0",
    },
  });

  // -------------------- QUERIES --------------------

  const {
    data: courses = [],
    isPending: coursesLoading,
    isError: coursesError,
    error: coursesErrorObject,
    refetch: refetchCourses,
  } = useQuery({
    queryKey: ["admin-courses"],
    queryFn: getCourses,
  });

  const { data: faculty = [], isPending: facultyLoading } = useQuery({
    queryKey: ["admin-course-faculty"],
    queryFn: getFaculty,
  });

  const activeFaculty = faculty.filter((member) => member.isActive);

  // -------------------- MUTATIONS --------------------

  const refreshCourses = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin-courses"] }),
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] }),
    ]);
  };

  const createMutation = useMutation({
    mutationFn: (payload: CoursePayload) => createCourse(payload),
    onSuccess: async () => {
      await refreshCourses();
      closeDialog();
    },
    onError: (error) => {
      setFormError(getErrorMessage(error, "Failed to create course."));
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: CoursePayload }) =>
      updateCourse(id, payload),
    onSuccess: async () => {
      await refreshCourses();
      closeDialog();
    },
    onError: (error) => {
      setFormError(getErrorMessage(error, "Failed to update course."));
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: CourseStatus }) =>
      updateCourseStatus(id, status),
    onSuccess: refreshCourses,
    onError: (error) => {
      setActionError(getErrorMessage(error, "Failed to update course status."));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteCourse(id),
    onSuccess: refreshCourses,
    onError: (error) => {
      setActionError(getErrorMessage(error, "Failed to delete course."));
    },
  });

  // -------------------- DIALOG HANDLERS --------------------

  function closeDialog() {
    setDialogMode(null);
    setSelectedCourse(null);

    setFormError("");
    reset(emptyForm);
  }

  function openAddDialog() {
    setSelectedCourse(null);
    setFormError("");
    reset(emptyForm);
    setDialogMode("ADD");
  }

  function openEditDialog(course: Course) {
    setSelectedCourse(course);
    setFormError("");

    reset({
      title: course.title,
      courseCode: course.courseCode,
      description: course.description ?? "",
      thumbnail: course.thumbnail ?? "",
      category: course.category ?? "",
      level: course.level,
      facultyId: String(course.facultyId ?? course.faculty?.id ?? ""),
      duration: String(course.duration ?? 0),
    });

    setDialogMode("EDIT");
  }


  function onSubmit(values: CourseFormValues) {
    setFormError("");

    const payload: CoursePayload = {
      title: values.title.trim(),
      courseCode: values.courseCode.trim(),
      description: values.description.trim(),
      thumbnail: values.thumbnail.trim(),
      category: values.category.trim(),
      level: values.level,
      facultyId: Number(values.facultyId),
      duration: Number(values.duration),
    };

    if (dialogMode === "ADD") {
      createMutation.mutate(payload);
    }

    if (dialogMode === "EDIT" && selectedCourse) {
      updateMutation.mutate({
        id: selectedCourse.id,
        payload,
      });
    }
  }

  function handleStatusToggle(course: Course) {
    setActionError("");

    statusMutation.mutate({
      id: course.id,
      status: course.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED",
    });
  }

  function handleDelete(course: Course) {
    const confirmed = window.confirm(
      `Are you sure you want to permanently delete "${course.title}"? This action cannot be undone.`,
    );

    if (!confirmed) return;

    setActionError("");
    deleteMutation.mutate(course.id);
  }

  // -------------------- FILTERING --------------------

  const filteredCourses = useMemo(() => {
    return courses.filter((course) => {
      const term = search.toLowerCase();

      const searchMatch =
        course.title.toLowerCase().includes(term) ||
        course.courseCode.toLowerCase().includes(term) ||
        (course.category ?? "").toLowerCase().includes(term) ||
        (course.faculty?.fullName ?? "").toLowerCase().includes(term);

      const statusMatch =
        statusFilter === "ALL" || course.status === statusFilter;

      return searchMatch && statusMatch;
    });
  }, [courses, search, statusFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredCourses.length / ITEMS_PER_PAGE),
  );

  const paginatedCourses = useMemo(() => {
    const start = (page - 1) * ITEMS_PER_PAGE;
    return filteredCourses.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredCourses, page]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const totalCourses = courses.length;
  const publishedCourses = courses.filter(
    (course) => course.status === "PUBLISHED",
  ).length;
  const draftCourses = courses.filter(
    (course) => course.status === "DRAFT",
  ).length;

  const isSaving = createMutation.isPending || updateMutation.isPending;

  // -------------------- UI --------------------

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
            pageTitle="Course Management"
            userName={user?.fullName ?? "Administrator"}
            roleLabel="Administrator"
            onMenuClick={() => setMobileOpen(true)}
          />

          <div className="space-y-6 p-5 sm:p-8">
            {/* PAGE HEADING */}

            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span>Administration</span>
                  <span>/</span>
                  <span className="text-cyan-300">Courses</span>
                </div>

                <h1 className="mt-2 text-2xl font-bold text-white">
                  Course Management
                </h1>

                <p className="mt-1 text-sm text-slate-400">
                  Create, manage and publish learning courses.
                </p>
              </div>

              <button
                onClick={openAddDialog}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300"
              >
                <Plus size={17} />
                Create Course
              </button>
            </div>

            {/* ERROR */}

            {actionError && (
              <div className="flex items-center justify-between rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-300">
                <span>{actionError}</span>
                <button onClick={() => setActionError("")}>
                  <X size={17} />
                </button>
              </div>
            )}

            {/* STATISTICS */}

            <div className="grid gap-4 sm:grid-cols-3">
              <StatCard
                title="Total Courses"
                value={totalCourses}
                icon={BookOpen}
                color="text-cyan-300"
              />

              <StatCard
                title="Published Courses"
                value={publishedCourses}
                icon={BookOpenCheck}
                color="text-emerald-300"
              />

              <StatCard
                title="Draft Courses"
                value={draftCourses}
                icon={FileEdit}
                color="text-amber-300"
              />
            </div>

            {/* FILTERS */}

            <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-[#0E1728] p-4 md:flex-row">
              <div className="relative flex-1">
                <Search
                  size={17}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                />

                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by course title, code, category or faculty..."
                  className="h-11 w-full rounded-xl border border-slate-700 bg-[#080E1B] pl-11 pr-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400"
                />
              </div>

              <div className="flex gap-2">
                <div className="relative">
                  <Filter
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                  />

                  <select
                    value={statusFilter}
                    onChange={(event) =>
                      setStatusFilter(event.target.value as StatusFilter)
                    }
                    className="h-11 rounded-xl border border-slate-700 bg-[#080E1B] pl-9 pr-8 text-sm text-slate-300 outline-none focus:border-cyan-400"
                  >
                    <option value="ALL">All Status</option>
                    <option value="PUBLISHED">Published</option>
                    <option value="DRAFT">Draft</option>
                  </select>
                </div>

                <button
                  onClick={() => refetchCourses()}
                  title="Refresh"
                  className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700 text-slate-400 transition hover:border-cyan-400/40 hover:text-cyan-300"
                >
                  <RefreshCw
                    size={17}
                    className={coursesLoading ? "animate-spin" : ""}
                  />
                </button>
              </div>
            </div>

            {/* COURSE TABLE */}

            <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0E1728]">
              <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
                <div>
                  <h3 className="font-semibold text-white">Course Directory</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {filteredCourses.length} course(s) found
                  </p>
                </div>
              </div>

              {coursesLoading ? (
                <div className="flex items-center justify-center gap-3 py-16 text-sm text-slate-400">
                  <Loader2 size={20} className="animate-spin text-cyan-300" />
                  Loading courses...
                </div>
              ) : coursesError ? (
                <div className="p-8 text-center">
                  <p className="text-sm text-rose-300">
                    {getErrorMessage(
                      coursesErrorObject,
                      "Failed to load courses.",
                    )}
                  </p>

                  <button
                    onClick={() => refetchCourses()}
                    className="mt-3 text-sm text-cyan-300 hover:text-cyan-200"
                  >
                    Try again
                  </button>
                </div>
              ) : paginatedCourses.length === 0 ? (
                <div className="py-16 text-center">
                  <BookOpen size={36} className="mx-auto text-slate-600" />

                  <p className="mt-3 text-sm font-medium text-slate-300">
                    No courses found
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    Create a course or change your search filters.
                  </p>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[950px] text-left">
                      <thead className="bg-[#0A1322] text-xs uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-5 py-4 font-medium">Course</th>
                          <th className="px-5 py-4 font-medium">Faculty</th>
                          <th className="px-5 py-4 font-medium">Level</th>
                          <th className="px-5 py-4 font-medium">Duration</th>
                          <th className="px-5 py-4 font-medium">Modules</th>
                          <th className="px-5 py-4 font-medium">Status</th>
                          <th className="px-5 py-4 text-right font-medium">
                            Actions
                          </th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-800">
                        {paginatedCourses.map((course) => (
                          <tr
  key={course.id}
  onClick={() => openEditDialog(course)}
  className="cursor-pointer transition hover:bg-cyan-400/5"
>
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-3">
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300">
                                  <BookOpen size={20} />
                                </div>

                                <div className="min-w-0">
                                  <p className="max-w-[230px] truncate text-sm font-medium text-white">
                                    {course.title}
                                  </p>

                                  <p className="mt-1 text-xs text-slate-500">
                                    {course.courseCode}
                                    {course.category
                                      ? ` · ${course.category}`
                                      : ""}
                                  </p>
                                </div>
                              </div>
                            </td>

                            <td className="px-5 py-4">
                              <p className="text-sm text-slate-300">
                                {course.faculty?.fullName ?? "Not assigned"}
                              </p>
                              <p className="mt-1 text-xs text-slate-500">
                                {course.faculty?.email ?? ""}
                              </p>
                            </td>

                            <td className="px-5 py-4">
                              <span className="rounded-lg bg-violet-400/10 px-2.5 py-1 text-xs text-violet-300">
                                {course.level}
                              </span>
                            </td>

                            <td className="px-5 py-4 text-sm text-slate-300">
                              <span className="inline-flex items-center gap-1.5">
                                <Clock size={14} className="text-slate-500" />
                                {course.duration} hrs
                              </span>
                            </td>

                            <td className="px-5 py-4 text-sm text-slate-300">
                              <span className="inline-flex items-center gap-1.5">
                                <Layers size={14} className="text-slate-500" />
                                {course.modules?.length ?? 0}
                              </span>
                            </td>

                            <td className="px-5 py-4">
                              <StatusBadge status={course.status} />
                            </td>

                            <td
                              className="px-5 py-4"
                              onClick={(event) => event.stopPropagation()}
                            >
                              <div className="flex items-center justify-end gap-2">
                                <ActionButton
                                  title={
                                    course.status === "PUBLISHED"
                                      ? "Move to draft"
                                      : "Publish course"
                                  }
                                  onClick={() => handleStatusToggle(course)}
                                  disabled={statusMutation.isPending}
                                >
                                  {course.status === "PUBLISHED" ? (
                                    <FileEdit size={16} />
                                  ) : (
                                    <Send size={16} />
                                  )}
                                </ActionButton>

                                <ActionButton
                                  title="Delete course"
                                  onClick={() => handleDelete(course)}
                                  disabled={deleteMutation.isPending}
                                  danger
                                >
                                  <Trash2 size={16} />
                                </ActionButton>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* PAGINATION */}

                  <div className="flex flex-col justify-between gap-3 border-t border-slate-800 px-5 py-4 sm:flex-row sm:items-center">
                    <p className="text-xs text-slate-500">
                      Showing {(page - 1) * ITEMS_PER_PAGE + 1} -{" "}
                      {Math.min(page * ITEMS_PER_PAGE, filteredCourses.length)}{" "}
                      of {filteredCourses.length}
                    </p>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() =>
                          setPage((current) => Math.max(1, current - 1))
                        }
                        disabled={page === 1}
                        className="rounded-lg border border-slate-700 p-2 text-slate-400 hover:text-white disabled:opacity-40"
                      >
                        <ChevronLeft size={16} />
                      </button>

                      <span className="px-2 text-xs text-slate-400">
                        Page {page} of {totalPages}
                      </span>

                      <button
                        onClick={() =>
                          setPage((current) =>
                            Math.min(totalPages, current + 1),
                          )
                        }
                        disabled={page === totalPages}
                        className="rounded-lg border border-slate-700 p-2 text-slate-400 hover:text-white disabled:opacity-40"
                      >
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </main>
      </div>

      {/* ADD / EDIT DIALOG */}

      {(dialogMode === "ADD" || dialogMode === "EDIT") && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm"
          onClick={closeDialog}
        >
          <div
            className="my-8 w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-700 bg-[#101B2D] shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 px-6 py-5">
              <div>
                <h2 className="text-lg font-semibold text-white">
                  {dialogMode === "ADD" ? "Create New Course" : "Edit Course"}
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Enter course information and assign a faculty member.
                </p>
              </div>

              <button
                onClick={closeDialog}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X size={19} />
              </button>
            </div>

            <form
              onSubmit={handleSubmit(onSubmit)}
              className="max-h-[75vh] space-y-5 overflow-y-auto p-6"
            >
              {formError && (
                <div className="rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-300">
                  {formError}
                </div>
              )}

              <div className="grid gap-5 sm:grid-cols-2">
                <FormField label="Course Title" error={errors.title?.message}>
                  <input
                    {...register("title")}
                    placeholder="e.g. Full Stack Web Development"
                    className="form-input"
                  />
                </FormField>

                <FormField
                  label="Course Code"
                  error={errors.courseCode?.message}
                >
                  <input
                    {...register("courseCode")}
                    placeholder="e.g. FSWD-001"
                    className="form-input"
                  />
                </FormField>

                <FormField label="Category">
                  <input
                    {...register("category")}
                    placeholder="e.g. Web Development"
                    className="form-input"
                  />
                </FormField>

                <FormField label="Course Level">
                  <select {...register("level")} className="form-input">
                    <option value="BEGINNER">Beginner</option>
                    <option value="INTERMEDIATE">Intermediate</option>
                    <option value="ADVANCED">Advanced</option>
                  </select>
                </FormField>

                <FormField
                  label="Assign Faculty"
                  error={errors.facultyId?.message}
                >
                  <select
                    {...register("facultyId")}
                    disabled={facultyLoading}
                    className="form-input"
                  >
                    <option value="">
                      {facultyLoading ? "Loading faculty..." : "Select faculty"}
                    </option>

                    {activeFaculty.map((member: FacultyOption) => (
                      <option key={member.id} value={member.id}>
                        {member.fullName} ({member.email})
                      </option>
                    ))}
                  </select>

                  {!facultyLoading && activeFaculty.length === 0 && (
                    <p className="mt-1 text-xs text-amber-300">
                      No active faculty members available.
                    </p>
                  )}
                </FormField>

                <FormField
                  label="Duration (Hours)"
                  error={errors.duration?.message}
                >
                  <input
                    {...register("duration")}
                    type="number"
                    min="0"
                    placeholder="40"
                    className="form-input"
                  />
                </FormField>
              </div>

              <FormField label="Description">
                <textarea
                  {...register("description")}
                  rows={4}
                  placeholder="Write a short description of this course..."
                  className="form-input h-auto resize-y py-3"
                />
              </FormField>

              <FormField label="Thumbnail URL">
                <input
                  {...register("thumbnail")}
                  placeholder="https://example.com/course-thumbnail.jpg"
                  className="form-input"
                />
              </FormField>

              <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-800 pt-5 sm:flex-row">
                <button
                  type="button"
                  onClick={closeDialog}
                  className="rounded-xl border border-slate-700 px-5 py-3 text-sm font-medium text-slate-300 transition hover:bg-slate-800"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    isSaving || (facultyLoading && dialogMode === "ADD")
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-400 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSaving && <Loader2 size={16} className="animate-spin" />}
                  {dialogMode === "ADD" ? "Create Course" : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}


    </div>
  );
}

// -------------------- REUSABLE UI --------------------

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

function StatusBadge({ status }: { status: CourseStatus }) {
  const published = status === "PUBLISHED";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
        published
          ? "bg-emerald-400/10 text-emerald-300"
          : "bg-amber-400/10 text-amber-300"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          published ? "bg-emerald-300" : "bg-amber-300"
        }`}
      />
      {published ? "Published" : "Draft"}
    </span>
  );
}

function ActionButton({
  children,
  title,
  onClick,
  disabled,
  danger = false,
}: {
  children: React.ReactNode;
  title: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      disabled={disabled}
      className={`rounded-lg border border-slate-700 p-2 transition disabled:opacity-40 ${
        danger
          ? "text-slate-400 hover:border-rose-400/40 hover:text-rose-300"
          : "text-slate-400 hover:border-cyan-400/40 hover:text-cyan-300"
      }`}
    >
      {children}
    </button>
  );
}

function FormField({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-slate-300">
        {label}
      </label>

      {children}

      {error && <p className="mt-1 text-xs text-rose-400">{error}</p>}
    </div>
  );
}

