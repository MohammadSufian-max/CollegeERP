import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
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
  Pencil,
  Trash2,
  X,
  
  CheckCircle2,
  AlertCircle,
  ClipboardList,
  CircleHelp,
  GripVertical,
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

const questionSchema = z
  .object({
    questionType: z.enum(["MCQ", "TRUE_FALSE"]),
    question: z
      .string()
      .trim()
      .min(1, "Question text is required.")
      .max(2000, "Question cannot exceed 2000 characters."),
    optionA: z.string(),
    optionB: z.string(),
    optionC: z.string(),
    optionD: z.string(),
    correctAnswer: z.string().min(1, "Select the correct answer."),
    marks: z.coerce
      .number()
      .int("Marks must be a whole number.")
      .positive("Marks must be greater than 0."),
  })
  .superRefine((values, ctx) => {
    if (values.questionType === "MCQ") {
      const options = [
        ["optionA", values.optionA],
        ["optionB", values.optionB],
        ["optionC", values.optionC],
        ["optionD", values.optionD],
      ] as const;

      options.forEach(([field, value]) => {
        if (!value.trim()) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "All four options are required.",
            path: [field],
          });
        }
      });

      if (!["A", "B", "C", "D"].includes(values.correctAnswer)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Select a valid MCQ answer.",
          path: ["correctAnswer"],
        });
      }
    }

    if (
      values.questionType === "TRUE_FALSE" &&
      !["TRUE", "FALSE"].includes(values.correctAnswer)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Select True or False.",
        path: ["correctAnswer"],
      });
    }
  });

type QuestionFormValues = z.infer<typeof questionSchema>;

// --------------------------------------------------
// TYPES
// --------------------------------------------------

interface Quiz {
  id: number;
  courseId: number;
  moduleId: number | null;
  title: string;
  description: string | null;
  duration: number;
  totalMarks: number;
  passingMarks: number;
  status: "DRAFT" | "PUBLISHED";
  module?: {
    id: number;
    title: string;
  } | null;
}

interface Question {
  id: number;
  quizId: number;
  question: string;
  questionType: "MCQ" | "TRUE_FALSE";
  optionA: string | null;
  optionB: string | null;
  optionC: string | null;
  optionD: string | null;
  correctAnswer: string;
  marks: number;
  sequenceNumber: number;
  createdAt: string;
  updatedAt: string;
}

interface ApiResponse<T> {
  success: boolean;
  count?: number;
  data: T;
  message?: string;
  totalMarks?: number;
}

interface ApiErrorResponse {
  message?: string;
}

interface Lesson {
  id: number;
}

interface Module {
  id: number;
  title: string;
  sequenceNumber: number;
  lessons: Lesson[];
}

