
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
  Clock3,
  MapPin,
  BookOpen,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Percent,
} from "lucide-react";

import {
  useStudentAttendance,
  type StudentAttendanceItem,
} from "./studentApi";

type AttendanceFilter = "ALL" | "PRESENT" | "ABSENT";

const navigation = [
  { label: "Overview", path: "/student", icon: LayoutDashboard },
  { label: "My Profile", path: "/student/profile", icon: UserRound },
  { label: "My Timetable", path: "/student/timetable", icon: CalendarDays },
  { label: "My Attendance", path: "/student/attendance", icon: ClipboardCheck },
  { label: "Marks & Results", path: "/student/marks", icon: FileText },
];

const formatDate = (date: string) =>
  new Date(`${date.slice(0, 10)}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

const formatTime = (time: string) => {
  const [hours, minutes] = time.split(":");
  const date = new Date();
  date.setHours(Number(hours), Number(minutes), 0, 0);

  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const MyAttendance = () => {
  const { data, isLoading, isError, refetch, isFetching } =
    useStudentAttendance();

  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();

  const [filter, setFilter] = useState<AttendanceFilter>("ALL");

  const initials =
    user?.fullName
      ?.split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() ?? "S";

  const attendance = data?.attendance ?? [];

  const totalClasses = attendance.length;

  const presentCount = attendance.filter(
    (item) => item.status === "PRESENT"
  ).length;

  const absentCount = attendance.filter(
    (item) => item.status === "ABSENT"
  ).length;

  const attendancePercentage =
    totalClasses > 0
      ? Math.round((presentCount / totalClasses) * 100)
      : 0;

  const filteredAttendance = attendance.filter((item) => {
    if (filter === "ALL") return true;
    return item.status === filter;
  });

  const subjectMap = attendance.reduce<
    Record<
      number,
      {
        name: string;
        code: string;
        total: number;
        present: number;
        absent: number;
      }
    >
  >((acc, item) => {
    const subjectId = item.subject.id;

    if (!acc[subjectId]) {
      acc[subjectId] = {
        name: item.subject.name,
        code: item.subject.code,
        total: 0,
        present: 0,
        absent: 0,
      };
    }

    acc[subjectId].total += 1;

    if (item.status === "PRESENT") {
      acc[subjectId].present += 1;
    } else {
      acc[subjectId].absent += 1;
    }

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
                const active = path === "/student/attendance";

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
                My Attendance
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

          {/* Attendance Content */}
          <div className="mx-auto max-w-[1600px] space-y-8 p-5 sm:p-8">

            {/* Page Heading */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h1 className="text-2xl font-bold text-white">
                  Attendance Overview
                </h1>
                <p className="mt-1 text-sm text-slate-400">
                  Track your class attendance and subject-wise records.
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

            {/* Loading */}
            {isLoading ? (
              <div className="rounded-2xl border border-[#26364B] bg-[#101A2B] py-20 text-center text-slate-400">
                Loading your attendance...
              </div>
            ) : isError ? (
              <div className="rounded-2xl border border-red-500/20 bg-[#101A2B] py-16 text-center">
                <p className="text-red-400">
                  Failed to load attendance records.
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
                    icon={CalendarDays}
                    label="Total Classes"
                    value={totalClasses.toString()}
                    color="cyan"
                  />
                  <SummaryCard
                    icon={CheckCircle2}
                    label="Present"
                    value={presentCount.toString()}
                    color="emerald"
                  />
                  <SummaryCard
                    icon={XCircle}
                    label="Absent"
                    value={absentCount.toString()}
                    color="rose"
                  />
                  <SummaryCard
                    icon={Percent}
                    label="Attendance Percentage"
                    value={`${attendancePercentage}%`}
                    color="violet"
                  />
                </div>

                {/* Overall Attendance */}
                <section className="rounded-2xl border border-cyan-500/20 bg-gradient-to-r from-[#12263A] to-[#101A2B] p-6">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                      <h2 className="font-semibold text-white">
                        Overall Attendance
                      </h2>
                      <p className="mt-1 text-sm text-slate-400">
                        Based on recorded attendance entries.
                      </p>
                    </div>

                    <p className="text-3xl font-bold text-cyan-400">
                      {attendancePercentage}%
                    </p>
                  </div>

                  <div className="mt-5 h-3 overflow-hidden rounded-full bg-slate-700/60">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-blue-500 transition-all"
                      style={{ width: `${attendancePercentage}%` }}
                    />
                  </div>

                  <div className="mt-3 flex justify-between text-xs text-slate-400">
                    <span>{presentCount} classes attended</span>
                    <span>{totalClasses} recorded classes</span>
                  </div>
                </section>

                {/* Subject-wise Attendance */}
                <section className="rounded-2xl border border-[#26364B] bg-[#101A2B] p-5 sm:p-6">
                  <div className="mb-5">
                    <h2 className="font-semibold text-white">
                      Subject-wise Attendance
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Attendance calculated separately for each subject.
                    </p>
                  </div>

                  {subjects.length === 0 ? (
                    <EmptyState message="No subject attendance records available." />
                  ) : (
                    <div className="grid gap-4 lg:grid-cols-2">
                      {subjects.map((subject) => {
                        const percentage = Math.round(
                          (subject.present / subject.total) * 100
                        );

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
                                {percentage}%
                              </span>
                            </div>

                            <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-700/60">
                              <div
                                className="h-full rounded-full bg-cyan-500"
                                style={{ width: `${percentage}%` }}
                              />
                            </div>

                            <div className="mt-3 flex justify-between text-xs text-slate-400">
                              <span>
                                Present: {subject.present}
                              </span>
                              <span>
                                Absent: {subject.absent}
                              </span>
                              <span>
                                Total: {subject.total}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                {/* Attendance History */}
                <section className="rounded-2xl border border-[#26364B] bg-[#101A2B] p-5 sm:p-6">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                      <h2 className="font-semibold text-white">
                        Attendance History
                      </h2>
                      <p className="mt-1 text-xs text-slate-500">
                        Your recorded lecture attendance.
                      </p>
                    </div>

                    <div className="flex gap-2">
                      {(["ALL", "PRESENT", "ABSENT"] as const).map(
                        (value) => (
                          <button
                            key={value}
                            onClick={() => setFilter(value)}
                            className={`rounded-lg px-3 py-2 text-xs font-medium transition ${
                              filter === value
                                ? "bg-cyan-500 text-[#071321]"
                                : "border border-[#26364B] bg-[#0D1829] text-slate-400 hover:text-white"
                            }`}
                          >
                            {value === "ALL"
                              ? "All"
                              : value === "PRESENT"
                                ? "Present"
                                : "Absent"}
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  {filteredAttendance.length === 0 ? (
                    <EmptyState message="No attendance records found for this filter." />
                  ) : (
                    <div className="mt-5 space-y-3">
                      {filteredAttendance.map((item) => (
                        <AttendanceCard
                          key={item.id}
                          item={item}
                        />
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
  color,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  color: "cyan" | "emerald" | "rose" | "violet";
}) => {
  const colorClasses = {
    cyan: "bg-cyan-500/10 text-cyan-400",
    emerald: "bg-emerald-500/10 text-emerald-400",
    rose: "bg-rose-500/10 text-rose-400",
    violet: "bg-violet-500/10 text-violet-400",
  };

  return (
    <div className="rounded-2xl border border-[#26364B] bg-[#101A2B] p-5">
      <div className="flex items-center gap-3">
        <div className={`rounded-xl p-3 ${colorClasses[color]}`}>
          <Icon size={20} />
        </div>
        <div>
          <p className="text-xs text-slate-500">{label}</p>
          <p className="mt-1 text-xl font-bold text-white">{value}</p>
        </div>
      </div>
    </div>
  );
};

const AttendanceCard = ({
  item,
}: {
  item: StudentAttendanceItem;
}) => {
  const isPresent = item.status === "PRESENT";

  return (
    <div className="rounded-xl border border-[#26364B] bg-[#0D1829] p-4 transition hover:border-cyan-500/30 sm:p-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-cyan-500/10 p-3 text-cyan-400">
            <BookOpen size={21} />
          </div>

          <div>
            <h3 className="font-semibold text-white">
              {item.subject.name}
            </h3>
            <p className="mt-1 text-xs text-cyan-400">
              {item.subject.code}
            </p>
            <p className="mt-2 flex items-center gap-2 text-xs text-slate-400">
              <CalendarDays size={14} />
              {formatDate(item.lectureDate)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-sm text-slate-400">
          <div className="flex items-center gap-2">
            <Clock3 size={15} className="text-cyan-400" />
            {formatTime(item.startTime)} – {formatTime(item.endTime)}
          </div>

          <div className="flex items-center gap-2">
            <MapPin size={15} className="text-cyan-400" />
            {item.roomNumber || "Room not assigned"}
          </div>

          <span
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              isPresent
                ? "bg-emerald-500/10 text-emerald-400"
                : "bg-rose-500/10 text-rose-400"
            }`}
          >
            {isPresent ? "Present" : "Absent"}
          </span>
        </div>
      </div>
    </div>
  );
};

const EmptyState = ({ message }: { message: string }) => (
  <div className="py-12 text-center">
    <ClipboardCheck
      size={34}
      className="mx-auto mb-3 text-slate-600"
    />
    <p className="text-sm text-slate-400">{message}</p>
  </div>
);

export default MyAttendance;
