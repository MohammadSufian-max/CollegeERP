
import {
  LayoutDashboard,
  UserRound,
  CalendarDays,
  ClipboardCheck,
  FileText,
  BookMarked,
  ClipboardList,
  Clock3,
  Award,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  RefreshCw,
  History,
  AlertCircle,
  Loader2,
} from "lucide-react";

import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import DashboardSidebar from "@/components/layouts/DashboardSidebar";
import DashboardHeader from "@/components/layouts/DashboardHeader";
import type { DashboardNavItem } from "@/components/layouts/DashboardSidebar";

import { useAuthStore } from "@/stores/authStore";

import {
  getQuizAttemptHistory,
  getQuizAttemptResult,
} from "@/api/quizApi";

const navigation: DashboardNavItem[] = [
  { label: "Overview", icon: LayoutDashboard, path: "/student" },
  { label: "My Profile", icon: UserRound, path: "/student/profile" },
  { label: "My Timetable", icon: CalendarDays, path: "/student/timetable" },
  { label: "My Attendance", icon: ClipboardCheck, path: "/student/attendance" },
  { label: "Marks & Results", icon: FileText, path: "/student/marks" },
  { label: "My Courses", icon: BookMarked, path: "/student/courses" },
  { label: "My Quizzes", icon: ClipboardList, path: "/student/quizzes" },
];

