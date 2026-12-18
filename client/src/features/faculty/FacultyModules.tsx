
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import type { AxiosError } from "axios";

import {
  ArrowLeft,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Clock3,
  FileText,
  GraduationCap,
  Layers3,
  Loader2,
  Search,
  Plus,
  X,
  Trash2,
  Pencil,
  ArrowUp,
  ArrowDown,
} from "lucide-react";

import DashboardSidebar from "@/components/layouts/DashboardSidebar";
import DashboardHeader from "@/components/layouts/DashboardHeader";
import type { DashboardNavItem } from "@/components/layouts/DashboardSidebar";
import api from "@/api/axios";
import { useAuthStore } from "@/stores/authStore";

// --------------------------------------------------
// VALIDATION
// --------------------------------------------------

const moduleSchema = z.object({
  title: z.string().trim()
    .min(1, "Module title is required.")
    .max(150, "Title cannot exceed 150 characters."),
  description: z.string()
    .max(1000, "Description cannot exceed 1000 characters."),
  sequenceNumber: z.number()
    .int("Sequence must be an integer.")
    .min(1, "Sequence must be at least 1."),
});

type ModuleFormValues = z.infer<typeof moduleSchema>;

// --------------------------------------------------
// TYPES
// --------------------------------------------------

interface Lesson {
  id: number;
  courseId: number;
  moduleId: number;
  title: string;
  lessonType: string;
  contentUrl: string | null;
  textContent: string | null;
  description: string;
  duration: number;
  sequenceNumber: number;
  createdAt: string;
  updatedAt: string;
}

interface Module {
  id: number;
  courseId: number;
  title: string;
  description: string;
  sequenceNumber: number;
  lessons: Lesson[];
  createdAt: string;
  updatedAt: string;
}

interface Course {
  id: number;
  title: string;
  courseCode: string;
  description: string;
  thumbnail: string | null;
  category: string;
  level: string;
  facultyId: number;
  duration: number;
  status: string;
}

interface CoursesResponse {
  success: boolean;
  count: number;
  data: Course[];
}

interface ModulesResponse {
  success: boolean;
  count: number;
  data: Module[];
}

interface ApiErrorResponse {
  message?: string;
}

// --------------------------------------------------
// FACULTY NAVIGATION
// --------------------------------------------------

const navigation: DashboardNavItem[] = [
  { label: "Overview", path: "/faculty", icon: GraduationCap },
  { label: "My Profile", path: "/faculty/profile", icon: GraduationCap },
  { label: "My Timetable", path: "/faculty/timetable", icon: Clock3 },
  { label: "My Subjects", path: "/faculty/subjects", icon: BookOpen },
  { label: "Student Attendance", path: "/faculty/attendance", icon: FileText },
  { label: "Marks Management", path: "/faculty/marks", icon: FileText },
  { label: "My Courses", path: "/faculty/courses", icon: GraduationCap },
];

// --------------------------------------------------
// COMPONENT
// --------------------------------------------------

