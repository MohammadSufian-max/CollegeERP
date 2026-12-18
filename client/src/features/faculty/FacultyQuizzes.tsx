
import { useMemo, useState } from "react";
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
  Clock3,
  FileText,
  GraduationCap,
  Loader2,
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  CircleHelp,
  X,
  CheckCircle2,
  AlertCircle,
  Layers3,
  ClipboardList,
} from "lucide-react";

import DashboardSidebar from "@/components/layouts/DashboardSidebar";
import DashboardHeader from "@/components/layouts/DashboardHeader";
import type { DashboardNavItem } from "@/components/layouts/DashboardSidebar";
import api from "@/api/axios";
import { useAuthStore } from "@/stores/authStore";

// --------------------------------------------------
// VALIDATION
// --------------------------------------------------

const quizSchema = z.object({
  title: z.string().trim().min(1, "Quiz title is required.").max(150),
  description: z.string().max(1000, "Description cannot exceed 1000 characters."),
  moduleId: z.string(),
  duration: z.coerce.number().int().positive("Duration must be greater than 0."),
  passingMarks: z.coerce.number().int().min(0, "Passing marks cannot be negative."),
});

type QuizFormValues = z.infer<typeof quizSchema>;

// --------------------------------------------------
// TYPES
// --------------------------------------------------

interface Course {
  id: number;
  title: string;
  courseCode: string;
  description: string;
  category: string;
  duration: number;
  status: string;
}

interface Module {
  id: number;
  title: string;
  sequenceNumber: number;
}

interface Quiz {
  id: number;
  courseId: number;
  moduleId: number | null;
  title: string;
  description: string;
  duration: number;
  totalMarks: number;
  passingMarks: number;
  status: "DRAFT" | "PUBLISHED";
  module?: Module | null;
  questions?: Question[];
  createdAt: string;
  updatedAt: string;
}

interface Question {
  id: number;
  marks: number;
}

interface ApiResponse<T> {
  success: boolean;
  count?: number;
  data: T;
  message?: string;
}

interface ApiErrorResponse {
  message?: string;
}

// --------------------------------------------------
// NAVIGATION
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