const formatDate = (date?: string | null) => {
  if (!date) return "Not available";

  return new Date(date).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatAnswer = (answer?: string | null) => {
  if (!answer) return "Not answered";

  const normalized = answer.toUpperCase();

  if (normalized === "TRUE") return "True";
  if (normalized === "FALSE") return "False";

  return answer;
};

const getOptionLabel = (
  answer: string | null | undefined,
  question: {
    optionA?: string | null;
    optionB?: string | null;
    optionC?: string | null;
    optionD?: string | null;
  }
) => {
  if (!answer) return "Not answered";

  const options: Record<string, string | null | undefined> = {
    A: question.optionA,
    B: question.optionB,
    C: question.optionC,
    D: question.optionD,
  };

  const option = options[answer];

  return option ? `${answer}. ${option}` : formatAnswer(answer);
};

export default function QuizResults() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const navigate = useNavigate();

  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const parsedAttemptId = Number(attemptId);

  const validAttemptId =
    Number.isInteger(parsedAttemptId) && parsedAttemptId > 0;

  const {
    data: result,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["student", "quiz-result", parsedAttemptId],
    queryFn: () => getQuizAttemptResult(parsedAttemptId),
    enabled: validAttemptId,
    retry: 1,
  });

  const {
    data: historyData,
    isLoading: historyLoading,
  } = useQuery({
    queryKey: ["student", "quiz-history", result?.quizId],
    queryFn: () => getQuizAttemptHistory(result!.quizId),
    enabled: Boolean(result?.quizId),
  });

  const isPassed = result?.result?.toUpperCase() === "PASS";

  const percentage =
    result && result.totalMarks > 0
      ? Math.round(
          (result.obtainedMarks / result.totalMarks) * 100
        )
      : 0;

  const questions = [...(result?.questions ?? [])].sort(
    (a, b) => a.sequenceNumber - b.sequenceNumber
  );

  const correctCount = questions.filter(
    (question) => question.isCorrect
  ).length;

  const incorrectCount = questions.length - correctCount;

  if (!validAttemptId) {
    return (
      <div className="min-h-screen bg-[#080E1B] p-6 text-white">
        <div className="mx-auto max-w-xl rounded-2xl border border-red-400/20 bg-red-400/5 p-8 text-center">
          <AlertCircle className="mx-auto text-red-400" size={36} />
          <h2 className="mt-4 text-xl font-bold">Invalid Attempt</h2>
          <p className="mt-2 text-sm text-slate-400">
            The provided quiz attempt ID is invalid.
          </p>
          <button
            type="button"
            onClick={() => navigate("/student/quizzes")}
            className="mt-6 rounded-xl bg-cyan-500 px-5 py-3 font-semibold text-[#081321] hover:bg-cyan-400"
          >
            Back to Quizzes
          </button>
        </div>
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
            pageTitle="Quiz Results"
            userName={user?.fullName ?? "Student"}
            roleLabel="Student"
            onMenuClick={() => setMobileOpen(true)}
          />

          <div className="mx-auto max-w-[1600px] space-y-8 p-5 sm:p-8">

            {/* PAGE HEADER */}
            <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="mb-2 text-sm text-cyan-300">
                  Learning Dashboard / Quiz Results
                </p>

                <h1 className="text-2xl font-bold sm:text-3xl">
                  Quiz Results
                </h1>

                <p className="mt-2 text-sm text-slate-400">
                  Review your quiz performance and previous attempts.
                </p>
              </div>

              <button
                type="button"
                onClick={() => navigate("/student/quizzes")}
                className="flex items-center gap-2 self-start rounded-xl border border-white/10 bg-[#101A2B] px-4 py-3 text-sm text-slate-300 transition hover:border-cyan-400/30 hover:text-cyan-300"
              >
                <ArrowLeft size={17} />
                Back to Quizzes
              </button>
            </section>

            {/* LOADING */}
            {isLoading && (
              <div className="flex justify-center rounded-2xl border border-white/10 bg-[#101A2B] p-16">
                <Loader2 className="animate-spin text-cyan-400" size={32} />
              </div>
            )}

            {/* ERROR */}
            {isError && (
              <div className="rounded-2xl border border-red-400/20 bg-red-400/5 p-8 text-center">
                <AlertCircle className="mx-auto text-red-400" size={35} />
                <h2 className="mt-4 font-semibold text-red-300">
                  Unable to load quiz result
                </h2>
                <p className="mt-2 text-sm text-slate-400">
                  {error instanceof Error
                    ? error.message
                    : "Something went wrong. Please try again."}
                </p>

                <button
                  type="button"
                  onClick={() => refetch()}
                  disabled={isFetching}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-red-400/10 px-5 py-3 text-sm text-red-300 hover:bg-red-400/20 disabled:opacity-50"
                >
                  <RefreshCw
                    size={16}
                    className={isFetching ? "animate-spin" : ""}
                  />
                  Retry
                </button>
              </div>
            )}

            {/* RESULT CONTENT */}
            {result && (
              <>
                {/* RESULT SUMMARY */}
                <section
                  className={`overflow-hidden rounded-2xl border p-6 sm:p-8 ${
                    isPassed
                      ? "border-emerald-400/20 bg-gradient-to-br from-[#102A29] to-[#101A2B]"
                      : "border-red-400/20 bg-gradient-to-br from-[#301D2B] to-[#101A2B]"
                  }`}
                >
                  <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
                    <div>
                      <span
                        className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${
                          isPassed
                            ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
                            : "border-red-400/30 bg-red-400/10 text-red-300"
                        }`}
                      >
                        {isPassed ? (
                          <CheckCircle2 size={14} />
                        ) : (
                          <XCircle size={14} />
                        )}
                        {isPassed ? "PASSED" : "FAILED"}
                      </span>

                      <h2 className="mt-4 text-2xl font-bold text-white">
                        {result.quizTitle}
                      </h2>

                      <p className="mt-2 text-sm text-slate-400">
                        Submitted: {formatDate(result.submittedAt)}
                      </p>
                    </div>

                    <div className="text-left md:text-right">
                      <p
                        className={`text-5xl font-bold ${
                          isPassed ? "text-emerald-400" : "text-red-400"
                        }`}
                      >
                        {percentage}%
                      </p>
                      <p className="mt-2 text-sm text-slate-400">
                        Overall Score
                      </p>
                    </div>
                  </div>

                  <div className="my-7 h-px bg-white/10" />

                  <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                    {[
                      {
                        label: "Obtained Marks",
                        value: `${result.obtainedMarks}/${result.totalMarks}`,
                        icon: Award,
                        color: "text-cyan-300",
                      },
                      {
                        label: "Passing Marks",
                        value: result.passingMarks,
                        icon: ClipboardList,
                        color: "text-amber-300",
                      },
                      {
                        label: "Correct Answers",
                        value: correctCount,
                        icon: CheckCircle2,
                        color: "text-emerald-300",
                      },
                      {
                        label: "Incorrect Answers",
                        value: incorrectCount,
                        icon: XCircle,
                        color: "text-red-300",
                      },
                    ].map((item) => {
                      const Icon = item.icon;

                      return (
                        <div
                          key={item.label}
                          className="rounded-xl border border-white/10 bg-white/[0.03] p-4"
                        >
                          <div className="flex items-center justify-between">
                            <p className="text-sm text-slate-400">
                              {item.label}
                            </p>
                            <Icon size={19} className={item.color} />
                          </div>

                          <p className="mt-3 text-2xl font-bold text-white">
                            {item.value}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-7">
                    <div className="mb-2 flex justify-between text-sm">
                      <span className="text-slate-400">Score Progress</span>
                      <span className="font-semibold text-white">
                        {percentage}%
                      </span>
                    </div>

                    <div className="h-3 overflow-hidden rounded-full bg-white/10">
                      <div
                        className={`h-full rounded-full transition-all ${
                          isPassed ? "bg-emerald-400" : "bg-red-400"
                        }`}
                        style={{
                          width: `${Math.min(100, Math.max(0, percentage))}%`,
                        }}
                      />
                    </div>
                  </div>
                </section>

                {/* ATTEMPT INFORMATION */}
                <section className="grid gap-4 md:grid-cols-2">
                  <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-[#101A2B] p-5">
                    <div className="rounded-xl bg-cyan-400/10 p-3 text-cyan-300">
                      <Clock3 size={23} />
                    </div>
                    <div>
                      <p className="text-sm text-slate-400">Started At</p>
                      <p className="mt-1 text-sm font-semibold text-white">
                        {formatDate(result.startedAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-[#101A2B] p-5">
                    <div className="rounded-xl bg-violet-400/10 p-3 text-violet-300">
                      <Award size={23} />
                    </div>
                    <div>
                      <p className="text-sm text-slate-400">Attempt Status</p>
                      <p className="mt-1 text-sm font-semibold text-white">
                        {result.status}
                      </p>
                    </div>
                  </div>
                </section>

                {/* QUESTION REVIEW */}
                <section>
                  <div className="mb-5">
                    <h2 className="text-xl font-bold text-white">
                      Question-wise Review
                    </h2>
                    <p className="mt-1 text-sm text-slate-400">
                      Review your answers and compare them with the correct answers.
                    </p>
                  </div>

                  <div className="space-y-4">
                    {questions.length === 0 ? (
                      <div className="rounded-2xl border border-white/10 bg-[#101A2B] p-8 text-center text-slate-400">
                        No question details available.
                      </div>
                    ) : (
                      questions.map((question, index) => (
                        <article
                          key={question.questionId}
                          className="rounded-2xl border border-white/10 bg-[#101A2B] p-5 sm:p-6"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <span className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-xs text-cyan-300">
                              Question {index + 1}
                            </span>

                            <div className="flex items-center gap-3">
                              <span className="text-xs text-slate-400">
                                {question.marksAwarded}/{question.marks} marks
                              </span>

                              {question.isCorrect ? (
                                <span className="flex items-center gap-1 rounded-full bg-emerald-400/10 px-3 py-1 text-xs text-emerald-300">
                                  <CheckCircle2 size={13} />
                                  Correct
                                </span>
                              ) : (
                                <span className="flex items-center gap-1 rounded-full bg-red-400/10 px-3 py-1 text-xs text-red-300">
                                  <XCircle size={13} />
                                  Incorrect
                                </span>
                              )}
                            </div>
                          </div>

                          <h3 className="mt-5 font-medium leading-relaxed text-white">
                            {question.question}
                          </h3>

                          <div className="mt-5 grid gap-3 sm:grid-cols-2">
                            {question.questionType === "MCQ" ? (
                              (
                                [
                                  ["A", question.optionA],
                                  ["B", question.optionB],
                                  ["C", question.optionC],
                                  ["D", question.optionD],
                                ] as const
                              )
                                .filter(([, option]) => option != null)
                                .map(([key, option]) => {
                                  const selected =
                                    question.selectedAnswer === key;
                                  const correct =
                                    question.correctAnswer === key;

                                  return (
                                    <div
                                      key={key}
                                      className={`rounded-xl border p-3 text-sm ${
                                        correct
                                          ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300"
                                          : selected
                                            ? "border-red-400/40 bg-red-400/10 text-red-300"
                                            : "border-white/10 bg-white/[0.02] text-slate-300"
                                      }`}
                                    >
                                      <span className="mr-2 font-semibold">
                                        {key}.
                                      </span>
                                      {option}

                                      {correct && (
                                        <span className="ml-2 text-xs">
                                          Correct Answer
                                        </span>
                                      )}

                                      {selected && !correct && (
                                        <span className="ml-2 text-xs">
                                          Your Answer
                                        </span>
                                      )}
                                    </div>
                                  );
                                })
                            ) : (
                              (["TRUE", "FALSE"] as const).map((option) => {
                                const selected =
                                  question.selectedAnswer === option;
                                const correct =
                                  question.correctAnswer === option;

                                return (
                                  <div
                                    key={option}
                                    className={`rounded-xl border p-3 text-sm ${
                                      correct
                                        ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300"
                                        : selected
                                          ? "border-red-400/40 bg-red-400/10 text-red-300"
                                          : "border-white/10 bg-white/[0.02] text-slate-300"
                                    }`}
                                  >
                                    {option === "TRUE" ? "True" : "False"}

                                    {correct && " — Correct Answer"}
                                    {selected && !correct && " — Your Answer"}
                                  </div>
                                );
                              })
                            )}
                          </div>

                          <div className="mt-4 rounded-xl border border-white/10 bg-[#0B1423] p-4 text-sm">
                            <p className="text-slate-400">
                              Your Answer:{" "}
                              <span className="font-medium text-white">
                                {getOptionLabel(question.selectedAnswer, question)}
                              </span>
                            </p>

                            <p className="mt-2 text-slate-400">
                              Correct Answer:{" "}
                              <span className="font-medium text-emerald-300">
                                {getOptionLabel(question.correctAnswer, question)}
                              </span>
                            </p>
                          </div>
                        </article>
                      ))
                    )}
                  </div>
                </section>

                {/* PREVIOUS ATTEMPTS */}
                <section>
                  <div className="mb-5 flex items-center gap-3">
                    <History className="text-cyan-300" size={22} />
                    <div>
                      <h2 className="text-xl font-bold text-white">
                        Previous Attempts
                      </h2>
                      <p className="mt-1 text-sm text-slate-400">
                        Your attempt history for this quiz.
                      </p>
                    </div>
                  </div>

                  <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#101A2B]">
                    {historyLoading ? (
                      <div className="flex justify-center p-10">
                        <Loader2
                          className="animate-spin text-cyan-400"
                          size={25}
                        />
                      </div>
                    ) : historyData?.attempts?.length ? (
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[650px] text-left text-sm">
                          <thead className="border-b border-white/10 bg-white/[0.03] text-slate-400">
                            <tr>
                              <th className="p-4 font-medium">Attempt ID</th>
                              <th className="p-4 font-medium">Date</th>
                              <th className="p-4 font-medium">Marks</th>
                              <th className="p-4 font-medium">Result</th>
                              <th className="p-4 font-medium">Status</th>
                            </tr>
                          </thead>

                          <tbody>
                            {historyData.attempts.map((attempt) => (
                              <tr
                                key={attempt.id}
                                className="border-b border-white/5 last:border-0"
                              >
                                <td className="p-4 font-medium text-white">
                                  #{attempt.id}
                                  {attempt.id === result.attemptId && (
                                    <span className="ml-2 rounded-full bg-cyan-400/10 px-2 py-1 text-[10px] text-cyan-300">
                                      Current
                                    </span>
                                  )}
                                </td>

                                <td className="whitespace-nowrap p-4 text-slate-400">
                                  {formatDate(attempt.createdAt)}
                                </td>

                                <td className="p-4 text-white">
                                  {attempt.obtainedMarks}/{attempt.totalMarks}
                                </td>

                                <td className="p-4">
                                  <span
                                    className={
                                      attempt.result?.toUpperCase() === "PASS"
                                        ? "text-emerald-300"
                                        : attempt.result?.toUpperCase() === "FAIL"
                                          ? "text-red-300"
                                          : "text-slate-400"
                                    }
                                  >
                                    {attempt.result || "Pending"}
                                  </span>
                                </td>

                                <td className="p-4">
                                  <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300">
                                    {attempt.status}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="p-8 text-center text-sm text-slate-400">
                        No previous attempts found.
                      </p>
                    )}
                  </div>
                </section>

                {/* FOOTER ACTION */}
                <div className="flex justify-end border-t border-white/10 pt-5">
                  <button
                    type="button"
                    onClick={() => navigate("/student/quizzes")}
                    className="rounded-xl bg-cyan-500 px-6 py-3 text-sm font-semibold text-[#081321] transition hover:bg-cyan-400"
                  >
                    Back to My Quizzes
                  </button>
                </div>
              </>
            )}

            <footer className="border-t border-slate-800 pt-5 text-xs text-slate-600">
              Learning Management System · Student Portal
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}