export default function FacultyModules() {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [expandedModules, setExpandedModules] = useState<number[]>([]);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingModule, setEditingModule] = useState<Module | null>(null);
  const [formError, setFormError] = useState("");
  const [actionError, setActionError] = useState("");

  const { user, logout } = useAuthStore();

  // ------------------------------------------------
  // FORM
  // ------------------------------------------------

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ModuleFormValues>({
    resolver: zodResolver(moduleSchema),
    defaultValues: {
      title: "",
      description: "",
      sequenceNumber: 1,
    },
  });

  // ------------------------------------------------
  // FETCH COURSES
  // ------------------------------------------------

  const {
    data: coursesData,
    isLoading: coursesLoading,
  } = useQuery<CoursesResponse>({
    queryKey: ["faculty", "courses"],
    queryFn: async () => {
      const response = await api.get<CoursesResponse>("/courses");
      return response.data;
    },
  });

  // ------------------------------------------------
  // FETCH MODULES
  // ------------------------------------------------

  const {
    data: modulesData,
    isLoading: modulesLoading,
    isError,
    error,
  } = useQuery<ModulesResponse>({
    queryKey: ["faculty", "course-modules", courseId],
    enabled: Boolean(courseId),
    queryFn: async () => {
      const response = await api.get<ModulesResponse>(
        `/courses/${courseId}/modules`
      );
      return response.data;
    },
  });

  const course = coursesData?.data.find(
    (item) => item.id === Number(courseId)
  );

  const modules = [...(modulesData?.data ?? [])].sort(
    (a, b) => a.sequenceNumber - b.sequenceNumber
  );

  const totalLessons = modules.reduce(
    (total, module) => total + (module.lessons?.length ?? 0),
    0
  );

  const isLoading = coursesLoading || modulesLoading;

  // ------------------------------------------------
  // REFRESH MODULE DATA
  // ------------------------------------------------

  const refreshModules = () => {
    queryClient.invalidateQueries({
      queryKey: ["faculty", "course-modules", courseId],
    });
    queryClient.invalidateQueries({
      queryKey: ["faculty", "courses"],
    });
  };

  // ------------------------------------------------
  // CREATE MODULE
  // ------------------------------------------------

  const createModuleMutation = useMutation({
    mutationFn: async (values: ModuleFormValues) => {
      const response = await api.post(
        `/courses/${courseId}/modules`,
        values
      );
      return response.data;
    },
    onSuccess: () => {
      refreshModules();
      setModalOpen(false);
      setFormError("");
      reset();
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      setFormError(
        error.response?.data?.message ||
        "Failed to create module. Please try again."
      );
    },
  });

  // ------------------------------------------------
  // UPDATE MODULE
  // ------------------------------------------------

  const updateModuleMutation = useMutation({
    mutationFn: async ({
      moduleId,
      values,
    }: {
      moduleId: number;
      values: ModuleFormValues;
    }) => {
      const response = await api.put(
        `/modules/${moduleId}`,
        values
      );
      return response.data;
    },
    onSuccess: () => {
      refreshModules();
      setModalOpen(false);
      setEditingModule(null);
      setFormError("");
      reset();
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      setFormError(
        error.response?.data?.message ||
        "Failed to update module. Please try again."
      );
    },
  });

  // ------------------------------------------------
  // DELETE MODULE
  // ------------------------------------------------

  const deleteModuleMutation = useMutation({
    mutationFn: async (moduleId: number) => {
      const response = await api.delete(`/modules/${moduleId}`);
      return response.data;
    },
    onSuccess: () => {
      setActionError("");
      refreshModules();
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      setActionError(
        error.response?.data?.message ||
        "Failed to delete module. Please try again."
      );
    },
  });

  // ------------------------------------------------
  // REORDER MODULES
  // ------------------------------------------------

  const reorderModuleMutation = useMutation({
    mutationFn: async (moduleIds: number[]) => {
      const response = await api.patch(
        `/courses/${courseId}/modules/reorder`,
        { moduleIds }
      );
      return response.data;
    },
    onSuccess: () => {
      setActionError("");
      refreshModules();
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      setActionError(
        error.response?.data?.message ||
        "Failed to reorder modules. Please try again."
      );
      refreshModules();
    },
  });

  // ------------------------------------------------
  // FORM SUBMIT
  // ------------------------------------------------

  const onSubmit = (values: ModuleFormValues) => {
    setFormError("");

    if (editingModule) {
      updateModuleMutation.mutate({
        moduleId: editingModule.id,
        values,
      });
    } else {
      createModuleMutation.mutate(values);
    }
  };

  // ------------------------------------------------
  // OPEN CREATE MODAL
  // ------------------------------------------------

  const openAddModal = () => {
    setEditingModule(null);
    setFormError("");

    reset({
      title: "",
      description: "",
      sequenceNumber: modules.length + 1,
    });

    setModalOpen(true);
  };

  // ------------------------------------------------
  // OPEN EDIT MODAL
  // ------------------------------------------------

  const openEditModal = (module: Module) => {
    setEditingModule(module);
    setFormError("");

    reset({
      title: module.title,
      description: module.description || "",
      sequenceNumber: module.sequenceNumber,
    });

    setModalOpen(true);
  };

  // ------------------------------------------------
  // CLOSE MODAL
  // ------------------------------------------------

  const closeModal = () => {
    if (
      createModuleMutation.isPending ||
      updateModuleMutation.isPending
    ) return;

    setModalOpen(false);
    setEditingModule(null);
    setFormError("");
    reset();
  };

  // ------------------------------------------------
  // EXPAND / COLLAPSE
  // ------------------------------------------------

  const toggleModule = (id: number) => {
    setExpandedModules((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  };

  // ------------------------------------------------
  // DELETE HANDLER
  // ------------------------------------------------

  const handleDeleteModule = (module: Module) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${module.title}"?`
    );

    if (confirmed) {
      setActionError("");
      deleteModuleMutation.mutate(module.id);
    }
  };

  // ------------------------------------------------
  // MOVE MODULE UP / DOWN
  // ------------------------------------------------

  const moveModule = (moduleId: number, direction: "up" | "down") => {
    const currentIndex = modules.findIndex(
      (module) => module.id === moduleId
    );

    const targetIndex =
      direction === "up" ? currentIndex - 1 : currentIndex + 1;

    if (
      currentIndex < 0 ||
      targetIndex < 0 ||
      targetIndex >= modules.length ||
      reorderModuleMutation.isPending
    ) return;

    const reordered = [...modules];

    [reordered[currentIndex], reordered[targetIndex]] = [
      reordered[targetIndex],
      reordered[currentIndex],
    ];

    reorderModuleMutation.mutate(
      reordered.map((module) => module.id)
    );
  };

  // ------------------------------------------------
  // SEARCH
  // ------------------------------------------------

  const filteredModules = modules.filter((module) =>
    module.title.toLowerCase().includes(search.toLowerCase())
  );

  const isSaving =
    createModuleMutation.isPending ||
    updateModuleMutation.isPending;

  // ------------------------------------------------
  // UI
  // ------------------------------------------------

  return (
    <div className="min-h-screen bg-[#080E1B] text-white">

      <DashboardSidebar
        portalLabel="Faculty"
        navigation={navigation}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        onLogout={logout}
      />

      <div className="min-h-screen lg:pl-64">

        <DashboardHeader
          portalLabel="Faculty"
          pageTitle="Module Management"
          userName={user?.fullName || "Faculty"}
          roleLabel="Faculty"
          onMenuClick={() => setMobileOpen(true)}
        />

        <main className="space-y-7 p-5 md:p-8">

          {/* BACK BUTTON */}

          <button
            type="button"
            onClick={() => navigate("/faculty/courses")}
            className="flex items-center gap-2 text-sm text-slate-400 transition hover:text-cyan-400"
          >
            <ArrowLeft size={17} />
            Back to My Courses
          </button>

          {/* LOADING / ERROR */}

          {isLoading ? (
            <div className="flex min-h-80 items-center justify-center">
              <Loader2
                className="animate-spin text-cyan-400"
                size={32}
              />
            </div>
          ) : isError ? (
            <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-6 text-red-400">
              Failed to load modules:{" "}
              {error instanceof Error ? error.message : "Unknown error"}
            </div>
          ) : !course ? (
            <div className="rounded-2xl border border-white/10 bg-[#101A2B] p-8 text-center">
              <h2 className="text-lg font-semibold">Course not found</h2>
              <p className="mt-2 text-sm text-slate-400">
                This course is not available in your assigned courses.
              </p>
            </div>
          ) : (
            <>
              {/* COURSE SUMMARY */}

              <section className="rounded-2xl border border-cyan-500/20 bg-gradient-to-r from-[#12263D] to-[#171A35] p-6">
                <div className="flex flex-col justify-between gap-6 xl:flex-row xl:items-center">

                  <div className="flex items-center gap-5">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-400">
                      <Layers3 size={32} />
                    </div>

                    <div>
                      <h2 className="text-xl font-bold md:text-2xl">
                        {course.title}
                      </h2>

                      <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-slate-400">
                        <span>{course.courseCode}</span>
                        <span>•</span>
                        <span>{course.category}</span>
                        <span>•</span>
                        <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-400">
                          {course.status}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-5">

                    <div className="flex items-center gap-3">
                      <div className="rounded-xl bg-violet-500/15 p-3 text-violet-400">
                        <Layers3 size={22} />
                      </div>
                      <div>
                        <p className="font-bold">{modules.length}</p>
                        <p className="text-xs text-slate-400">Modules</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="rounded-xl bg-blue-500/15 p-3 text-blue-400">
                        <BookOpen size={22} />
                      </div>
                      <div>
                        <p className="font-bold">{totalLessons}</p>
                        <p className="text-xs text-slate-400">Lessons</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="rounded-xl bg-emerald-500/15 p-3 text-emerald-400">
                        <Clock3 size={22} />
                      </div>
                      <div>
                        <p className="font-bold">{course.duration} hrs</p>
                        <p className="text-xs text-slate-400">Duration</p>
                      </div>
                    </div>

                  </div>
                </div>
              </section>

              {/* CONTENT TABS */}

              <div className="flex gap-2 border-b border-white/10">
                <button
                  type="button"
                  className="flex items-center gap-2 border-b-2 border-cyan-400 bg-cyan-500/10 px-6 py-4 font-semibold text-cyan-400"
                >
                  <Layers3 size={19} />
                  Modules
                </button>

                <button
                  type="button"
                  onClick={() =>
                    navigate(`/faculty/courses/${courseId}/lessons`)
                  }
                  className="flex items-center gap-2 px-6 py-4 text-slate-400 transition hover:text-white"
                >
                  <BookOpen size={19} />
                  Lessons
                </button>

                <button
                  type="button"
                  onClick={() =>
                    navigate(`/faculty/courses/${courseId}/quizzes`)
                  }
                  className="flex items-center gap-2 px-6 py-4 text-slate-400 transition hover:text-white"
                >
                  <FileText size={19} />
                  Quizzes
                </button>
              </div>

              {/* MODULE SECTION */}

              <section className="space-y-5">

                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

                  <div>
                    <h2 className="text-xl font-bold">
                      Course Modules
                    </h2>
                    <p className="mt-1 text-sm text-slate-400">
                      Organize your course content into modules and manage lessons.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-3">

                    {/* SEARCH */}

                    <div className="relative">
                      <Search
                        size={17}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                      />

                      <input
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search modules..."
                        className="w-full rounded-xl border border-white/10 bg-[#101A2B] py-3 pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-500 sm:w-52"
                      />
                    </div>

                    {/* ADD MODULE */}

                    <button
                      type="button"
                      onClick={openAddModal}
                      className="flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-semibold text-[#080E1B] transition hover:bg-cyan-400"
                    >
                      <Plus size={18} />
                      Add Module
                    </button>

                  </div>
                </div>

                {/* ACTION ERROR */}

                {actionError && (
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
                    <span>{actionError}</span>
                    <button
                      type="button"
                      onClick={() => setActionError("")}
                      aria-label="Dismiss error"
                    >
                      <X size={17} />
                    </button>
                  </div>
                )}

                {/* EMPTY STATE */}

                {filteredModules.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-white/10 bg-[#101A2B] p-12 text-center">
                    <Layers3
                      className="mx-auto text-slate-500"
                      size={36}
                    />
                    <h3 className="mt-4 font-semibold">
                      No modules found
                    </h3>
                    <p className="mt-2 text-sm text-slate-400">
                      {search
                        ? "Try a different search term."
                        : "This course does not have any modules yet."}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">

                    {filteredModules.map((module) => {
                      const expanded = expandedModules.includes(module.id);
                      const moduleIndex = modules.findIndex(
                        (item) => item.id === module.id
                      );

                      return (
                        <article
                          key={module.id}
                          className="overflow-hidden rounded-2xl border border-cyan-500/20 bg-gradient-to-br from-[#111F33] to-[#10182A] p-5 transition hover:border-violet-500/40"
                        >

                          {/* MODULE ROW */}

                          <div className="flex flex-wrap items-center gap-3">

                            <button
                              type="button"
                              onClick={() => toggleModule(module.id)}
                              aria-expanded={expanded}
                              className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-4 text-left"
                            >
                              <div className="flex min-w-0 items-center gap-4">
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-500/15 font-bold text-cyan-400">
                                  {module.sequenceNumber}
                                </div>

                                <div className="min-w-0">
                                  <h3 className="font-bold">
                                    {module.title}
                                  </h3>
                                  <p className="mt-1 text-sm text-slate-400">
                                    {module.description}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-3">
                                <span className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-300">
                                  <BookOpen
                                    size={14}
                                    className="mr-2 inline"
                                  />
                                  {module.lessons?.length ?? 0} Lessons
                                </span>

                                <span className="rounded-lg bg-white/5 p-2 text-slate-300">
                                  {expanded ? (
                                    <ChevronUp size={20} />
                                  ) : (
                                    <ChevronDown size={20} />
                                  )}
                                </span>
                              </div>
                            </button>

                            {/* EDIT */}

                            <button
                              type="button"
                              onClick={() => openEditModal(module)}
                              disabled={isSaving}
                              className="rounded-lg border border-cyan-500/20 bg-cyan-500/10 p-2 text-cyan-400 transition hover:bg-cyan-500/20 disabled:opacity-50"
                              title="Edit Module"
                              aria-label={`Edit ${module.title}`}
                            >
                              <Pencil size={18} />
                            </button>

                            {/* MOVE UP */}

                            <button
                              type="button"
                              onClick={() => moveModule(module.id, "up")}
                              disabled={
                                moduleIndex === 0 ||
                                reorderModuleMutation.isPending
                              }
                              className="rounded-lg border border-white/10 bg-white/5 p-2 text-slate-300 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30"
                              title="Move Up"
                              aria-label={`Move ${module.title} up`}
                            >
                              <ArrowUp size={18} />
                            </button>

                            {/* MOVE DOWN */}

                            <button
                              type="button"
                              onClick={() => moveModule(module.id, "down")}
                              disabled={
                                moduleIndex === modules.length - 1 ||
                                reorderModuleMutation.isPending
                              }
                              className="rounded-lg border border-white/10 bg-white/5 p-2 text-slate-300 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30"
                              title="Move Down"
                              aria-label={`Move ${module.title} down`}
                            >
                              <ArrowDown size={18} />
                            </button>

                            {/* DELETE */}

                            <button
                              type="button"
                              onClick={() => handleDeleteModule(module)}
                              disabled={deleteModuleMutation.isPending}
                              className="rounded-lg border border-red-500/20 bg-red-500/10 p-2 text-red-400 transition hover:bg-red-500/20 disabled:opacity-50"
                              title="Delete Module"
                              aria-label={`Delete ${module.title}`}
                            >
                              <Trash2 size={18} />
                            </button>

                          </div>

                          {/* LESSONS */}

                          {expanded && (
                            <div className="mt-5 rounded-xl border border-white/10 bg-[#0B1423] p-4">

                              <h4 className="mb-4 flex items-center gap-2 font-semibold">
                                <BookOpen
                                  size={18}
                                  className="text-cyan-400"
                                />
                                Lessons ({module.lessons?.length ?? 0})
                              </h4>

                              {module.lessons?.length ? (
                                <div className="space-y-3">

                                  {module.lessons.map((lesson) => (
                                    <div
                                      key={lesson.id}
                                      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#101A2B] p-4"
                                    >
                                      <div className="flex min-w-0 items-center gap-3">
                                        <div className="rounded-xl bg-violet-500/15 p-3 text-violet-400">
                                          <FileText size={22} />
                                        </div>

                                        <div>
                                          <p className="font-semibold">
                                            {lesson.title}
                                          </p>
                                          <p className="mt-1 text-sm text-slate-400">
                                            {lesson.description}
                                          </p>
                                        </div>
                                      </div>

                                      <div className="flex items-center gap-4 text-xs text-slate-400">
                                        <span className="rounded-full bg-cyan-500/15 px-3 py-2 font-semibold text-cyan-400">
                                          {lesson.lessonType}
                                        </span>

                                        <span className="flex items-center gap-1">
                                          <Clock3 size={15} />
                                          {lesson.duration} mins
                                        </span>

                                        <span className="rounded-full bg-white/5 px-3 py-2">
                                          #{lesson.sequenceNumber}
                                        </span>
                                      </div>
                                    </div>
                                  ))}

                                </div>
                              ) : (
                                <p className="text-sm text-slate-400">
                                  No lessons have been added to this module.
                                </p>
                              )}

                            </div>
                          )}

                        </article>
                      );
                    })}

                  </div>
                )}

              </section>
            </>
          )}

          {/* CREATE / EDIT MODAL */}

          {modalOpen && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">

              <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#101A2B] p-6 shadow-2xl">

                {/* MODAL HEADER */}

                <div className="mb-6 flex items-center justify-between">

                  <div>
                    <h2 className="text-xl font-bold text-white">
                      {editingModule ? "Edit Module" : "Add New Module"}
                    </h2>

                    <p className="mt-1 text-sm text-slate-400">
                      {editingModule
                        ? "Update module details."
                        : "Create a new module for this course."}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={isSaving}
                    aria-label="Close dialog"
                    className="rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
                  >
                    <X size={20} />
                  </button>

                </div>

                {/* FORM */}

                <form
                  onSubmit={handleSubmit(onSubmit)}
                  className="space-y-5"
                >

                  {/* TITLE */}

                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-300">
                      Module Title *
                    </label>

                    <input
                      type="text"
                      placeholder="e.g. CSS Fundamentals"
                      maxLength={150}
                      {...register("title")}
                      className="w-full rounded-xl border border-white/10 bg-[#080E1B] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-500"
                    />

                    {errors.title && (
                      <p className="mt-2 text-xs text-red-400">
                        {errors.title.message}
                      </p>
                    )}
                  </div>

                  {/* DESCRIPTION */}

                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-300">
                      Description
                    </label>

                    <textarea
                      rows={4}
                      maxLength={1000}
                      placeholder="Describe what students will learn..."
                      {...register("description")}
                      className="w-full resize-none rounded-xl border border-white/10 bg-[#080E1B] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-500"
                    />

                    {errors.description && (
                      <p className="mt-2 text-xs text-red-400">
                        {errors.description.message}
                      </p>
                    )}
                  </div>

                  {/* SEQUENCE NUMBER */}

                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-300">
                      Sequence Number *
                    </label>

                    <input
                      type="number"
                      min="1"
                      step="1"
                      {...register("sequenceNumber", {
                        valueAsNumber: true,
                      })}
                      className="w-full rounded-xl border border-white/10 bg-[#080E1B] px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-500"
                    />

                    {errors.sequenceNumber && (
                      <p className="mt-2 text-xs text-red-400">
                        {errors.sequenceNumber.message}
                      </p>
                    )}
                  </div>

                  {/* API ERROR */}

                  {formError && (
                    <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
                      {formError}
                    </div>
                  )}

                  {/* ACTION BUTTONS */}

                  <div className="flex justify-end gap-3 pt-2">

                    <button
                      type="button"
                      onClick={closeModal}
                      disabled={isSaving}
                      className="rounded-xl border border-white/10 px-5 py-3 text-sm text-slate-300 transition hover:bg-white/5 disabled:opacity-50"
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      disabled={isSaving}
                      className="flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-semibold text-[#080E1B] transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isSaving && (
                        <Loader2 size={17} className="animate-spin" />
                      )}

                      {isSaving
                        ? "Saving..."
                        : editingModule
                          ? "Update Module"
                          : "Create Module"}
                    </button>

                  </div>

                </form>

              </div>
            </div>
          )}

        </main>
      </div>
    </div>
  );
}
