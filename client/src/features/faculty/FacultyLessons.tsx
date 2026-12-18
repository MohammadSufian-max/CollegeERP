
import { useEffect, useState } from "react";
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
  ArrowDown,
  ArrowUp,
  BookOpen,
  ChevronDown,
  Clock3,
  FileText,
  GraduationCap,
  Layers3,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Video,
  X,
} from "lucide-react";

import DashboardSidebar from "@/components/layouts/DashboardSidebar";
import DashboardHeader from "@/components/layouts/DashboardHeader";
import type { DashboardNavItem } from "@/components/layouts/DashboardSidebar";
import api from "@/api/axios";
import { useAuthStore } from "@/stores/authStore";

// --------------------------------------------------
// VALIDATION
// --------------------------------------------------

const lessonSchema = z.object({
  title: z.string()
    .trim()
    .min(1, "Lesson title is required.")
    .max(150, "Title cannot exceed 150 characters."),

  description: z.string()
    .max(1000, "Description cannot exceed 1000 characters."),

  lessonType: z.enum(["TEXT", "VIDEO", "PDF"]),

  contentUrl: z.string(),

  textContent: z.string(),

  duration: z.number()
    .int("Duration must be a whole number.")
    .min(0, "Duration cannot be negative."),

  sequenceNumber: z.number()
    .int("Sequence must be an integer.")
    .min(1, "Sequence must be at least 1."),
}).superRefine((values, ctx) => {
  if (
    values.lessonType === "TEXT" &&
    !values.textContent.trim()
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["textContent"],
      message: "Text content is required for TEXT lessons.",
    });
  }

  if (
    (values.lessonType === "VIDEO" || values.lessonType === "PDF") &&
    !values.contentUrl.trim()
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["contentUrl"],
      message: "Content URL is required for VIDEO and PDF lessons.",
    });
  }

  if (
    values.contentUrl.trim() &&
    !/^https?:\/\/.+/i.test(values.contentUrl.trim()) &&
    values.lessonType !== "TEXT"
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["contentUrl"],
      message: "Enter a valid HTTP or HTTPS URL.",
    });
  }
});

type LessonFormValues = z.infer<typeof lessonSchema>;

// --------------------------------------------------
// TYPES
// --------------------------------------------------

type LessonType = "TEXT" | "VIDEO" | "PDF";

