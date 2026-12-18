
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock3,
  Loader2,
  Send,
  ShieldCheck,
  AlertCircle,
  BookmarkCheck,
} from "lucide-react";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";

import DashboardSidebar from "@/components/layouts/DashboardSidebar";
import DashboardHeader from "@/components/layouts/DashboardHeader";
import type { DashboardNavItem } from "@/components/layouts/DashboardSidebar";

import { useAuthStore } from "@/stores/authStore";

import {
  getStudentQuizById,
  startQuizAttempt,
  saveQuizAnswers,
  submitQuizAttempt,
  type QuizAnswer,
  type QuizAttempt,
  type StudentQuizDetails,
} from "@/api/quizApi";

import {
  LayoutDashboard,
  BookMarked,
  ClipboardList,
} from "lucide-react";

const navigation: DashboardNavItem[] = [
  { label: "Overview", icon: LayoutDashboard, path: "/student" },
  { label: "My Courses", icon: BookMarked, path: "/student/courses" },
  { label: "My Quizzes", icon: ClipboardList, path: "/student/quizzes" },
];

export default function QuizAttemptPage() {
  const { quizId } = useParams<{ quizId: string }>();
  const navigate = useNavigate();

  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [attempt, setAttempt] = useState<QuizAttempt | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [pageError, setPageError] = useState("");

  const submittingRef = useRef(false);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const {
    data: quiz,
    isLoading,
    isError,
  } = useQuery<StudentQuizDetails>({
    queryKey: ["student", "quiz-detail", quizId],
    queryFn: () => getStudentQuizById(Number(quizId)),
    enabled: Boolean(quizId && Number.isInteger(Number(quizId))),
  });

  const startMutation = useMutation({
    mutationFn: () => startQuizAttempt(Number(quizId)),
    onSuccess: (data) => {
      setAttempt(data);
      setPageError("");
    },
    onError: (error: any) => {
      setPageError(
        error.response?.data?.message || "Unable to start this quiz."
      );
    },
  });

  const saveMutation = useMutation({
    mutationFn: ({
      attemptId,
      answers,
    }: {
      attemptId: number;
      answers: QuizAnswer[];
    }) => saveQuizAnswers(attemptId, answers),
  });

  const submitMutation = useMutation({
    mutationFn: (attemptId: number) => submitQuizAttempt(attemptId),
    onSuccess: (result) => {
      navigate(`/student/attempts/${result.attemptId}/result`, {
        replace: true,
      });
    },
    onError: (error: any) => {
      submittingRef.current = false;
      setPageError(
        error.response?.data?.message || "Unable to submit your quiz."
      );
    },
  });

  const questions = useMemo(
    () =>
      [...(quiz?.questions ?? [])].sort(
        (a, b) => a.sequenceNumber - b.sequenceNumber
      ),
    [quiz?.questions]
  );

  const answeredCount = Object.keys(answers).length;
  const activeQuestion = questions[currentQuestion];

  const formattedTime = useMemo(() => {
    if (remainingSeconds === null) return "--:--";

    const minutes = Math.floor(remainingSeconds / 60);
    const seconds = remainingSeconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }, [remainingSeconds]);

  // Calculate time from backend expiry timestamp.
  useEffect(() => {
    if (!attempt?.expiresAt) return;

    const updateTimer = () => {
      const expiry = new Date(attempt.expiresAt).getTime();
      const remaining = Math.max(
        0,
        Math.floor((expiry - Date.now()) / 1000)
      );

      setRemainingSeconds(remaining);
    };

    updateTimer();

    const interval = window.setInterval(updateTimer, 1000);

    return () => window.clearInterval(interval);
  }, [attempt?.expiresAt]);

  const submitAttempt = useCallback(async () => {
    if (!attempt || submittingRef.current) return;

    submittingRef.current = true;
    setPageError("");

    try {
      const answerPayload: QuizAnswer[] = Object.entries(answers).map(
        ([questionId, selectedAnswer]) => ({
          questionId: Number(questionId),
          selectedAnswer,
        })
      );

      // Save all selected answers before submitting.
      if (answerPayload.length > 0) {
        await saveMutation.mutateAsync({
          attemptId: attempt.attemptId,
          answers: answerPayload,
        });
      }

      await submitMutation.mutateAsync(attempt.attemptId);
    } catch (error: any) {
      submittingRef.current = false;
      setPageError(
        error.response?.data?.message ||
          "Something went wrong while submitting."
      );
    }
  }, [attempt, answers, saveMutation, submitMutation]);

  // Automatically submit when time expires.
  useEffect(() => {
    if (remainingSeconds === 0 && attempt && !submittingRef.current) {
      void submitAttempt();
    }
  }, [remainingSeconds, attempt, submitAttempt]);

  const selectAnswer = (questionId: number, answer: string) => {
    setAnswers((previous) => ({
      ...previous,
      [questionId]: answer,
    }));
  };

  const handleSaveAnswers = async () => {
    if (!attempt) return;

    const answerPayload: QuizAnswer[] = Object.entries(answers).map(
      ([questionId, selectedAnswer]) => ({
        questionId: Number(questionId),
        selectedAnswer,
      })
    );

    try {
      await saveMutation.mutateAsync({
        attemptId: attempt.attemptId,
        answers: answerPayload,
      });

      setPageError("");
    } catch (error: any) {
      setPageError(
        error.response?.data?.message || "Unable to save your answers."
      );
    }
  };

  if (!quizId || !Number.isInteger(Number(quizId))) {
    return (
      <div className="min-h-screen bg-[#080E1B] p-10 text-center text-white">
        Invalid quiz ID.
        <button
          onClick={() => navigate("/student/quizzes")}
          className="mt-4 block mx-auto text-cyan-300"
        >
          Back to quizzes
        </button>
      </div>
    );
  }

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
            pageTitle="Quiz Attempt"
            userName={user?.fullName ?? "Student"}
            roleLabel="Student"
            onMenuClick={() => setMobileOpen(true)}
          />

          <div className="mx-auto max-w-6xl space-y-6 p-5 sm:p-8">

            {isLoading ? (
              <div className="flex justify-center rounded-2xl border border-white/10 bg-[#101A2B] p-16">
                <Loader2 className="animate-spin text-cyan-400" size={30} />
              </div>
            ) : isError || !quiz ? (
              <div className="rounded-2xl border border-red-400/20 bg-red-400/5 p-10 text-center">
                <AlertCircle className="mx-auto text-red-300" size={35} />
                <p className="mt-4 font-semibold text-red-300">
                  Unable to load quiz
                </p>
                <button
                  onClick={() => navigate("/student/quizzes")}
                  className="mt-5 rounded-xl bg-[#101A2B] px-5 py-3 text-sm text-white"
                >
                  Back to quizzes
                </button>
              </div>
            ) : (
              <>
                {/* QUIZ HEADER */}
                <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <button
                      onClick={() => navigate("/student/quizzes")}
                      className="mb-4 flex items-center gap-2 text-sm text-slate-400 transition hover:text-cyan-300"
                    >
                      <ArrowLeft size={16} />
                      Back to My Quizzes
                    </button>

                    <p className="text-sm text-cyan-300">
                      Student Assessment
                    </p>

                    <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
                      {quiz.title}
                    </h1>

                    <p className="mt-2 text-sm text-slate-400">
                      {quiz.description || "Complete all questions before submitting."}
                    </p>
                  </div>

                  {attempt && (
                    <div
                      className={`flex items-center gap-3 rounded-xl border px-5 py-3 ${
                        remainingSeconds !== null && remainingSeconds <= 60
                          ? "border-red-400/30 bg-red-400/10 text-red-300"
                          : "border-cyan-400/20 bg-cyan-400/10 text-cyan-300"
                      }`}
                    >
                      <Clock3 size={21} />
                      <div>
                        <p className="text-xs opacity-70">Time Remaining</p>
                        <p className="text-xl font-bold tabular-nums">
                          {formattedTime}
                        </p>
                      </div>
                    </div>
                  )}
                </section>

                {/* QUIZ INSTRUCTIONS / START SCREEN */}
                {!attempt ? (
                  <section className="rounded-2xl border border-white/10 bg-[#101A2B] p-6 sm:p-8">
                    <div className="flex items-center gap-3">
                      <div className="rounded-xl bg-cyan-400/10 p-3 text-cyan-300">
                        <ShieldCheck size={25} />
                      </div>

                      <div>
                        <h2 className="text-lg font-semibold text-white">
                          Quiz Instructions
                        </h2>
                        <p className="text-sm text-slate-400">
                          Please read before starting.
                        </p>
                      </div>
                    </div>

                    <div className="mt-7 grid gap-4 sm:grid-cols-3">
                      {[
                        { label: "Duration", value: `${quiz.duration} minutes` },
                        { label: "Total Marks", value: quiz.totalMarks },
                        { label: "Passing Marks", value: quiz.passingMarks },
                      ].map((item) => (
                        <div
                          key={item.label}
                          className="rounded-xl border border-white/10 bg-white/[0.03] p-4"
                        >
                          <p className="text-sm text-slate-400">
                            {item.label}
                          </p>
                          <p className="mt-2 text-xl font-bold text-white">
                            {item.value}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="mt-7 space-y-3 text-sm text-slate-400">
                      <p>• The timer starts when you begin the attempt.</p>
                      <p>• You can move between questions using Previous and Next.</p>
                      <p>• Your selected answers can be saved during the attempt.</p>
                      <p>• The quiz will be submitted automatically when time expires.</p>
                      <p>• Correct answers will be available after evaluation.</p>
                    </div>

                    {pageError && (
                      <p className="mt-5 text-sm text-red-300">{pageError}</p>
                    )}

                    <button
                      type="button"
                      onClick={() => startMutation.mutate()}
                      disabled={startMutation.isPending || questions.length === 0}
                      className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 py-3.5 font-semibold text-[#081321] transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:px-10"
                    >
                      {startMutation.isPending ? (
                        <Loader2 className="animate-spin" size={18} />
                      ) : (
                        <CheckCircle2 size={18} />
                      )}
                      {startMutation.isPending ? "Starting..." : "Start Quiz"}
                    </button>

                    {questions.length === 0 && (
                      <p className="mt-3 text-sm text-amber-300">
                        This quiz currently has no questions.
                      </p>
                    )}
                  </section>
                ) : (
                  <>
                    {/* PROGRESS */}
                    <section className="rounded-2xl border border-white/10 bg-[#101A2B] p-5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-sm text-slate-400">
                            Your Progress
                          </p>
                          <p className="mt-1 font-semibold text-white">
                            {answeredCount} of {questions.length} answered
                          </p>
                        </div>

                        <span className="text-sm font-semibold text-cyan-300">
                          {questions.length
                            ? Math.round((answeredCount / questions.length) * 100)
                            : 0}%
                        </span>
                      </div>

                      <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-cyan-400 transition-all"
                          style={{
                            width: `${
                              questions.length
                                ? (answeredCount / questions.length) * 100
                                : 0
                            }%`,
                          }}
                        />
                      </div>
                    </section>

                    {/* QUESTION NAVIGATION */}
                    <section className="rounded-2xl border border-white/10 bg-[#101A2B] p-5">
                      <h3 className="mb-4 text-sm font-semibold text-white">
                        Question Navigator
                      </h3>

                      <div className="flex flex-wrap gap-2">
                        {questions.map((question, index) => {
                          const isAnswered =
                            Boolean(answers[question.id]);

                          const isActive = currentQuestion === index;

                          return (
                            <button
                              key={question.id}
                              type="button"
                              onClick={() => setCurrentQuestion(index)}
                              className={`flex h-10 w-10 items-center justify-center rounded-lg border text-sm font-semibold transition ${
                                isActive
                                  ? "border-cyan-400 bg-cyan-400 text-[#081321]"
                                  : isAnswered
                                    ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
                                    : "border-white/10 bg-white/[0.03] text-slate-400 hover:border-cyan-400/30"
                              }`}
                            >
                              {index + 1}
                            </button>
                          );
                        })}
                      </div>
                    </section>

                    {/* QUESTION */}
                    {activeQuestion && (
                      <section className="rounded-2xl border border-white/10 bg-[#101A2B] p-6 sm:p-8">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <span className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-xs text-cyan-300">
                            Question {currentQuestion + 1} of {questions.length}
                          </span>

                          <span className="text-sm text-slate-400">
                            {activeQuestion.marks}{" "}
                            {activeQuestion.marks === 1 ? "Mark" : "Marks"}
                          </span>
                        </div>

                        <h2 className="mt-7 text-lg font-semibold leading-relaxed text-white sm:text-xl">
                          {activeQuestion.question}
                        </h2>

                        <p className="mt-2 text-xs uppercase tracking-wider text-slate-500">
                          {activeQuestion.questionType === "MCQ"
                            ? "Multiple Choice Question"
                            : "True / False"}
                        </p>

                        <div className="mt-7 space-y-3">
                          {(activeQuestion.questionType === "MCQ"
                            ? [
                                { key: "A", value: activeQuestion.optionA },
                                { key: "B", value: activeQuestion.optionB },
                                { key: "C", value: activeQuestion.optionC },
                                { key: "D", value: activeQuestion.optionD },
                              ]
                            : [
                                { key: "TRUE", value: "True" },
                                { key: "FALSE", value: "False" },
                              ]
                          )
                            .filter((option) => option.value)
                            .map((option) => {
                              const selected =
                                answers[activeQuestion.id] === option.key;

                              return (
                                <button
                                  key={option.key}
                                  type="button"
                                  onClick={() =>
                                    selectAnswer(
                                      activeQuestion.id,
                                      option.key
                                    )
                                  }
                                  className={`flex w-full items-center gap-4 rounded-xl border p-4 text-left transition ${
                                    selected
                                      ? "border-cyan-400/50 bg-cyan-400/10"
                                      : "border-white/10 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.04]"
                                  }`}
                                >
                                  <span
                                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-semibold ${
                                      selected
                                        ? "bg-cyan-400 text-[#081321]"
                                        : "bg-white/10 text-slate-300"
                                    }`}
                                  >
                                    {activeQuestion.questionType === "MCQ"
                                      ? option.key
                                      : option.key === "TRUE"
                                        ? "T"
                                        : "F"}
                                  </span>

                                  <span
                                    className={`text-sm ${
                                      selected ? "text-cyan-200" : "text-slate-300"
                                    }`}
                                  >
                                    {option.value}
                                  </span>

                                  {selected && (
                                    <CheckCircle2
                                      className="ml-auto text-cyan-300"
                                      size={19}
                                    />
                                  )}
                                </button>
                              );
                            })}
                        </div>

                        {/* QUESTION ACTIONS */}
                        <div className="mt-8 flex flex-col justify-between gap-3 border-t border-white/10 pt-5 sm:flex-row">
                          <button
                            type="button"
                            onClick={() =>
                              setCurrentQuestion((previous) =>
                                Math.max(0, previous - 1)
                              )
                            }
                            disabled={currentQuestion === 0}
                            className="flex items-center justify-center gap-2 rounded-xl border border-white/10 px-5 py-3 text-sm text-slate-300 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-30"
                          >
                            <ArrowLeft size={17} />
                            Previous
                          </button>

                          {currentQuestion < questions.length - 1 ? (
                            <button
                              type="button"
                              onClick={() =>
                                setCurrentQuestion((previous) =>
                                  Math.min(questions.length - 1, previous + 1)
                                )
                              }
                              className="flex items-center justify-center gap-2 rounded-xl bg-cyan-500 px-6 py-3 text-sm font-semibold text-[#081321] transition hover:bg-cyan-400"
                            >
                              Next Question
                              <ArrowRight size={17} />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={handleSaveAnswers}
                              disabled={saveMutation.isPending}
                              className="flex items-center justify-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/10 px-6 py-3 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-400/20 disabled:opacity-50"
                            >
                              {saveMutation.isPending ? (
                                <Loader2 className="animate-spin" size={17} />
                              ) : (
                                <BookmarkCheck size={17} />
                              )}
                              Save Answers
                            </button>
                          )}
                        </div>
                      </section>
                    )}

                    {/* SUBMISSION */}
                    <section className="rounded-2xl border border-amber-400/15 bg-amber-400/[0.04] p-6">
                      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                        <div>
                          <h3 className="font-semibold text-white">
                            Ready to submit?
                          </h3>
                          <p className="mt-2 text-sm text-slate-400">
                            You have answered {answeredCount} out of{" "}
                            {questions.length} questions.
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => void submitAttempt()}
                          disabled={submitMutation.isPending || saveMutation.isPending}
                          className="flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-7 py-3 font-semibold text-[#061B13] transition hover:bg-emerald-400 disabled:opacity-50"
                        >
                          {submitMutation.isPending || saveMutation.isPending ? (
                            <Loader2 className="animate-spin" size={18} />
                          ) : (
                            <Send size={18} />
                          )}
                          Submit Quiz
                        </button>
                      </div>

                      {pageError && (
                        <p className="mt-4 flex items-center gap-2 text-sm text-red-300">
                          <AlertCircle size={16} />
                          {pageError}
                        </p>
                      )}
                    </section>
                  </>
                )}
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