interface Course {
  id: number;
  title: string;
  courseCode: string;
  category: string;
  duration: number;
  status: string;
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

const defaultValues: QuestionFormValues = {
  questionType: "MCQ",
  question: "",
  optionA: "",
  optionB: "",
  optionC: "",
  optionD: "",
  correctAnswer: "",
  marks: 1,
};

// --------------------------------------------------
// COMPONENT
// --------------------------------------------------

export default function FacultyQuizQuestions() {
  const { courseId, quizId } = useParams<{
    courseId: string;
    quizId: string;
  }>();

  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { user, logout } = useAuthStore();

  const { isLoading: coursesLoading } = useQuery<
    ApiResponse<Course[]>
  >({
    queryKey: ["faculty", "courses"],
    queryFn: async () => {
      const response = await api.get<ApiResponse<Course[]>>("/courses");
      return response.data;
    },
  });



  const { data: modulesData, isLoading: modulesLoading } = useQuery<
    ApiResponse<Module[]>
  >({
    queryKey: ["faculty", "course-modules", courseId],
    enabled: Boolean(courseId),
    queryFn: async () => {
      const response = await api.get<ApiResponse<Module[]>>(
        `/courses/${courseId}/modules`,
      );
      return response.data;
    },
  });

  const [mobileOpen, setMobileOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [formError, setFormError] = useState("");
  const [search, setSearch] = useState("");

  // ------------------------------------------------
  // FORM
  // ------------------------------------------------

  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    formState: { errors },
  } = useForm<
    z.input<typeof questionSchema>,
    any,
    z.output<typeof questionSchema>
  >({
    resolver: zodResolver(questionSchema),
    defaultValues,
  });

  const questionType = useWatch({
    control,
    name: "questionType",
  });

  // ------------------------------------------------
  // FETCH QUIZ
  // ------------------------------------------------

  const {
    data: quizResponse,
    isLoading: quizLoading,
    isError: quizError,
    error: quizErrorMessage,
  } = useQuery<ApiResponse<Quiz>>({
    queryKey: ["faculty", "quiz-detail", quizId],
    enabled: Boolean(quizId),
    queryFn: async () => {
      const response = await api.get<ApiResponse<Quiz>>(`/quizzes/${quizId}`);
      return response.data;
    },
  });

  const quiz = quizResponse?.data;

  // ------------------------------------------------
  // FETCH QUESTIONS
  // ------------------------------------------------

  const {
    data: questionsResponse,
    isLoading: questionsLoading,
    isError: questionsError,
    error: questionsErrorMessage,
  } = useQuery<ApiResponse<Question[]>>({
    queryKey: ["faculty", "quiz-questions", quizId],
    enabled: Boolean(quizId),
    queryFn: async () => {
      const response = await api.get<ApiResponse<Question[]>>(
        `/quizzes/${quizId}/questions`,
      );
      return response.data;
    },
  });

  const questions = useMemo(
    () =>
      [...(questionsResponse?.data ?? [])].sort(
        (a, b) => a.sequenceNumber - b.sequenceNumber,
      ),
    [questionsResponse?.data],
  );

  const totalMarks = questions.reduce((total, item) => total + item.marks, 0);

  const filteredQuestions = questions.filter((item) =>
    item.question.toLowerCase().includes(search.toLowerCase()),
  );

  // ------------------------------------------------
  // REFRESH DATA
  // ------------------------------------------------

  async function refreshQuestions() {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: ["faculty", "quiz-questions", quizId],
      }),
      queryClient.invalidateQueries({
        queryKey: ["faculty", "quiz-detail", quizId],
      }),
      queryClient.invalidateQueries({
        queryKey: ["faculty", "course-quizzes", courseId],
      }),
    ]);
  }

  // ------------------------------------------------
  // CREATE QUESTION
  // ------------------------------------------------

  const createMutation = useMutation({
    mutationFn: async (values: QuestionFormValues) => {
      const payload = {
        question: values.question,
        questionType: values.questionType,
        optionA: values.questionType === "MCQ" ? values.optionA.trim() : null,
        optionB: values.questionType === "MCQ" ? values.optionB.trim() : null,
        optionC: values.questionType === "MCQ" ? values.optionC.trim() : null,
        optionD: values.questionType === "MCQ" ? values.optionD.trim() : null,
        correctAnswer: values.correctAnswer,
        marks: values.marks,
      };

      const response = await api.post(`/quizzes/${quizId}/questions`, payload);

      return response.data;
    },
    onSuccess: async () => {
      closeModal();
      await refreshQuestions();
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      setFormError(
        error.response?.data?.message || "Failed to create question.",
      );
    },
  });

  // ------------------------------------------------
  // UPDATE QUESTION
  // ------------------------------------------------

  const updateMutation = useMutation({
    mutationFn: async (values: QuestionFormValues) => {
      if (!editingQuestion) {
        throw new Error("Question not selected.");
      }

      const payload = {
        question: values.question,
        questionType: values.questionType,

        // Send empty strings to clear previous MCQ options
        // when changing the question type to TRUE_FALSE.
        optionA: values.questionType === "MCQ" ? values.optionA.trim() : "",
        optionB: values.questionType === "MCQ" ? values.optionB.trim() : "",
        optionC: values.questionType === "MCQ" ? values.optionC.trim() : "",
        optionD: values.questionType === "MCQ" ? values.optionD.trim() : "",

        correctAnswer: values.correctAnswer,
        marks: values.marks,
      };

      const response = await api.put(
        `/questions/${editingQuestion.id}`,
        payload,
      );

      return response.data;
    },
    onSuccess: async () => {
      closeModal();
      await refreshQuestions();
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      setFormError(
        error.response?.data?.message || "Failed to update question.",
      );
    },
  });

  // ------------------------------------------------
  // DELETE QUESTION
  // ------------------------------------------------

  const deleteMutation = useMutation({
    mutationFn: async (questionId: number) => {
      const response = await api.delete(`/questions/${questionId}`);
      return response.data;
    },
    onSuccess: async () => {
      await refreshQuestions();
    },
  });

  // ------------------------------------------------
  // REORDER QUESTIONS
  // ------------------------------------------------

  const reorderMutation = useMutation({
    mutationFn: async (questionIds: number[]) => {
      const response = await api.patch(`/quizzes/${quizId}/questions/reorder`, {
        questionIds,
      });

      return response.data;
    },
    onSuccess: async () => {
      await refreshQuestions();
    },
  });

  // ------------------------------------------------
  // MODAL HELPERS
  // ------------------------------------------------

  function closeModal() {
    setModalOpen(false);
    setEditingQuestion(null);
    setFormError("");
    reset(defaultValues);
  }

  function openCreateModal() {
    setEditingQuestion(null);
    setFormError("");

    reset({
      ...defaultValues,
      marks: 1,
    });

    setModalOpen(true);
  }

  function openEditModal(question: Question) {
    setEditingQuestion(question);
    setFormError("");

    reset({
      questionType: question.questionType,
      question: question.question,
      optionA: question.optionA || "",
      optionB: question.optionB || "",
      optionC: question.optionC || "",
      optionD: question.optionD || "",
      correctAnswer: question.correctAnswer,
      marks: question.marks,
    });

    setModalOpen(true);
  }

  function onSubmit(values: QuestionFormValues) {
    setFormError("");

    if (editingQuestion) {
      updateMutation.mutate(values);
    } else {
      createMutation.mutate(values);
    }
  }

  // ------------------------------------------------
  // DELETE HANDLER
  // ------------------------------------------------

  function handleDelete(question: Question) {
    const confirmed = window.confirm(
      `Delete question ${question.sequenceNumber}? This action cannot be undone.`,
    );

    if (confirmed) {
      deleteMutation.mutate(question.id);
    }
  }

  // ------------------------------------------------
  // MOVE QUESTION
  // ------------------------------------------------

  function moveQuestion(questionId: number, direction: "up" | "down") {
    const currentIndex = questions.findIndex((item) => item.id === questionId);

    const targetIndex =
      direction === "up" ? currentIndex - 1 : currentIndex + 1;

    if (
      currentIndex < 0 ||
      targetIndex < 0 ||
      targetIndex >= questions.length
    ) {
      return;
    }

    const reordered = [...questions];

    [reordered[currentIndex], reordered[targetIndex]] = [
      reordered[targetIndex],
      reordered[currentIndex],
    ];

    reorderMutation.mutate(reordered.map((item) => item.id));
  }

  // ------------------------------------------------
  // LOADING / ERROR
  // ------------------------------------------------

  const isLoading =
    coursesLoading || modulesLoading || quizLoading || questionsLoading;

  const isSaving = createMutation.isPending || updateMutation.isPending;

  const loadError = quizError || questionsError;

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
          pageTitle="Question Management"
          userName={user?.fullName || "Faculty"}
          roleLabel="Faculty"
          onMenuClick={() => setMobileOpen(true)}
        />

        <main className="space-y-7 p-5 md:p-8">
          {/* BREADCRUMB / BACK */}

          <button
            type="button"
            onClick={() => navigate(`/faculty/courses/${courseId}/modules`)}
            className="flex items-center gap-2 text-sm text-slate-400 transition hover:text-cyan-400"
          >
            <ArrowLeft size={17} />
            Back to Module Management
          </button>

          {isLoading ? (
            <div className="flex min-h-80 items-center justify-center">
              <Loader2 size={32} className="animate-spin text-cyan-400" />
            </div>
          ) : loadError ? (
            <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-6 text-red-400">
              Failed to load quiz questions:{" "}
              {(quizErrorMessage || questionsErrorMessage) instanceof Error
                ? (quizErrorMessage || questionsErrorMessage)?.message
                : "Unknown error"}
            </div>
          ) : !quiz ? (
            <div className="rounded-2xl border border-white/10 bg-[#101A2B] p-8 text-center">
              <h2 className="text-lg font-semibold">Quiz not found</h2>
              <p className="mt-2 text-sm text-slate-400">
                This quiz is not available or you do not have access.
              </p>
            </div>
          ) : (
            <>
              {/* QUIZ SUMMARY */}

              <section className="rounded-2xl border border-white/10 bg-gradient-to-br from-[#14243A] to-[#101A2B] p-5 md:p-6">
                <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
                  <div className="flex items-start gap-4">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-violet-400/20 bg-violet-400/10 text-violet-300">
                      <ClipboardList size={27} />
                    </div>

                    <div>
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full border px-3 py-1 text-xs font-medium ${
                            quiz.status === "PUBLISHED"
                              ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
                              : "border-amber-400/20 bg-amber-400/10 text-amber-300"
                          }`}
                        >
                          {quiz.status === "PUBLISHED" ? "Published" : "Draft"}
                        </span>

                        {quiz.module && (
                          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300">
                            {quiz.module.title}
                          </span>
                        )}
                      </div>

                      <h1 className="text-xl font-bold text-white md:text-2xl">
                        {quiz.title}
                      </h1>

                      <p className="mt-1 text-sm text-slate-400">
                        {quiz.description || "Manage questions for this quiz."}
                      </p>
                    </div>
                  </div>
                </div>

                {/* QUIZ STATS */}

                <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/10 pt-5 md:grid-cols-4">
                  <SummaryItem
                    icon={<Clock3 size={17} />}
                    label="Duration"
                    value={`${quiz.duration} min`}
                  />

                  <SummaryItem
                    icon={<FileText size={17} />}
                    label="Total Marks"
                    value={String(quiz.totalMarks ?? totalMarks)}
                  />

                  <SummaryItem
                    icon={<CheckCircle2 size={17} />}
                    label="Passing Marks"
                    value={String(quiz.passingMarks)}
                  />

                  <SummaryItem
                    icon={<CircleHelp size={17} />}
                    label="Total Questions"
                    value={String(questions.length)}
                  />
                </div>
              </section>

              {/* QUESTION SECTION */}

              <section className="space-y-5">
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                  <div>
                    <h2 className="text-xl font-semibold">
                      Questions ({questions.length})
                    </h2>

                    <p className="mt-1 text-sm text-slate-400">
                      Add, edit, delete and reorder quiz questions.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={openCreateModal}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 py-3 text-sm font-semibold text-[#08111F] transition hover:bg-cyan-300"
                  >
                    <Plus size={18} />
                    Add Question
                  </button>
                </div>

                {/* SEARCH */}

                {questions.length > 0 && (
                  <div className="rounded-2xl border border-white/10 bg-[#101A2B] p-4">
                    <input
                      type="text"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search questions..."
                      className="w-full rounded-xl border border-white/10 bg-[#080E1B] px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400/50"
                    />
                  </div>
                )}

                {/* EMPTY STATE */}

                {filteredQuestions.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-white/15 bg-[#101A2B] px-6 py-14 text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-400/10 text-cyan-300">
                      <CircleHelp size={27} />
                    </div>

                    <h3 className="mt-4 text-lg font-semibold">
                      {search
                        ? "No matching questions"
                        : "No questions added yet"}
                    </h3>

                    <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
                      {search
                        ? "Try another search term."
                        : "Start adding MCQ or True/False questions to this quiz."}
                    </p>

                    {!search && (
                      <button
                        type="button"
                        onClick={openCreateModal}
                        className="mt-5 inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-4 py-2.5 text-sm font-semibold text-[#08111F] hover:bg-cyan-300"
                      >
                        <Plus size={17} />
                        Add First Question
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredQuestions.map((question) => {
                      const originalIndex = questions.findIndex(
                        (item) => item.id === question.id,
                      );

                      return (
                        <article
                          key={question.id}
                          className="rounded-2xl border border-white/10 bg-[#101A2B] p-4 transition hover:border-cyan-400/25 md:p-5"
                        >
                          <div className="flex items-start gap-3">
                            {/* REORDER CONTROLS */}

                            <div className="flex shrink-0 flex-col items-center gap-1 pt-1">
                              <GripVertical
                                size={17}
                                className="text-slate-600"
                              />

                              <button
                                type="button"
                                disabled={
                                  originalIndex === 0 ||
                                  reorderMutation.isPending
                                }
                                onClick={() => moveQuestion(question.id, "up")}
                                title="Move up"
                                className="rounded-md p-1 text-slate-500 hover:bg-white/5 hover:text-cyan-300 disabled:cursor-not-allowed disabled:opacity-25"
                              >
                                <ArrowUp size={15} />
                              </button>

                              <button
                                type="button"
                                disabled={
                                  originalIndex === questions.length - 1 ||
                                  reorderMutation.isPending
                                }
                                onClick={() =>
                                  moveQuestion(question.id, "down")
                                }
                                title="Move down"
                                className="rounded-md p-1 text-slate-500 hover:bg-white/5 hover:text-cyan-300 disabled:cursor-not-allowed disabled:opacity-25"
                              >
                                <ArrowDown size={15} />
                              </button>
                            </div>

                            {/* QUESTION CONTENT */}

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="rounded-lg bg-white/5 px-2.5 py-1 text-xs font-semibold text-slate-300">
                                  Q{question.sequenceNumber}
                                </span>

                                <span
                                  className={`rounded-full px-3 py-1 text-[10px] font-semibold ${
                                    question.questionType === "MCQ"
                                      ? "bg-violet-400/10 text-violet-300"
                                      : "bg-cyan-400/10 text-cyan-300"
                                  }`}
                                >
                                  {question.questionType === "MCQ"
                                    ? "MCQ"
                                    : "TRUE / FALSE"}
                                </span>
                              </div>

                              <h3 className="mt-3 break-words text-sm font-medium leading-6 text-white md:text-base">
                                {question.question}
                              </h3>

                              {/* OPTIONS */}

                              {question.questionType === "MCQ" ? (
                                <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                                  {(
                                    [
                                      ["A", question.optionA],
                                      ["B", question.optionB],
                                      ["C", question.optionC],
                                      ["D", question.optionD],
                                    ] as const
                                  ).map(([letter, option]) => (
                                    <div
                                      key={letter}
                                      className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
                                        question.correctAnswer === letter
                                          ? "border-emerald-400/25 bg-emerald-400/5 text-emerald-300"
                                          : "border-white/5 bg-[#080E1B]/60 text-slate-400"
                                      }`}
                                    >
                                      <span className="font-semibold">
                                        {letter}.
                                      </span>
                                      <span className="break-words">
                                        {option || "-"}
                                      </span>

                                      {question.correctAnswer === letter && (
                                        <CheckCircle2
                                          size={14}
                                          className="ml-auto shrink-0"
                                        />
                                      )}
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <div className="mt-3 flex flex-wrap gap-2">
                                  <span className="rounded-lg border border-white/10 bg-[#080E1B] px-3 py-2 text-xs text-slate-400">
                                    True
                                  </span>
                                  <span className="rounded-lg border border-white/10 bg-[#080E1B] px-3 py-2 text-xs text-slate-400">
                                    False
                                  </span>
                                </div>
                              )}

                              <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                                <span className="font-semibold text-cyan-300">
                                  {question.marks}{" "}
                                  {question.marks === 1 ? "mark" : "marks"}
                                </span>

                                <span className="h-1 w-1 rounded-full bg-slate-600" />

                                <span>
                                  Correct answer:{" "}
                                  <span className="font-medium text-emerald-300">
                                    {question.questionType === "MCQ"
                                      ? question.correctAnswer
                                      : question.correctAnswer === "TRUE"
                                        ? "True"
                                        : "False"}
                                  </span>
                                </span>
                              </div>
                            </div>

                            {/* ACTIONS */}

                            <div className="flex shrink-0 items-start gap-1">
                              <button
                                type="button"
                                onClick={() => openEditModal(question)}
                                title="Edit question"
                                className="rounded-lg border border-white/10 p-2 text-slate-400 transition hover:border-cyan-400/30 hover:text-cyan-300"
                              >
                                <Pencil size={16} />
                              </button>

                              <button
                                type="button"
                                disabled={deleteMutation.isPending}
                                onClick={() => handleDelete(question)}
                                title="Delete question"
                                className="rounded-lg border border-white/10 p-2 text-slate-400 transition hover:border-red-400/30 hover:text-red-400"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          )}
        </main>
      </div>

      {/* CREATE / EDIT QUESTION MODAL */}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-2xl rounded-2xl border border-white/10 bg-[#101A2B] shadow-2xl shadow-black/50">
            {/* MODAL HEADER */}

            <div className="flex items-center justify-between border-b border-white/10 p-5">
              <div>
                <h2 className="text-lg font-semibold text-white">
                  {editingQuestion ? "Edit Question" : "Add Question"}
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Configure question type, options and correct answer.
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

            <form
              onSubmit={handleSubmit(onSubmit)}
              className="max-h-[75vh] space-y-5 overflow-y-auto p-5"
            >
              {/* QUESTION TYPE */}

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Question Type <span className="text-red-400">*</span>
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setValue("questionType", "MCQ");
                      setValue("correctAnswer", "");
                    }}
                    className={`rounded-xl border px-4 py-3 text-sm font-medium transition ${
                      questionType === "MCQ"
                        ? "border-cyan-400 bg-cyan-400/10 text-cyan-300"
                        : "border-white/10 bg-[#080E1B] text-slate-400 hover:border-white/20"
                    }`}
                  >
                    Multiple Choice
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setValue("questionType", "TRUE_FALSE");
                      setValue("correctAnswer", "");
                    }}
                    className={`rounded-xl border px-4 py-3 text-sm font-medium transition ${
                      questionType === "TRUE_FALSE"
                        ? "border-cyan-400 bg-cyan-400/10 text-cyan-300"
                        : "border-white/10 bg-[#080E1B] text-slate-400 hover:border-white/20"
                    }`}
                  >
                    True / False
                  </button>
                </div>

                <input type="hidden" {...register("questionType")} />
              </div>

              {/* QUESTION TEXT */}

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Question <span className="text-red-400">*</span>
                </label>

                <textarea
                  {...register("question")}
                  rows={3}
                  placeholder="Enter your question..."
                  className="w-full resize-none rounded-xl border border-white/10 bg-[#080E1B] px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400/50"
                />

                {errors.question && (
                  <p className="mt-1 text-xs text-red-400">
                    {errors.question.message}
                  </p>
                )}
              </div>

              {/* MCQ OPTIONS */}

              {questionType === "MCQ" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium text-slate-300">
                      Answer Options
                    </label>
                    <span className="text-xs text-slate-500">
                      All four options required
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {(
                      [
                        ["A", "optionA"],
                        ["B", "optionB"],
                        ["C", "optionC"],
                        ["D", "optionD"],
                      ] as const
                    ).map(([letter, field]) => (
                      <div key={field}>
                        <label className="mb-2 block text-xs font-medium text-slate-400">
                          Option {letter}{" "}
                          <span className="text-red-400">*</span>
                        </label>

                        <input
                          {...register(field)}
                          placeholder={`Enter option ${letter}...`}
                          className="w-full rounded-xl border border-white/10 bg-[#080E1B] px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400/50"
                        />

                        {errors[field] && (
                          <p className="mt-1 text-xs text-red-400">
                            {errors[field]?.message}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* CORRECT ANSWER + MARKS */}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-300">
                    Correct Answer <span className="text-red-400">*</span>
                  </label>

                  <select
                    {...register("correctAnswer")}
                    className="w-full rounded-xl border border-white/10 bg-[#080E1B] px-4 py-3 text-sm text-slate-300 outline-none focus:border-cyan-400/50"
                  >
                    <option value="">Select correct answer</option>

                    {questionType === "MCQ" ? (
                      <>
                        <option value="A">Option A</option>
                        <option value="B">Option B</option>
                        <option value="C">Option C</option>
                        <option value="D">Option D</option>
                      </>
                    ) : (
                      <>
                        <option value="TRUE">True</option>
                        <option value="FALSE">False</option>
                      </>
                    )}
                  </select>

                  {errors.correctAnswer && (
                    <p className="mt-1 text-xs text-red-400">
                      {errors.correctAnswer.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-300">
                    Marks <span className="text-red-400">*</span>
                  </label>

                  <input
                    type="number"
                    min="1"
                    step="1"
                    {...register("marks")}
                    className="w-full rounded-xl border border-white/10 bg-[#080E1B] px-4 py-3 text-sm text-white outline-none focus:border-cyan-400/50"
                  />

                  {errors.marks && (
                    <p className="mt-1 text-xs text-red-400">
                      {errors.marks.message}
                    </p>
                  )}
                </div>
              </div>

              {/* ERROR */}

              {formError && (
                <div className="flex items-start gap-2 rounded-lg border border-red-400/20 bg-red-400/5 p-3 text-sm text-red-300">
                  <AlertCircle size={17} className="mt-0.5 shrink-0" />
                  {formError}
                </div>
              )}

              {/* FOOTER */}

              <div className="flex flex-col-reverse gap-3 border-t border-white/10 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-xl border border-white/10 px-5 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/5"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-400 px-6 py-3 text-sm font-semibold text-[#08111F] transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSaving && <Loader2 size={16} className="animate-spin" />}

                  {editingQuestion ? "Save Changes" : "Add Question"}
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
// SUMMARY ITEM
// --------------------------------------------------

function SummaryItem({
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
      <div className="flex items-center gap-2 text-slate-500">
        {icon}
        <span className="text-xs">{label}</span>
      </div>

      <p className="mt-2 text-lg font-semibold text-white">{value}</p>
    </div>
  );
}