interface Lesson {
  id: number;
  courseId: number;
  moduleId: number;
  title: string;
  lessonType: LessonType;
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

interface LessonsResponse {
  success: boolean;
  count: number;
  data: Lesson[];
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
// DEFAULT FORM VALUES
// --------------------------------------------------

const defaultFormValues: LessonFormValues = {
  title: "",
  description: "",
  lessonType: "TEXT",
  contentUrl: "",
  textContent: "",
  duration: 0,
  sequenceNumber: 1,
};

// --------------------------------------------------
// COMPONENT
// --------------------------------------------------

export default function FacultyLessons() {
  const { courseId } = useParams<{ courseId: string }>();

  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { user, logout } = useAuthStore();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [selectedModuleId, setSelectedModuleId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const [formError, setFormError] = useState("");
  const [actionError, setActionError] = useState("");

  // ------------------------------------------------
  // REACT HOOK FORM
  // ------------------------------------------------

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<LessonFormValues>({
    resolver: zodResolver(lessonSchema),
    defaultValues: defaultFormValues,
  });

  const selectedLessonType = watch("lessonType");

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

  const course = coursesData?.data.find(
    (item) => item.id === Number(courseId)
  );

  // ------------------------------------------------
  // FETCH MODULES
  // ------------------------------------------------

  const {
    data: modulesData,
    isLoading: modulesLoading,
    isError: modulesError,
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

  const modules = [...(modulesData?.data ?? [])].sort(
    (a, b) => a.sequenceNumber - b.sequenceNumber
  );

  // Select first available module automatically.

  useEffect(() => {
    if (modules.length === 0) {
      setSelectedModuleId(null);
      return;
    }

    setSelectedModuleId((current) => {
      if (current && modules.some((module) => module.id === current)) {
        return current;
      }

      return modules[0].id;
    });
  }, [modulesData]);

  const selectedModule = modules.find(
    (module) => module.id === selectedModuleId
  );

  // ------------------------------------------------
  // FETCH LESSONS
  // ------------------------------------------------

  const {
    data: lessonsData,
    isLoading: lessonsLoading,
    isError: lessonsError,
    error: lessonsFetchError,
  } = useQuery<LessonsResponse>({
    queryKey: ["faculty", "module-lessons", selectedModuleId],
    enabled: selectedModuleId !== null,
    queryFn: async () => {
      const response = await api.get<LessonsResponse>(
        `/modules/${selectedModuleId}/lessons`
      );

      return response.data;
    },
  });

  const lessons = [...(lessonsData?.data ?? [])].sort(
    (a, b) => a.sequenceNumber - b.sequenceNumber
  );

  const totalLessons = modules.reduce(
    (total, module) => total + (module.lessons?.length ?? 0),
    0
  );

  const isLoading = coursesLoading || modulesLoading;

  // ------------------------------------------------
  // REFRESH DATA
  // ------------------------------------------------

  const refreshLessons = () => {
    queryClient.invalidateQueries({
      queryKey: ["faculty", "module-lessons", selectedModuleId],
    });

    queryClient.invalidateQueries({
      queryKey: ["faculty", "course-modules", courseId],
    });

    queryClient.invalidateQueries({
      queryKey: ["faculty", "courses"],
    });
  };

  // ------------------------------------------------
  // CREATE LESSON
  // ------------------------------------------------

  const createLessonMutation = useMutation({
    mutationFn: async (values: LessonFormValues) => {
      if (!selectedModuleId) {
        throw new Error("Please select a module.");
      }

      const payload = {
        ...values,
        contentUrl:
          values.lessonType === "TEXT" ? "" : values.contentUrl.trim(),
        textContent:
          values.lessonType === "TEXT" ? values.textContent.trim() : "",
      };

      const response = await api.post(
        `/modules/${selectedModuleId}/lessons`,
        payload
      );

      return response.data;
    },

    onSuccess: () => {
      refreshLessons();
      setModalOpen(false);
      setFormError("");
      reset(defaultFormValues);
    },

    onError: (error: AxiosError<ApiErrorResponse>) => {
      setFormError(
        error.response?.data?.message ||
        (error instanceof Error ? error.message : "") ||
        "Failed to create lesson."
      );
    },
  });

  // ------------------------------------------------
  // UPDATE LESSON
  // ------------------------------------------------

  const updateLessonMutation = useMutation({
    mutationFn: async ({
      lessonId,
      values,
    }: {
      lessonId: number;
      values: LessonFormValues;
    }) => {
      const payload = {
        ...values,
        contentUrl:
          values.lessonType === "TEXT" ? "" : values.contentUrl.trim(),
        textContent:
          values.lessonType === "TEXT" ? values.textContent.trim() : "",
      };

      const response = await api.put(
        `/lessons/${lessonId}`,
        payload
      );

      return response.data;
    },

    onSuccess: () => {
      refreshLessons();
      setModalOpen(false);
      setEditingLesson(null);
      setFormError("");
      reset(defaultFormValues);
    },

    onError: (error: AxiosError<ApiErrorResponse>) => {
      setFormError(
        error.response?.data?.message ||
        "Failed to update lesson."
      );
    },
  });

  // ------------------------------------------------
  // DELETE LESSON
  // ------------------------------------------------

  const deleteLessonMutation = useMutation({
    mutationFn: async (lessonId: number) => {
      const response = await api.delete(`/lessons/${lessonId}`);
      return response.data;
    },

    onSuccess: () => {
      setActionError("");
      refreshLessons();
    },

    onError: (error: AxiosError<ApiErrorResponse>) => {
      setActionError(
        error.response?.data?.message ||
        "Failed to delete lesson."
      );
    },
  });

  // ------------------------------------------------
  // REORDER LESSONS
  // ------------------------------------------------

  const reorderLessonsMutation = useMutation({
    mutationFn: async (lessonIds: number[]) => {
      if (!selectedModuleId) {
        throw new Error("Please select a module.");
      }

      const response = await api.patch(
        `/modules/${selectedModuleId}/lessons/reorder`,
        { lessonIds }
      );

      return response.data;
    },

    onSuccess: () => {
      setActionError("");
      refreshLessons();
    },

    onError: (error: AxiosError<ApiErrorResponse>) => {
      setActionError(
        error.response?.data?.message ||
        "Failed to reorder lessons."
      );

      refreshLessons();
    },
  });

  // ------------------------------------------------
  // FORM SUBMIT
  // ------------------------------------------------

  const onSubmit = (values: LessonFormValues) => {
    setFormError("");

    if (editingLesson) {
      updateLessonMutation.mutate({
        lessonId: editingLesson.id,
        values,
      });
    } else {
      createLessonMutation.mutate(values);
    }
  };

  // ------------------------------------------------
  // OPEN CREATE MODAL
  // ------------------------------------------------

  const openCreateModal = () => {
    if (!selectedModuleId) {
      setActionError("Please select a module first.");
      return;
    }

    setEditingLesson(null);
    setFormError("");

    reset({
      ...defaultFormValues,
      sequenceNumber: lessons.length + 1,
    });

    setModalOpen(true);
  };

  // ------------------------------------------------
  // OPEN EDIT MODAL
  // ------------------------------------------------

  const openEditModal = (lesson: Lesson) => {
    setEditingLesson(lesson);
    setFormError("");

    reset({
      title: lesson.title,
      description: lesson.description || "",
      lessonType: lesson.lessonType,
      contentUrl: lesson.contentUrl || "",
      textContent: lesson.textContent || "",
      duration: lesson.duration,
      sequenceNumber: lesson.sequenceNumber,
    });

    setModalOpen(true);
  };

  // ------------------------------------------------
  // CLOSE MODAL
  // ------------------------------------------------

  const isSaving =
    createLessonMutation.isPending ||
    updateLessonMutation.isPending;

  const closeModal = () => {
    if (isSaving) return;

    setModalOpen(false);
    setEditingLesson(null);
    setFormError("");
    reset(defaultFormValues);
  };

  // ------------------------------------------------
  // DELETE HANDLER
  // ------------------------------------------------

  const handleDeleteLesson = (lesson: Lesson) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${lesson.title}"?`
    );

    if (confirmed) {
      setActionError("");
      deleteLessonMutation.mutate(lesson.id);
    }
  };

  // ------------------------------------------------
  // REORDER HANDLER
  // ------------------------------------------------

  const moveLesson = (
    lessonId: number,
    direction: "up" | "down"
  ) => {
    const currentIndex = lessons.findIndex(
      (lesson) => lesson.id === lessonId
    );

    const targetIndex =
      direction === "up" ? currentIndex - 1 : currentIndex + 1;

    if (
      currentIndex < 0 ||
      targetIndex < 0 ||
      targetIndex >= lessons.length ||
      reorderLessonsMutation.isPending
    ) {
      return;
    }

    const reordered = [...lessons];

    [reordered[currentIndex], reordered[targetIndex]] = [
      reordered[targetIndex],
      reordered[currentIndex],
    ];

    reorderLessonsMutation.mutate(
      reordered.map((lesson) => lesson.id)
    );
  };

  // ------------------------------------------------
  // SEARCH
  // ------------------------------------------------

  const filteredLessons = lessons.filter((lesson) =>
    lesson.title.toLowerCase().includes(search.toLowerCase()) ||
    lesson.lessonType.toLowerCase().includes(search.toLowerCase())
  );

  // ------------------------------------------------
  // UI
  // ------------------------------------------------

  return (
    <div className="min-h-screen bg-[#080E1B] text-white">

      {/* SIDEBAR */}

      <DashboardSidebar
        portalLabel="Faculty"
        navigation={navigation}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        onLogout={logout}
      />

      <div className="min-h-screen lg:pl-64">

        {/* HEADER */}

        <DashboardHeader
          portalLabel="Faculty"
          pageTitle="Lesson Management"
          userName={user?.fullName || "Faculty"}
          roleLabel="Faculty"
          onMenuClick={() => setMobileOpen(true)}
        />

        <main className="space-y-7 p-5 md:p-8">

          {/* BACK BUTTON */}

          <button
            type="button"
            onClick={() => navigate(`/faculty/courses/${courseId}/modules`)}
            className="flex items-center gap-2 text-sm text-slate-400 transition hover:text-cyan-400"
          >
            <ArrowLeft size={17} />
            Back to Module Management
          </button>

          {/* LOADING / ERROR */}

          {isLoading ? (
            <div className="flex min-h-80 items-center justify-center">
              <Loader2
                className="animate-spin text-cyan-400"
                size={32}
              />
            </div>
          ) : modulesError ? (
            <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-6 text-red-400">
              Failed to load course modules.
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
                      <BookOpen size={32} />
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
                  onClick={() => navigate(`/faculty/courses/${courseId}/modules`)}
                  className="flex items-center gap-2 px-6 py-4 text-slate-400 transition hover:text-white"
                >
                  <Layers3 size={19} />
                  Modules
                </button>

                <button
                  type="button"
                  className="flex items-center gap-2 border-b-2 border-cyan-400 bg-cyan-500/10 px-6 py-4 font-semibold text-cyan-400"
                >
                  <BookOpen size={19} />
                  Lessons
                </button>

                <button
                  type="button"
                  onClick={() => navigate(`/faculty/courses/${courseId}/quizzes`)}
                  className="flex items-center gap-2 px-6 py-4 text-slate-400 transition hover:text-white"
                >
                  <FileText size={19} />
                  Quizzes
                </button>

              </div>

              {/* LESSON SECTION */}

              <section className="space-y-5">

                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

                  <div>
                    <h2 className="text-xl font-bold">
                      Course Lessons
                    </h2>
                    <p className="mt-1 text-sm text-slate-400">
                      Manage learning materials, videos and text lessons.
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
                        placeholder="Search lessons..."
                        className="w-full rounded-xl border border-white/10 bg-[#101A2B] py-3 pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-500 sm:w-52"
                      />
                    </div>

                    {/* CREATE BUTTON */}

                    <button
                      type="button"
                      onClick={openCreateModal}
                      disabled={!selectedModuleId}
                      className="flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-semibold text-[#080E1B] transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Plus size={18} />
                      Add Lesson
                    </button>

                  </div>
                </div>

                {/* MODULE SELECTOR */}

                <div className="rounded-2xl border border-white/10 bg-[#101A2B] p-5">

                  <label
                    htmlFor="lesson-module"
                    className="mb-2 block text-sm font-medium text-slate-300"
                  >
                    Select Module
                  </label>

                  <div className="relative">
                    <select
                      id="lesson-module"
                      value={selectedModuleId ?? ""}
                      onChange={(event) => {
                        setSelectedModuleId(
                          event.target.value
                            ? Number(event.target.value)
                            : null
                        );
                        setSearch("");
                        setActionError("");
                      }}
                      className="w-full appearance-none rounded-xl border border-white/10 bg-[#080E1B] px-4 py-3 pr-10 text-sm text-white outline-none transition focus:border-cyan-500"
                    >
                      {modules.length === 0 && (
                        <option value="">No modules available</option>
                      )}

                      {modules.map((module) => (
                        <option key={module.id} value={module.id}>
                          Module {module.sequenceNumber} - {module.title}
                        </option>
                      ))}
                    </select>

                    <ChevronDown
                      size={18}
                      className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                  </div>

                  {selectedModule && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold text-white">
                          {selectedModule.title}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {selectedModule.description}
                        </p>
                      </div>

                      <span className="rounded-full border border-cyan-500/20 bg-cyan-500/10 px-3 py-2 text-xs font-semibold text-cyan-400">
                        {lessons.length} Lessons
                      </span>
                    </div>
                  )}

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

                {/* LESSON LOADING */}

                {selectedModuleId && lessonsLoading ? (
                  <div className="flex min-h-52 items-center justify-center">
                    <Loader2
                      className="animate-spin text-cyan-400"
                      size={30}
                    />
                  </div>
                ) : lessonsError ? (
                  <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-6 text-red-400">
                    Failed to load lessons:{" "}
                    {lessonsFetchError instanceof Error
                      ? lessonsFetchError.message
                      : "Unknown error"}
                  </div>
                ) : !selectedModuleId ? (
                  <div className="rounded-2xl border border-dashed border-white/10 bg-[#101A2B] p-12 text-center">
                    <Layers3
                      className="mx-auto text-slate-500"
                      size={36}
                    />
                    <h3 className="mt-4 font-semibold">
                      No modules available
                    </h3>
                    <p className="mt-2 text-sm text-slate-400">
                      Create a module before adding lessons.
                    </p>
                  </div>
                ) : filteredLessons.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-white/10 bg-[#101A2B] p-12 text-center">
                    <BookOpen
                      className="mx-auto text-slate-500"
                      size={36}
                    />
                    <h3 className="mt-4 font-semibold">
                      No lessons found
                    </h3>
                    <p className="mt-2 text-sm text-slate-400">
                      {search
                        ? "Try a different search term."
                        : "This module does not have any lessons yet."}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">

                    {filteredLessons.map((lesson) => {
                      const lessonIndex = lessons.findIndex(
                        (item) => item.id === lesson.id
                      );

                      return (
                        <article
                          key={lesson.id}
                          className="rounded-2xl border border-cyan-500/20 bg-gradient-to-br from-[#111F33] to-[#10182A] p-5 transition hover:border-violet-500/40"
                        >

                          <div className="flex flex-wrap items-center justify-between gap-4">

                            {/* LESSON INFORMATION */}

                            <div className="flex min-w-0 items-center gap-4">

                              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-violet-400">
                                {lesson.lessonType === "VIDEO" ? (
                                  <Video size={24} />
                                ) : lesson.lessonType === "PDF" ? (
                                  <FileText size={24} />
                                ) : (
                                  <BookOpen size={24} />
                                )}
                              </div>

                              <div className="min-w-0">
                                <h3 className="font-bold text-white">
                                  {lesson.title}
                                </h3>

                                <p className="mt-1 text-sm text-slate-400">
                                  {lesson.description || "No description provided."}
                                </p>

                                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-400">

                                  <span className="rounded-full bg-cyan-500/15 px-3 py-2 font-semibold text-cyan-400">
                                    {lesson.lessonType}
                                  </span>

                                  <span className="flex items-center gap-1">
                                    <Clock3 size={14} />
                                    {lesson.duration} mins
                                  </span>

                                  <span className="rounded-full bg-white/5 px-3 py-2">
                                    #{lesson.sequenceNumber}
                                  </span>

                                </div>
                              </div>
                            </div>

                            {/* ACTION BUTTONS */}

                            <div className="flex flex-wrap items-center gap-2">

                              {/* MOVE UP */}

                              <button
                                type="button"
                                onClick={() => moveLesson(lesson.id, "up")}
                                disabled={
                                  lessonIndex === 0 ||
                                  reorderLessonsMutation.isPending
                                }
                                className="rounded-lg border border-white/10 bg-white/5 p-2 text-slate-300 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30"
                                title="Move Up"
                                aria-label={`Move ${lesson.title} up`}
                              >
                                <ArrowUp size={17} />
                              </button>

                              {/* MOVE DOWN */}

                              <button
                                type="button"
                                onClick={() => moveLesson(lesson.id, "down")}
                                disabled={
                                  lessonIndex === lessons.length - 1 ||
                                  reorderLessonsMutation.isPending
                                }
                                className="rounded-lg border border-white/10 bg-white/5 p-2 text-slate-300 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30"
                                title="Move Down"
                                aria-label={`Move ${lesson.title} down`}
                              >
                                <ArrowDown size={17} />
                              </button>

                              {/* EDIT */}

                              <button
                                type="button"
                                onClick={() => openEditModal(lesson)}
                                disabled={isSaving}
                                className="rounded-lg border border-cyan-500/20 bg-cyan-500/10 p-2 text-cyan-400 transition hover:bg-cyan-500/20 disabled:opacity-50"
                                title="Edit Lesson"
                                aria-label={`Edit ${lesson.title}`}
                              >
                                <Pencil size={17} />
                              </button>

                              {/* DELETE */}

                              <button
                                type="button"
                                onClick={() => handleDeleteLesson(lesson)}
                                disabled={deleteLessonMutation.isPending}
                                className="rounded-lg border border-red-500/20 bg-red-500/10 p-2 text-red-400 transition hover:bg-red-500/20 disabled:opacity-50"
                                title="Delete Lesson"
                                aria-label={`Delete ${lesson.title}`}
                              >
                                <Trash2 size={17} />
                              </button>

                            </div>
                          </div>

                          {/* CONTENT PREVIEW */}

                          {lesson.lessonType === "TEXT" && lesson.textContent && (
                            <div className="mt-5 rounded-xl border border-white/10 bg-[#0B1423] p-4">
                              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Text Content Preview
                              </p>
                              <p className="whitespace-pre-wrap text-sm leading-6 text-slate-300">
                                {lesson.textContent}
                              </p>
                            </div>
                          )}

                          {(lesson.lessonType === "VIDEO" || lesson.lessonType === "PDF") &&
                            lesson.contentUrl && (
                              <div className="mt-5 rounded-xl border border-white/10 bg-[#0B1423] p-4">
                                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                                  Content URL
                                </p>
                                <a
                                  href={lesson.contentUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="break-all text-sm text-cyan-400 hover:underline"
                                >
                                  {lesson.contentUrl}
                                </a>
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

          {/* CREATE / EDIT LESSON MODAL */}

          {modalOpen && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm">

              <div className="my-auto w-full max-w-2xl rounded-2xl border border-white/10 bg-[#101A2B] p-6 shadow-2xl">

                {/* MODAL HEADER */}

                <div className="mb-6 flex items-center justify-between">

                  <div>
                    <h2 className="text-xl font-bold text-white">
                      {editingLesson ? "Edit Lesson" : "Create New Lesson"}
                    </h2>

                    <p className="mt-1 text-sm text-slate-400">
                      {editingLesson
                        ? "Update lesson information and content."
                        : "Add learning material to the selected module."}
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
                      Lesson Title *
                    </label>

                    <input
                      type="text"
                      maxLength={150}
                      placeholder="e.g. Introduction to CSS"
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
                      rows={2}
                      maxLength={1000}
                      placeholder="Briefly describe this lesson..."
                      {...register("description")}
                      className="w-full resize-none rounded-xl border border-white/10 bg-[#080E1B] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-500"
                    />

                    {errors.description && (
                      <p className="mt-2 text-xs text-red-400">
                        {errors.description.message}
                      </p>
                    )}
                  </div>

                  {/* LESSON TYPE */}

                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-300">
                      Lesson Type *
                    </label>

                    <div className="relative">
                      <select
                        {...register("lessonType")}
                        className="w-full appearance-none rounded-xl border border-white/10 bg-[#080E1B] px-4 py-3 pr-10 text-sm text-white outline-none transition focus:border-cyan-500"
                      >
                        <option value="TEXT">TEXT</option>
                        <option value="VIDEO">VIDEO</option>
                        <option value="PDF">PDF</option>
                      </select>

                      <ChevronDown
                        size={18}
                        className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                      />
                    </div>
                  </div>

                  {/* TEXT CONTENT */}

                  {selectedLessonType === "TEXT" && (
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-300">
                        Lesson Content *
                      </label>

                      <textarea
                        rows={6}
                        placeholder="Write the lesson content here..."
                        {...register("textContent")}
                        className="w-full resize-y rounded-xl border border-white/10 bg-[#080E1B] px-4 py-3 text-sm leading-6 text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-500"
                      />

                      {errors.textContent && (
                        <p className="mt-2 text-xs text-red-400">
                          {errors.textContent.message}
                        </p>
                      )}
                    </div>
                  )}

                  {/* CONTENT URL */}

                  {(selectedLessonType === "VIDEO" ||
                    selectedLessonType === "PDF") && (
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-300">
                        {selectedLessonType === "VIDEO"
                          ? "Video URL *"
                          : "PDF URL *"}
                      </label>

                      <input
                        type="url"
                        placeholder={
                          selectedLessonType === "VIDEO"
                            ? "https://example.com/video"
                            : "https://example.com/document.pdf"
                        }
                        {...register("contentUrl")}
                        className="w-full rounded-xl border border-white/10 bg-[#080E1B] px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-500"
                      />

                      {errors.contentUrl && (
                        <p className="mt-2 text-xs text-red-400">
                          {errors.contentUrl.message}
                        </p>
                      )}
                    </div>
                  )}

                  {/* DURATION AND SEQUENCE */}

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-300">
                        Duration (Minutes)
                      </label>

                      <input
                        type="number"
                        min="0"
                        step="1"
                        {...register("duration", {
                          valueAsNumber: true,
                        })}
                        className="w-full rounded-xl border border-white/10 bg-[#080E1B] px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-500"
                      />

                      {errors.duration && (
                        <p className="mt-2 text-xs text-red-400">
                          {errors.duration.message}
                        </p>
                      )}
                    </div>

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

                  </div>

                  {/* FORM ERROR */}

                  {formError && (
                    <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
                      {formError}
                    </div>
                  )}

                  {/* FORM ACTIONS */}

                  <div className="flex justify-end gap-3 border-t border-white/10 pt-5">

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
                        : editingLesson
                          ? "Update Lesson"
                          : "Create Lesson"}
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
