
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
  Search,
  CircleHelp,
  ArrowUpRight,
  Loader2,
  RefreshCw,
  PlayCircle,
} from "lucide-react";

import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import DashboardSidebar from "@/components/layouts/DashboardSidebar";
import DashboardHeader from "@/components/layouts/DashboardHeader";
import type { DashboardNavItem } from "@/components/layouts/DashboardSidebar";

import { useAuthStore } from "@/stores/authStore";
import { getStudentQuizzes, type Quiz } from "@/api/quizApi";

const navigation: DashboardNavItem[] = [
  { label: "Overview", icon: LayoutDashboard, path: "/student" },
  { label: "My Profile", icon: UserRound, path: "/student/profile" },
  { label: "My Timetable", icon: CalendarDays, path: "/student/timetable" },
  { label: "My Attendance", icon: ClipboardCheck, path: "/student/attendance" },
  { label: "Marks & Results", icon: FileText, path: "/student/marks" },
  { label: "My Courses", icon: BookMarked, path: "/student/courses" },
  { label: "My Quizzes", icon: ClipboardList, path: "/student/quizzes" },
];

export default function StudentMyQuizzes() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState("");

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const {
    data: quizzes = [],
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useQuery<Quiz[]>({
    queryKey: ["student", "quizzes"],
    queryFn: getStudentQuizzes,
  });

  const filteredQuizzes = useMemo(() => {
    const searchValue = search.trim().toLowerCase();

    if (!searchValue) return quizzes;

    return quizzes.filter(
      (quiz) =>
        quiz.title.toLowerCase().includes(searchValue) ||
        (quiz.description ?? "").toLowerCase().includes(searchValue)
    );
  }, [quizzes, search]);

  const totalMarks = quizzes.reduce(
    (total, quiz) => total + quiz.totalMarks,
    0
  );

  const totalDuration = quizzes.reduce(
    (total, quiz) => total + quiz.duration,
    0
  );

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
            pageTitle="My Quizzes"
            userName={user?.fullName ?? "Student"}
            roleLabel="Student"
            onMenuClick={() => setMobileOpen(true)}
          />

          <div className="mx-auto max-w-[1600px] space-y-8 p-5 sm:p-8">

            {/* PAGE INTRO */}
            <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="mb-2 text-sm text-cyan-300">
                  Learning Dashboard
                </p>

                <h1 className="text-2xl font-bold sm:text-3xl">
                  My Quizzes
                </h1>

                <p className="mt-2 text-sm text-slate-400">
                  View and attempt quizzes from your enrolled courses.
                </p>
              </div>

              <button
                type="button"
                onClick={() => refetch()}
                disabled={isFetching}
                className="flex items-center justify-center gap-2 self-start rounded-xl border border-white/10 bg-[#101A2B] px-4 py-3 text-sm text-slate-300 transition hover:border-cyan-400/30 hover:text-cyan-300 disabled:opacity-50 sm:self-auto"
              >
                <RefreshCw
                  size={16}
                  className={isFetching ? "animate-spin" : ""}
                />
                Refresh
              </button>
            </section>

            {/* SUMMARY CARDS */}
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {[
                {
                  label: "Available Quizzes",
                  value: quizzes.length,
                  icon: ClipboardList,
                  color: "cyan",
                },
                {
                  label: "Total Marks",
                  value: totalMarks,
                  icon: Award,
                  color: "emerald",
                },
                {
                  label: "Total Duration",
                  value: `${totalDuration} min`,
                  icon: Clock3,
                  color: "amber",
                },
              ].map((item) => {
                const Icon = item.icon;

                const styles: Record<string, string> = {
                  cyan: "bg-cyan-400/10 text-cyan-300",
                  emerald: "bg-emerald-400/10 text-emerald-300",
                  amber: "bg-amber-400/10 text-amber-300",
                };

                return (
                  <div
                    key={item.label}
                    className="rounded-2xl border border-white/10 bg-[#101A2B] p-5"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-slate-400">
                          {item.label}
                        </p>

                        <p className="mt-3 text-2xl font-bold text-white">
                          {isLoading ? "..." : item.value}
                        </p>
                      </div>

                      <div className={`rounded-xl p-3 ${styles[item.color]}`}>
                        <Icon size={22} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </section>

            {/* QUIZ LIST */}
            <section>
              <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-semibold text-white">
                    Available Quizzes
                  </h2>

                  <p className="mt-1 text-xs text-slate-500">
                    Select a quiz to view its instructions and start your attempt.
                  </p>
                </div>

                <div className="relative w-full sm:max-w-xs">
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                  />

                  <input
                    type="text"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search quizzes..."
                    className="w-full rounded-xl border border-white/10 bg-[#101A2B] py-3 pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400/40"
                  />
                </div>
              </div>

              {isLoading ? (
                <div className="flex justify-center rounded-2xl border border-white/10 bg-[#101A2B] p-16">
                  <Loader2
                    className="animate-spin text-cyan-400"
                    size={30}
                  />
                </div>
              ) : isError ? (
                <div className="rounded-2xl border border-red-400/20 bg-red-400/5 p-10 text-center">
                  <p className="font-medium text-red-300">
                    Unable to load quizzes
                  </p>

                  <p className="mt-2 text-sm text-slate-400">
                    Please check your connection and try again.
                  </p>

                  <button
                    type="button"
                    onClick={() => refetch()}
                    className="mt-5 rounded-xl bg-red-400/10 px-5 py-3 text-sm font-medium text-red-300 transition hover:bg-red-400/20"
                  >
                    Try Again
                  </button>
                </div>
              ) : filteredQuizzes.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-[#101A2B] p-12 text-center">
                  <CircleHelp
                    className="mx-auto text-slate-600"
                    size={42}
                  />

                  <h3 className="mt-4 font-semibold text-white">
                    {search ? "No matching quizzes" : "No quizzes available"}
                  </h3>

                  <p className="mt-2 text-sm text-slate-500">
                    {search
                      ? "Try searching with a different quiz title."
                      : "Published quizzes from your enrolled courses will appear here."}
                  </p>

                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch("")}
                      className="mt-5 rounded-xl border border-white/10 px-5 py-3 text-sm text-slate-300 transition hover:text-white"
                    >
                      Clear Search
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                  {filteredQuizzes.map((quiz) => (
                    <article
                      key={quiz.id}
                      className="overflow-hidden rounded-2xl border border-white/10 bg-[#101A2B] transition hover:border-cyan-400/30"
                    >
                      {/* CARD HEADER */}
                      <div className="relative flex h-36 items-center justify-center bg-gradient-to-br from-[#142D48] to-[#242044]">
                        <div className="rounded-2xl border border-cyan-300/20 bg-cyan-300/10 p-5">
                          <ClipboardList
                            size={36}
                            className="text-cyan-300"
                          />
                        </div>

                        <span className="absolute right-4 top-4 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-xs text-emerald-300">
                          Published
                        </span>
                      </div>

                      {/* CARD CONTENT */}
                      <div className="p-5">
                        <span className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-xs text-cyan-300">
                          Quiz #{quiz.id}
                        </span>

                        <h3 className="mt-4 line-clamp-2 text-lg font-semibold text-white">
                          {quiz.title}
                        </h3>

                        <p className="mt-2 min-h-10 line-clamp-2 text-sm text-slate-400">
                          {quiz.description || "Test your understanding of the course topics."}
                        </p>

                        {/* QUIZ DETAILS */}
                        <div className="mt-5 grid grid-cols-2 gap-3">
                          <div className="rounded-xl border border-white/5 bg-white/[0.03] p-3">
                            <div className="flex items-center gap-2 text-slate-400">
                              <Clock3 size={15} />
                              <span className="text-xs">Duration</span>
                            </div>

                            <p className="mt-2 font-semibold text-white">
                              {quiz.duration} min
                            </p>
                          </div>

                          <div className="rounded-xl border border-white/5 bg-white/[0.03] p-3">
                            <div className="flex items-center gap-2 text-slate-400">
                              <Award size={15} />
                              <span className="text-xs">Total Marks</span>
                            </div>

                            <p className="mt-2 font-semibold text-white">
                              {quiz.totalMarks}
                            </p>
                          </div>
                        </div>

                        <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-4 text-xs">
                          <span className="text-slate-500">
                            Passing Marks
                          </span>

                          <span className="font-semibold text-emerald-300">
                            {quiz.passingMarks}
                          </span>
                        </div>

                        {/* START BUTTON */}
                        <button
                          type="button"
                          onClick={() =>
                            navigate(`/student/quizzes/${quiz.id}/attempt`)
                          }
                          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 py-3 text-sm font-semibold text-[#081321] transition hover:bg-cyan-400"
                        >
                          <PlayCircle size={18} />
                          View & Start Quiz
                          <ArrowUpRight size={16} />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* QUIZ INSTRUCTIONS */}
            <section className="rounded-2xl border border-amber-400/15 bg-amber-400/[0.04] p-6">
              <div className="flex items-start gap-4">
                <div className="rounded-xl bg-amber-400/10 p-3 text-amber-300">
                  <CircleHelp size={23} />
                </div>

                <div>
                  <h3 className="font-semibold text-white">
                    Before attempting a quiz
                  </h3>

                  <ul className="mt-3 space-y-2 text-sm text-slate-400">
                    <li>• Check the quiz duration and total marks before starting.</li>
                    <li>• Your quiz attempt has a time limit.</li>
                    <li>• Make sure to submit your answers before the timer expires.</li>
                    <li>• You can review your evaluated result after submission.</li>
                  </ul>
                </div>
              </div>
            </section>

            <footer className="border-t border-slate-800 pt-5 text-xs text-slate-600">
              Learning Management System · Student Portal
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}