export default function FacultyQuizzes() {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { user, logout } = useAuthStore();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [moduleFilter, setModuleFilter] = useState("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingQuiz, setEditingQuiz] = useState<Quiz | null>(null);
  const [formError, setFormError] = useState("");

const {
  register,
  handleSubmit,
  reset,
  formState: { errors },
} = useForm<
  z.input<typeof quizSchema>,
  any,
  z.output<typeof quizSchema>
>({
  resolver: zodResolver(quizSchema),
  defaultValues: {
    title: "",
    description: "",
    moduleId: "",
    duration: 30,
    passingMarks: 0,
  },
});

  // ------------------------------------------------
  // FETCH COURSE
  // ------------------------------------------------

  const { data: coursesData, isLoading: coursesLoading } =
    useQuery<ApiResponse<Course[]>>({
      queryKey: ["faculty", "courses"],
      queryFn: async () => {
        const response = await api.get<ApiResponse<Course[]>>("/courses");
        return response.data;
      },
    });

  const course = coursesData?.data?.find(
    (item) => item.id === Number(courseId)
  );

  // ------------------------------------------------
  // FETCH MODULES
  // ------------------------------------------------

  const { data: modulesData, isLoading: modulesLoading } =
    useQuery<ApiResponse<Module[]>>({
      queryKey: ["faculty", "course-modules", courseId],
      enabled: Boolean(courseId),
      queryFn: async () => {
        const response = await api.get<ApiResponse<Module[]>>(
          `/courses/${courseId}/modules`
        );
        return response.data;
      },
    });

  const modules = modulesData?.data ?? [];

  // ------------------------------------------------
  // FETCH QUIZZES
  // ------------------------------------------------

  const {
    data: quizzesData,
    isLoading: quizzesLoading,
    isError,
    error,
  } = useQuery<ApiResponse<Quiz[]>>({
    queryKey: ["faculty", "course-quizzes", courseId],
    enabled: Boolean(courseId),
    queryFn: async () => {
      const response = await api.get<ApiResponse<Quiz[]>>(
        `/courses/${courseId}/quizzes`
      );
      return response.data;
    },
  });

  const quizzes = quizzesData?.data ?? [];

  // ------------------------------------------------
  // CREATE QUIZ
  // ------------------------------------------------

  const createMutation = useMutation({
    mutationFn: async (values: QuizFormValues) => {
      const payload = {
        title: values.title,
        description: values.description,
        duration: values.duration,
        passingMarks: values.passingMarks,
        moduleId: values.moduleId ? Number(values.moduleId) : null,
      };

      const response = await api.post(
        `/courses/${courseId}/quizzes`,
        payload
      );

      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["faculty", "course-quizzes", courseId],
      });
      closeModal();
    },
    onError: (err: AxiosError<ApiErrorResponse>) => {
      setFormError(
        err.response?.data?.message || "Failed to create quiz."
      );
    },
  });

  // ------------------------------------------------
  // UPDATE QUIZ
  // ------------------------------------------------

  const updateMutation = useMutation({
    mutationFn: async (values: QuizFormValues) => {
      if (!editingQuiz) throw new Error("Quiz not selected.");

      const payload = {
        title: values.title,
        description: values.description,
        duration: values.duration,
        passingMarks: values.passingMarks,
        moduleId: values.moduleId ? Number(values.moduleId) : null,
      };

      const response = await api.put(
        `/quizzes/${editingQuiz.id}`,
        payload
      );

      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["faculty", "course-quizzes", courseId],
      });
      closeModal();
    },
    onError: (err: AxiosError<ApiErrorResponse>) => {
      setFormError(
        err.response?.data?.message || "Failed to update quiz."
      );
    },
  });

  // ------------------------------------------------
  // DELETE QUIZ
  // ------------------------------------------------

  const deleteMutation = useMutation({
    mutationFn: async (quizId: number) => {
      const response = await api.delete(`/quizzes/${quizId}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["faculty", "course-quizzes", courseId],
      });
    },
  });

  // ------------------------------------------------
  // PUBLISH / UNPUBLISH
  // ------------------------------------------------

  const statusMutation = useMutation({
    mutationFn: async ({
      quizId,
      status,
    }: {
      quizId: number;
      status: "DRAFT" | "PUBLISHED";
    }) => {
      const response = await api.patch(`/quizzes/${quizId}/status`, {
        status,
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["faculty", "course-quizzes", courseId],
      });
    },
  });

  // ------------------------------------------------
  // HELPERS
  // ------------------------------------------------

  function closeModal() {
    setModalOpen(false);
    setEditingQuiz(null);
    setFormError("");
    reset({
      title: "",
      description: "",
      moduleId: "",
      duration: 30,
      passingMarks: 0,
    });
  }

  function openCreateModal() {
    setEditingQuiz(null);
    setFormError("");
    reset({
      title: "",
      description: "",
      moduleId: "",
      duration: 30,
      passingMarks: 0,
    });
    setModalOpen(true);
  }

  function openEditModal(quiz: Quiz) {
    setEditingQuiz(quiz);
    setFormError("");
    reset({
      title: quiz.title,
      description: quiz.description || "",
      moduleId: quiz.moduleId ? String(quiz.moduleId) : "",
      duration: quiz.duration,
      passingMarks: quiz.passingMarks,
    });
    setModalOpen(true);
  }

  function onSubmit(values: QuizFormValues) {
    setFormError("");

    if (editingQuiz) {
      updateMutation.mutate(values);
    } else {
      createMutation.mutate(values);
    }
  }

  function handleDelete(quiz: Quiz) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${quiz.title}"? This action cannot be undone.`
    );

    if (confirmed) {
      deleteMutation.mutate(quiz.id);
    }
  }

  function handleStatusChange(quiz: Quiz) {
    const nextStatus =
      quiz.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";

    const message =
      nextStatus === "PUBLISHED"
        ? "Publish this quiz? Make sure it has at least one question and valid passing marks."
        : "Unpublish this quiz?";

    if (!window.confirm(message)) return;

    statusMutation.mutate({
      quizId: quiz.id,
      status: nextStatus,
    });
  }

  // ------------------------------------------------
  // FILTERING
  // ------------------------------------------------

  const filteredQuizzes = useMemo(() => {
    return quizzes.filter((quiz) => {
      const matchesSearch = quiz.title
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesModule =
        moduleFilter === "ALL" ||
        (moduleFilter === "UNASSIGNED"
          ? !quiz.moduleId
          : quiz.moduleId === Number(moduleFilter));

      return matchesSearch && matchesModule;
    });
  }, [quizzes, search, moduleFilter]);

  const publishedCount = quizzes.filter(
    (quiz) => quiz.status === "PUBLISHED"
  ).length;

  const draftCount = quizzes.filter(
    (quiz) => quiz.status === "DRAFT"
  ).length;

  const totalQuestions = quizzes.reduce(
    (total, quiz) => total + (quiz.questions?.length ?? 0),
    0
  );

  const isLoading =
    coursesLoading || modulesLoading || quizzesLoading;

  const isSaving =
    createMutation.isPending || updateMutation.isPending;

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
          pageTitle="Quiz Management"
          userName={user?.fullName || "Faculty"}
          roleLabel="Faculty"
          onMenuClick={() => setMobileOpen(true)}
        />

        <main className="space-y-7 p-5 md:p-8">
          {/* BACK BUTTON */}

          <button
            type="button"
            onClick={() =>
              navigate(`/faculty/courses/${courseId}/modules`)
            }
            className="flex items-center gap-2 text-sm text-slate-400 transition hover:text-cyan-400"
          >
            <ArrowLeft size={17} />
            Back to Modules
          </button>

          {isLoading ? (
            <div className="flex min-h-80 items-center justify-center">
              <Loader2
                size={32}
                className="animate-spin text-cyan-400"
              />
            </div>
          ) : isError ? (
            <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-6 text-red-400">
              Failed to load quizzes:{" "}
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

              <section className="rounded-2xl border border-white/10 bg-gradient-to-br from-[#14243A] to-[#101A2B] p-6">
                <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
                  <div>
                    <div className="mb-3 flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-xs font-medium text-cyan-300">
                        {course.courseCode}
                      </span>
                      <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300">
                        {course.category}
                      </span>
                    </div>

                    <h1 className="text-2xl font-bold text-white">
                      {course.title}
                    </h1>

                    <p className="mt-2 max-w-2xl text-sm text-slate-400">
                      Manage quizzes, assessments and questions for this course.
                    </p>
                  </div>

                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-400/20 bg-cyan-400/10 text-cyan-300">
                    <ClipboardList size={27} />
                  </div>
                </div>

                {/* TABS */}

                <div className="mt-7 flex flex-wrap gap-2 border-t border-white/10 pt-4">
                  <button
                    type="button"
                    onClick={() =>
                      navigate(`/faculty/courses/${courseId}/modules`)
                    }
                    className="rounded-lg px-4 py-2 text-sm text-slate-400 transition hover:bg-white/5 hover:text-white"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Layers3 size={16} />
                      Modules
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      navigate(`/faculty/courses/${courseId}/lessons`)
                    }
                    className="rounded-lg px-4 py-2 text-sm text-slate-400 transition hover:bg-white/5 hover:text-white"
                  >
                    <span className="inline-flex items-center gap-2">
                      <BookOpen size={16} />
                      Lessons
                    </span>
                  </button>

                  <button
                    type="button"
                    className="rounded-lg border border-cyan-400/20 bg-cyan-400/10 px-4 py-2 text-sm font-medium text-cyan-300"
                  >
                    <span className="inline-flex items-center gap-2">
                      <ClipboardList size={16} />
                      Quizzes
                    </span>
                  </button>
                </div>
              </section>

              {/* STATISTICS */}

              <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  title="Total Quizzes"
                  value={quizzes.length}
                  icon={<ClipboardList size={20} />}
                  color="cyan"
                />
                <StatCard
                  title="Published"
                  value={publishedCount}
                  icon={<CheckCircle2 size={20} />}
                  color="emerald"
                />
                <StatCard
                  title="Drafts"
                  value={draftCount}
                  icon={<FileText size={20} />}
                  color="violet"
                />
                <StatCard
                  title="Total Questions"
                  value={totalQuestions}
                  icon={<CircleHelp size={20} />}
                  color="amber"
                />
              </section>

              {/* QUIZ LIST */}

              <section className="space-y-5">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <h2 className="text-xl font-semibold">
                      Course Quizzes
                    </h2>
                    <p className="mt-1 text-sm text-slate-400">
                      Create and manage assessments for your students.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={openCreateModal}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 py-3 text-sm font-semibold text-[#08111F] transition hover:bg-cyan-300"
                  >
                    <Plus size={18} />
                    Create Quiz
                  </button>
                </div>

                {/* SEARCH + FILTER */}

                <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#101A2B] p-4 md:flex-row">
                  <div className="relative flex-1">
                    <Search
                      size={18}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                    />
                    <input
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search quizzes..."
                      className="w-full rounded-xl border border-white/10 bg-[#080E1B] py-3 pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400/50"
                    />
                  </div>

                  <select
                    value={moduleFilter}
                    onChange={(event) => setModuleFilter(event.target.value)}
                    className="rounded-xl border border-white/10 bg-[#080E1B] px-4 py-3 text-sm text-slate-300 outline-none focus:border-cyan-400/50"
                  >
                    <option value="ALL">All Modules</option>
                    <option value="UNASSIGNED">Unassigned</option>
                    {modules.map((module) => (
                      <option key={module.id} value={module.id}>
                        {module.title}
                      </option>
                    ))}
                  </select>
                </div>

                {/* QUIZ CARDS */}

                {filteredQuizzes.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-white/15 bg-[#101A2B] px-6 py-14 text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-400/10 text-cyan-300">
                      <ClipboardList size={26} />
                    </div>

                    <h3 className="mt-4 text-lg font-semibold">
                      {search || moduleFilter !== "ALL"
                        ? "No matching quizzes"
                        : "No quizzes created yet"}
                    </h3>

                    <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
                      {search || moduleFilter !== "ALL"
                        ? "Try changing your search or module filter."
                        : "Create your first quiz to start assessing student learning."}
                    </p>

                    {!search && moduleFilter === "ALL" && (
                      <button
                        type="button"
                        onClick={openCreateModal}
                        className="mt-5 inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-4 py-2.5 text-sm font-semibold text-[#08111F] hover:bg-cyan-300"
                      >
                        <Plus size={17} />
                        Create First Quiz
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                    {filteredQuizzes.map((quiz) => (
                      <article
                        key={quiz.id}
                        className="rounded-2xl border border-white/10 bg-[#101A2B] p-5 transition hover:border-cyan-400/30"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-start gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-violet-400/20 bg-violet-400/10 text-violet-300">
                              <ClipboardList size={21} />
                            </div>

                            <div className="min-w-0">
                              <h3 className="truncate font-semibold text-white">
                                {quiz.title}
                              </h3>
                              <p className="mt-1 text-xs text-slate-500">
                                {quiz.module?.title || "Unassigned module"}
                              </p>
                            </div>
                          </div>

                          <span
                            className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium ${
                              quiz.status === "PUBLISHED"
                                ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
                                : "border-amber-400/20 bg-amber-400/10 text-amber-300"
                            }`}
                          >
                            {quiz.status === "PUBLISHED" ? "Published" : "Draft"}
                          </span>
                        </div>

                        <p className="mt-4 line-clamp-2 min-h-10 text-sm text-slate-400">
                          {quiz.description || "No description provided."}
                        </p>

                        {/* QUIZ DETAILS */}

                        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                          <InfoItem
                            icon={<Clock3 size={15} />}
                            label="Duration"
                            value={`${quiz.duration} min`}
                          />
                          <InfoItem
                            icon={<FileText size={15} />}
                            label="Total Marks"
                            value={String(quiz.totalMarks ?? 0)}
                          />
                          <InfoItem
                            icon={<CheckCircle2 size={15} />}
                            label="Passing"
                            value={String(quiz.passingMarks)}
                          />
                          <InfoItem
                            icon={<CircleHelp size={15} />}
                            label="Questions"
                            value={String(quiz.questions?.length ?? 0)}
                          />
                        </div>

                        {/* ACTIONS */}

                        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
                          <button
                            type="button"
                            onClick={() =>
                              navigate(
                                `/faculty/courses/${courseId}/quizzes/${quiz.id}/questions`
                              )
                            }
                            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-cyan-400/10 px-3 py-2.5 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-400/20"
                          >
                            <Eye size={15} />
                            Manage Questions
                          </button>

                          <button
                            type="button"
                            onClick={() => openEditModal(quiz)}
                            title="Edit quiz"
                            className="rounded-lg border border-white/10 p-2.5 text-slate-400 transition hover:border-cyan-400/30 hover:text-cyan-300"
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            type="button"
                            disabled={statusMutation.isPending}
                            onClick={() => handleStatusChange(quiz)}
                            title={
                              quiz.status === "PUBLISHED"
                                ? "Unpublish quiz"
                                : "Publish quiz"
                            }
                            className="rounded-lg border border-white/10 px-3 py-2.5 text-xs font-medium text-slate-300 transition hover:border-emerald-400/30 hover:text-emerald-300 disabled:opacity-50"
                          >
                            {quiz.status === "PUBLISHED"
                              ? "Unpublish"
                              : "Publish"}
                          </button>

                          <button
                            type="button"
                            disabled={deleteMutation.isPending}
                            onClick={() => handleDelete(quiz)}
                            title="Delete quiz"
                            className="rounded-lg border border-white/10 p-2.5 text-slate-400 transition hover:border-red-400/30 hover:text-red-400"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </main>
      </div>

      {/* CREATE / EDIT MODAL */}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-xl rounded-2xl border border-white/10 bg-[#101A2B] shadow-2xl shadow-black/40">
            <div className="flex items-center justify-between border-b border-white/10 p-5">
              <div>
                <h2 className="text-lg font-semibold">
                  {editingQuiz ? "Edit Quiz" : "Create New Quiz"}
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Configure the quiz details and assessment settings.
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 p-5">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Quiz Title <span className="text-red-400">*</span>
                </label>
                <input
                  {...register("title")}
                  placeholder="e.g. Module 1 Assessment"
                  className="w-full rounded-xl border border-white/10 bg-[#080E1B] px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400/50"
                />
                {errors.title && (
                  <p className="mt-1 text-xs text-red-400">
                    {errors.title.message}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Description
                </label>
                <textarea
                  {...register("description")}
                  rows={3}
                  placeholder="Add instructions or details about this quiz..."
                  className="w-full resize-none rounded-xl border border-white/10 bg-[#080E1B] px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400/50"
                />
                {errors.description && (
                  <p className="mt-1 text-xs text-red-400">
                    {errors.description.message}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Assign Module
                </label>
                <select
                  {...register("moduleId")}
                  className="w-full rounded-xl border border-white/10 bg-[#080E1B] px-4 py-3 text-sm text-slate-300 outline-none focus:border-cyan-400/50"
                >
                  <option value="">No module assigned</option>
                  {modules.map((module) => (
                    <option key={module.id} value={module.id}>
                      {module.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-300">
                    Duration (minutes) <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    {...register("duration")}
                    className="w-full rounded-xl border border-white/10 bg-[#080E1B] px-4 py-3 text-sm text-white outline-none focus:border-cyan-400/50"
                  />
                  {errors.duration && (
                    <p className="mt-1 text-xs text-red-400">
                      {errors.duration.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-300">
                    Passing Marks <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    {...register("passingMarks")}
                    className="w-full rounded-xl border border-white/10 bg-[#080E1B] px-4 py-3 text-sm text-white outline-none focus:border-cyan-400/50"
                  />
                  {errors.passingMarks && (
                    <p className="mt-1 text-xs text-red-400">
                      {errors.passingMarks.message}
                    </p>
                  )}
                </div>
              </div>

            

              {formError && (
                <div className="flex items-start gap-2 rounded-lg border border-red-400/20 bg-red-400/5 p-3 text-sm text-red-300">
                  <AlertCircle size={17} className="mt-0.5 shrink-0" />
                  {formError}
                </div>
              )}

              <div className="flex flex-col-reverse gap-3 border-t border-white/10 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-xl border border-white/10 px-5 py-3 text-sm font-medium text-slate-300 hover:bg-white/5"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-400 px-6 py-3 text-sm font-semibold text-[#08111F] transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSaving && (
                    <Loader2 size={16} className="animate-spin" />
                  )}
                  {editingQuiz ? "Save Changes" : "Create Quiz"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// --------------------------------------------------
// SMALL COMPONENTS
// --------------------------------------------------

function StatCard({
  title,
  value,
  icon,
  color,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  color: "cyan" | "emerald" | "violet" | "amber";
}) {
  const styles = {
    cyan: "border-cyan-400/15 bg-cyan-400/10 text-cyan-300",
    emerald: "border-emerald-400/15 bg-emerald-400/10 text-emerald-300",
    violet: "border-violet-400/15 bg-violet-400/10 text-violet-300",
    amber: "border-amber-400/15 bg-amber-400/10 text-amber-300",
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-[#101A2B] p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">{title}</p>
        <div className={`rounded-xl border p-2.5 ${styles[color]}`}>
          {icon}
        </div>
      </div>
      <p className="mt-4 text-2xl font-bold text-white">{value}</p>
    </div>
  );
}

function InfoItem({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-white/5 bg-[#080E1B]/70 p-3">
      <div className="flex items-center gap-1.5 text-slate-500">
        {icon}
        <span className="text-[11px]">{label}</span>
      </div>
      <p className="mt-1.5 text-sm font-semibold text-slate-200">
        {value}
      </p>
    </div>
  );
}
