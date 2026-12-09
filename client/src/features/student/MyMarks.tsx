
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";
import {
  GraduationCap,
  LayoutDashboard,
  UserRound,
  CalendarDays,
  ClipboardCheck,
  FileText,
  Settings,
  LogOut,
  Search,
  Bell,
  ChevronDown,
  BookOpen,
  Award,
  TrendingUp,
  RefreshCw,
  CheckCircle2,
  Filter,
} from "lucide-react";

import { useStudentMarks, type StudentMark } from "./studentApi";

const navigation = [
  { label: "Overview", path: "/student", icon: LayoutDashboard },
  { label: "My Profile", path: "/student/profile", icon: UserRound },
  { label: "My Timetable", path: "/student/timetable", icon: CalendarDays },
  { label: "My Attendance", path: "/student/attendance", icon: ClipboardCheck },
  { label: "Marks & Results", path: "/student/marks", icon: FileText },
];

const formatDate = (date: string | null) => {
  if (!date) return "Not available";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatAssessment = (value: string) =>
  value
    .split("_")
    .map((word) => word.charAt(0) + word.slice(1).toLowerCase())
    .join(" ");

const MyMarks = () => {
  const { data, isLoading, isError, refetch, isFetching } =
    useStudentMarks();

  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();

  const [selectedType, setSelectedType] = useState("ALL");

  const initials =
    user?.fullName
      ?.split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() ?? "S";

  const marks = data?.marks ?? [];

  const totalObtained = marks.reduce(
    (sum, item) => sum + Number(item.obtainedMarks),
    0
  );

  const totalMaximum = marks.reduce(
    (sum, item) => sum + Number(item.maxMarks),
    0
  );

  const percentage =
    totalMaximum > 0
      ? Math.round((totalObtained / totalMaximum) * 100)
      : 0;

  const filteredMarks =
    selectedType === "ALL"
      ? marks
      : marks.filter((item) => item.assessmentType === selectedType);

  const subjectMap = marks.reduce<
    Record<
      number,
      {
        name: string;
        code: string;
        obtained: number;
        maximum: number;
        assessments: number;
      }
    >
  >((acc, item) => {
    const id = item.subjectId;

    if (!acc[id]) {
      acc[id] = {
        name: item.subject?.name ?? "Subject",
        code: item.subject?.code ?? "N/A",
        obtained: 0,
        maximum: 0,
        assessments: 0,
      };
    }

    acc[id].obtained += Number(item.obtainedMarks);
    acc[id].maximum += Number(item.maxMarks);
    acc[id].assessments += 1;

    return acc;
  }, {});

  const subjects = Object.values(subjectMap);

  return (
    <div className="min-h-screen bg-[#080E1B] text-slate-100">
      <div className="flex min-h-screen">

        {/* Sidebar */}
        <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-800 bg-[#0D1626] lg:flex">
          <div className="flex h-20 items-center gap-3 border-b border-slate-800 px-6">
            <div className="rounded-xl bg-cyan-400/10 p-2.5 text-cyan-300">
              <GraduationCap size={25} />
            </div>
            <div>
              <h1 className="font-bold tracking-wide">College ERP</h1>
              <p className="text-xs text-slate-500">Student Portal</p>
            </div>
          </div>

          <div className="px-4 pt-7">
            <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
              Main Menu
            </p>

            <nav className="space-y-1">
              {navigation.map(({ label, icon: Icon, path }) => {
                const active = path === "/student/marks";

                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => navigate(path)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${
                      active
                        ? "border border-cyan-400/10 bg-cyan-400/10 font-medium text-cyan-300"
                        : "text-slate-500 hover:bg-white/5 hover:text-slate-200"
                    }`}
                  >
                    <Icon size={18} />
                    {label}
                    {active && (
                      <span className="ml-auto h-1.5 w-1.5 rounded-full bg-cyan-300" />
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="mt-auto space-y-2 border-t border-slate-800 p-4">
            <button className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-400 hover:bg-white/5">
              <Settings size={18} />
              Settings
            </button>

            <button
              onClick={logout}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-rose-400 hover:bg-rose-400/10"
            >
              <LogOut size={18} />
              Sign out
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="min-w-0 flex-1">

          {/* Header */}
          <header className="sticky top-0 z-10 flex h-20 items-center justify-between border-b border-slate-800 bg-[#080E1B]/90 px-5 backdrop-blur-xl sm:px-8">
            <div>
              <p className="text-xs text-slate-500">Student Portal</p>
              <h2 className="text-sm font-semibold sm:text-base">
                Marks & Results
              </h2>
            </div>

            <div className="flex items-center gap-3 sm:gap-5">
              <div className="hidden items-center gap-2 rounded-xl border border-slate-700 bg-[#101A2B] px-3 py-2 md:flex">
                <Search size={16} className="text-slate-500" />
                <input
                  placeholder="Search..."
                  className="w-36 bg-transparent text-sm outline-none placeholder:text-slate-500"
                />
              </div>

              <button className="relative rounded-xl border border-slate-700 p-2.5 text-slate-400 hover:text-cyan-300">
                <Bell size={18} />
                <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-cyan-400" />
              </button>

              <div className="flex items-center gap-2 border-l border-slate-800 pl-3 sm:pl-5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 text-sm font-bold text-white">
                  {initials}
                </div>

                <div className="hidden sm:block">
                  <p className="max-w-32 truncate text-sm font-medium">
                    {user?.fullName ?? "Student"}
                  </p>
                  <p className="text-xs text-slate-500">Student</p>
                </div>

                <ChevronDown
                  size={15}
                  className="hidden text-slate-500 sm:block"
                />
              </div>
            </div>
          </header>

          {/* Page Content */}
          <div className="mx-auto max-w-[1600px] space-y-8 p-5 sm:p-8">

            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h1 className="text-2xl font-bold text-white">
                  Academic Results
                </h1>
                <p className="mt-1 text-sm text-slate-400">
                  View your approved marks and academic performance.
                </p>
              </div>

              <button
                onClick={() => refetch()}
                disabled={isFetching}
                className="flex items-center justify-center gap-2 rounded-xl border border-[#26364B] bg-[#101A2B] px-4 py-2.5 text-sm text-slate-300 hover:border-cyan-500/40 hover:text-cyan-400 disabled:opacity-50"
              >
                <RefreshCw
                  size={16}
                  className={isFetching ? "animate-spin" : ""}
                />
                Refresh
              </button>
            </div>

            {isLoading ? (
              <div className="rounded-2xl border border-[#26364B] bg-[#101A2B] py-20 text-center text-slate-400">
                Loading your results...
              </div>
            ) : isError ? (
              <div className="rounded-2xl border border-red-500/20 bg-[#101A2B] py-16 text-center">
                <p className="text-red-400">
                  Failed to load your marks.
                </p>
                <button
                  onClick={() => refetch()}
                  className="mt-3 text-sm text-cyan-400 hover:underline"
                >
                  Try again
                </button>
              </div>
            ) : (
              <>
                {/* Summary Cards */}
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <SummaryCard
                    icon={BookOpen}
                    label="Total Assessments"
                    value={marks.length.toString()}
                  />
                  <SummaryCard
                    icon={Award}
                    label="Marks Obtained"
                    value={totalObtained.toFixed(2)}
                  />
                  <SummaryCard
                    icon={FileText}
                    label="Maximum Marks"
                    value={totalMaximum.toFixed(2)}
                  />
                  <SummaryCard
                    icon={TrendingUp}
                    label="Overall Percentage"
                    value={`${percentage}%`}
                  />
                </div>

                {/* Performance */}
                <section className="rounded-2xl border border-cyan-500/20 bg-gradient-to-r from-[#12263A] to-[#101A2B] p-6">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                      <h2 className="font-semibold text-white">
                        Overall Academic Performance
                      </h2>
                      <p className="mt-1 text-sm text-slate-400">
                        Calculated from your approved assessment marks.
                      </p>
                    </div>

                    <p className="text-3xl font-bold text-cyan-400">
                      {percentage}%
                    </p>
                  </div>

                  <div className="mt-5 h-3 overflow-hidden rounded-full bg-slate-700/60">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-blue-500 transition-all"
                      style={{ width: `${Math.min(percentage, 100)}%` }}
                    />
                  </div>

                  <div className="mt-3 flex justify-between text-xs text-slate-400">
                    <span>{totalObtained.toFixed(2)} marks obtained</span>
                    <span>{totalMaximum.toFixed(2)} maximum marks</span>
                  </div>
                </section>

                {/* Subject Performance */}
                <section className="rounded-2xl border border-[#26364B] bg-[#101A2B] p-5 sm:p-6">
                  <div className="mb-5">
                    <h2 className="font-semibold text-white">
                      Subject-wise Performance
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Combined performance across approved assessments.
                    </p>
                  </div>

                  {subjects.length === 0 ? (
                    <EmptyState message="No approved subject marks are available yet." />
                  ) : (
                    <div className="grid gap-4 lg:grid-cols-2">
                      {subjects.map((subject) => {
                        const subjectPercentage =
                          subject.maximum > 0
                            ? Math.round(
                                (subject.obtained / subject.maximum) * 100
                              )
                            : 0;

                        return (
                          <div
                            key={subject.code}
                            className="rounded-xl border border-[#26364B] bg-[#0D1829] p-5"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <h3 className="font-semibold text-white">
                                  {subject.name}
                                </h3>
                                <p className="mt-1 text-xs text-cyan-400">
                                  {subject.code}
                                </p>
                              </div>

                              <span className="text-lg font-bold text-cyan-400">
                                {subjectPercentage}%
                              </span>
                            </div>

                            <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-700/60">
                              <div
                                className="h-full rounded-full bg-cyan-500"
                                style={{
                                  width: `${Math.min(subjectPercentage, 100)}%`,
                                }}
                              />
                            </div>

                            <div className="mt-3 flex justify-between text-xs text-slate-400">
                              <span>
                                {subject.obtained.toFixed(2)} obtained
                              </span>
                              <span>
                                {subject.maximum.toFixed(2)} maximum
                              </span>
                            </div>

                            <p className="mt-2 text-xs text-slate-500">
                              {subject.assessments} approved assessments
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                {/* Assessment History */}
                <section className="rounded-2xl border border-[#26364B] bg-[#101A2B] p-5 sm:p-6">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                      <h2 className="font-semibold text-white">
                        Assessment History
                      </h2>
                      <p className="mt-1 text-xs text-slate-500">
                        Your approved examination and assessment records.
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Filter size={15} className="text-slate-400" />
                      <select
                        value={selectedType}
                        onChange={(e) => setSelectedType(e.target.value)}
                        className="rounded-lg border border-[#26364B] bg-[#0D1829] px-3 py-2 text-xs text-slate-300 outline-none focus:border-cyan-500"
                      >
                        <option value="ALL">All Assessments</option>
                        <option value="INTERNAL">Internal</option>
                        <option value="MID_TERM">Mid Term</option>
                        <option value="END_TERM">End Term</option>
                        <option value="ASSIGNMENT">Assignment</option>
                        <option value="PRACTICAL">Practical</option>
                      </select>
                    </div>
                  </div>

                  {filteredMarks.length === 0 ? (
                    <EmptyState message="No approved assessments found." />
                  ) : (
                    <div className="mt-5 space-y-3">
                      {filteredMarks.map((item) => (
                        <MarkCard key={item.id} item={item} />
                      ))}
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

const SummaryCard = ({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
}) => (
  <div className="rounded-2xl border border-[#26364B] bg-[#101A2B] p-5">
    <div className="flex items-center gap-3">
      <div className="rounded-xl bg-cyan-500/10 p-3 text-cyan-400">
        <Icon size={20} />
      </div>
      <div>
        <p className="text-xs text-slate-500">{label}</p>
        <p className="mt-1 text-xl font-bold text-white">{value}</p>
      </div>
    </div>
  </div>
);

const MarkCard = ({ item }: { item: StudentMark }) => {
  const obtained = Number(item.obtainedMarks);
  const maximum = Number(item.maxMarks);

  const percentage =
    maximum > 0 ? Math.round((obtained / maximum) * 100) : 0;

  return (
    <div className="rounded-xl border border-[#26364B] bg-[#0D1829] p-4 transition hover:border-cyan-500/30 sm:p-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-cyan-500/10 p-3 text-cyan-400">
            <BookOpen size={21} />
          </div>

          <div>
            <h3 className="font-semibold text-white">
              {item.assessmentName}
            </h3>
            <p className="mt-1 text-xs text-cyan-400">
              {item.subject?.name ?? "Subject"} ·{" "}
              {item.subject?.code ?? "N/A"}
            </p>
            <p className="mt-2 text-xs text-slate-400">
              {formatAssessment(item.assessmentType)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 sm:justify-end">
          <div>
            <p className="text-xs text-slate-500">Marks</p>
            <p className="mt-1 font-semibold text-white">
              {obtained.toFixed(2)} / {maximum.toFixed(2)}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500">Percentage</p>
            <p className="mt-1 font-semibold text-cyan-400">
              {percentage}%
            </p>
          </div>

          <span className="flex items-center gap-1.5 rounded-lg bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-400">
            <CheckCircle2 size={14} />
            Approved
          </span>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-2 border-t border-[#26364B] pt-3 text-xs text-slate-400 sm:flex-row sm:justify-between">
        <span>
          Faculty: {item.faculty?.fullName ?? "Not available"}
        </span>
        <span>
          Reviewed: {formatDate(item.reviewedAt)}
        </span>
      </div>

      {item.reviewRemarks && (
        <div className="mt-3 rounded-lg bg-[#101A2B] p-3 text-xs text-slate-400">
          <span className="font-medium text-slate-300">Review remarks: </span>
          {item.reviewRemarks}
        </div>
      )}
    </div>
  );
};

const EmptyState = ({ message }: { message: string }) => (
  <div className="py-12 text-center">
    <Award size={34} className="mx-auto mb-3 text-slate-600" />
    <p className="text-sm text-slate-400">{message}</p>
  </div>
);

export default MyMarks;
