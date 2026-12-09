
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AxiosError } from "axios";
import api from "@/api/axios";
import { useAuthStore } from "@/stores/authStore";
import {
  GraduationCap,
  LayoutDashboard,
  UserRound,
  CalendarDays,
  BookOpen,
  ClipboardCheck,
  FileText,
  Settings,
  LogOut,
  Bell,
  ChevronDown,
  Clock3,
  MapPin,
  BookMarked,
  RefreshCw,
  CalendarCheck,
  AlertCircle,
  ArrowLeft,
  Building2,
  Users,
} from "lucide-react";

type DayOfWeek =
  | "MONDAY"
  | "TUESDAY"
  | "WEDNESDAY"
  | "THURSDAY"
  | "FRIDAY"
  | "SATURDAY";

interface FacultyTimetableItem {
  id: number;
  departmentId: number;
  departmentName?: string;
  semester: number;
  subjectId: number;
  subjectName: string;
  subjectCode: string;
  facultyId: number;
  facultyName?: string;
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
  roomNumber?: string | null;
  isActive: boolean;
  createdAt: string;
}

interface FacultyTimetableResponse {
  success: boolean;
  count: number;
  timetables: FacultyTimetableItem[];
}

const DAYS: DayOfWeek[] = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
];

const navigation = [
  { label: "Overview", path: "/faculty", icon: LayoutDashboard },
  { label: "My Profile", path: "/faculty/profile", icon: UserRound },
  { label: "My Timetable", path: "/faculty/timetable", icon: CalendarDays },
  { label: "My Subjects", path: "/faculty/subjects", icon: BookOpen },
  { label: "Student Attendance", path: "/faculty/attendance", icon: ClipboardCheck },
  { label: "Marks Management", path: "/faculty/marks", icon: FileText },
];

const formatDay = (day: string) =>
  day.charAt(0) + day.slice(1).toLowerCase();

const formatTime = (time: string) => {
  const [hours, minutes] = time.split(":").map(Number);
  const period = hours >= 12 ? "PM" : "AM";
  const formattedHours = hours % 12 || 12;

  return `${formattedHours}:${String(minutes).padStart(2, "0")} ${period}`;
};

const getToday = (): DayOfWeek | null => {
  const day = new Date().getDay();
  const mapping: Record<number, DayOfWeek> = {
    1: "MONDAY",
    2: "TUESDAY",
    3: "WEDNESDAY",
    4: "THURSDAY",
    5: "FRIDAY",
    6: "SATURDAY",
  };

  return mapping[day] ?? null;
};

const MyTimetable = () => {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const [selectedDay, setSelectedDay] = useState<string>("ALL");

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery<FacultyTimetableResponse, AxiosError>({
    queryKey: ["faculty", "timetable"],
    queryFn: async () => {
      const response = await api.get<FacultyTimetableResponse>(
        "/faculty/timetable"
      );
      return response.data;
    },
  });

  const timetables = data?.timetables ?? [];
  const today = getToday();

  const initials =
    user?.fullName
      ?.split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() ?? "F";

  const filteredTimetable = useMemo(() => {
    if (selectedDay === "ALL") return timetables;

    return timetables.filter(
      (item) => item.dayOfWeek === selectedDay
    );
  }, [timetables, selectedDay]);

  const todayClasses = timetables.filter(
    (item) => item.dayOfWeek === today
  );

  const totalHours = timetables.reduce((total, item) => {
    const [startHour, startMinute] = item.startTime.split(":").map(Number);
    const [endHour, endMinute] = item.endTime.split(":").map(Number);

    return total + (endHour * 60 + endMinute - startHour * 60 - startMinute);
  }, 0);

  const totalSubjects = new Set(
    timetables.map((item) => item.subjectId)
  ).size;

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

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
              <p className="text-xs text-slate-500">Faculty Portal</p>
            </div>
          </div>

          <div className="px-4 pt-7">
            <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
              Main Menu
            </p>

            <nav className="space-y-1">
              {navigation.map(({ label, icon: Icon, path }) => {
                const active = path === "/faculty/timetable";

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
            <button
              type="button"
              className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-400 hover:bg-white/5"
            >
              <Settings size={18} />
              Settings
            </button>

            <button
              type="button"
              onClick={handleLogout}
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
              <p className="text-xs text-slate-500">Faculty Portal</p>
              <h2 className="text-sm font-semibold sm:text-base">
                My Timetable
              </h2>
            </div>

            <div className="flex items-center gap-3 sm:gap-5">
              <button
                type="button"
                className="relative rounded-xl border border-slate-700 p-2.5 text-slate-400 hover:text-cyan-300"
              >
                <Bell size={18} />
              </button>

              <div className="flex items-center gap-2 border-l border-slate-800 pl-3 sm:pl-5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 text-sm font-bold text-white">
                  {initials}
                </div>

                <div className="hidden sm:block">
                  <p className="max-w-32 truncate text-sm font-medium">
                    {user?.fullName ?? "Faculty"}
                  </p>
                  <p className="text-xs text-slate-500">Faculty</p>
                </div>

                <ChevronDown
                  size={15}
                  className="hidden text-slate-500 sm:block"
                />
              </div>
            </div>
          </header>

          <div className="mx-auto max-w-[1500px] space-y-7 p-5 sm:p-8">

            {/* Page Heading */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <button
                  type="button"
                  onClick={() => navigate("/faculty")}
                  className="mb-3 flex items-center gap-2 text-xs text-slate-500 transition hover:text-cyan-300"
                >
                  <ArrowLeft size={14} />
                  Back to Dashboard
                </button>

                <h1 className="text-2xl font-bold text-white">
                  My Timetable
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  View your weekly teaching schedule and lecture details.
                </p>
              </div>

              <button
                type="button"
                onClick={() => refetch()}
                disabled={isFetching}
                className="flex items-center gap-2 rounded-xl border border-slate-700 bg-[#101A2B] px-4 py-2.5 text-sm text-slate-300 transition hover:border-cyan-500/40 hover:text-cyan-300 disabled:opacity-50"
              >
                <RefreshCw
                  size={16}
                  className={isFetching ? "animate-spin" : ""}
                />
                Refresh
              </button>
            </div>

            {/* Loading */}
            {isLoading && (
              <div className="flex min-h-64 flex-col items-center justify-center gap-4 rounded-2xl border border-slate-800 bg-[#101A2B]">
                <RefreshCw size={30} className="animate-spin text-cyan-400" />
                <p className="text-sm text-slate-400">
                  Loading your timetable...
                </p>
              </div>
            )}

            {/* Error */}
            {isError && !isLoading && (
              <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-rose-500/20 bg-[#101A2B] p-6 text-center">
                <div className="rounded-xl bg-rose-500/10 p-3 text-rose-400">
                  <AlertCircle size={26} />
                </div>

                <h3 className="mt-4 font-semibold text-white">
                  Unable to load timetable
                </h3>

                <p className="mt-2 max-w-md text-sm text-slate-500">
                  {error.response?.data &&
                  typeof error.response.data === "object" &&
                  "message" in error.response.data
                    ? String(error.response.data.message)
                    : error.message || "Something went wrong. Please try again."}
                </p>

                <button
                  type="button"
                  onClick={() => refetch()}
                  className="mt-5 rounded-xl bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-[#07111F] hover:bg-cyan-400"
                >
                  Try Again
                </button>
              </div>
            )}

            {/* Loaded Content */}
            {!isLoading && !isError && (
              <>
                {/* Statistics */}
                <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <StatCard
                    icon={CalendarCheck}
                    label="Total Lectures"
                    value={String(timetables.length)}
                    description="Active weekly lectures"
                  />

                  <StatCard
                    icon={BookOpen}
                    label="Assigned Subjects"
                    value={String(totalSubjects)}
                    description="Unique subjects in timetable"
                  />

                  <StatCard
                    icon={Clock3}
                    label="Today's Lectures"
                    value={String(todayClasses.length)}
                    description={today ? formatDay(today) : "Sunday"}
                  />

                  <StatCard
                    icon={Clock3}
                    label="Weekly Teaching Hours"
                    value={`${(totalHours / 60).toFixed(1)} hrs`}
                    description="Based on scheduled lectures"
                  />
                </section>

                {/* Today's Schedule */}
                {today && (
                  <section className="rounded-2xl border border-cyan-500/20 bg-gradient-to-r from-[#10253A] to-[#151B35] p-5 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-cyan-400/10 p-3 text-cyan-300">
                          <CalendarCheck size={22} />
                        </div>
                        <div>
                          <p className="text-xs font-medium text-cyan-400">
                            TODAY'S SCHEDULE
                          </p>
                          <h2 className="mt-1 text-lg font-semibold text-white">
                            {formatDay(today)}
                          </h2>
                        </div>
                      </div>

                      <span className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1.5 text-xs text-cyan-300">
                        {todayClasses.length} Lectures
                      </span>
                    </div>

                    {todayClasses.length > 0 ? (
                      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                        {todayClasses.map((item) => (
                          <div
                            key={item.id}
                            className="rounded-xl border border-slate-700/70 bg-[#0D1626]/80 p-4"
                          >
                            <p className="font-semibold text-white">
                              {item.subjectName}
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              {item.subjectCode}
                            </p>
                            <div className="mt-4 flex items-center gap-2 text-sm text-cyan-300">
                              <Clock3 size={15} />
                              {formatTime(item.startTime)} – {formatTime(item.endTime)}
                            </div>
                            <p className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                              <MapPin size={14} />
                              {item.roomNumber || "Room not assigned"}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-5 text-sm text-slate-400">
                        No lectures scheduled for today.
                      </p>
                    )}
                  </section>
                )}

                {/* Day Filters */}
                <section>
                  <div className="mb-4">
                    <h2 className="text-lg font-semibold text-white">
                      Weekly Schedule
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Select a day to view your lectures.
                    </p>
                  </div>

                  <div className="flex gap-2 overflow-x-auto pb-2">
                    <DayButton
                      label="All Days"
                      active={selectedDay === "ALL"}
                      onClick={() => setSelectedDay("ALL")}
                    />

                    {DAYS.map((day) => (
                      <DayButton
                        key={day}
                        label={formatDay(day)}
                        active={selectedDay === day}
                        onClick={() => setSelectedDay(day)}
                        today={today === day}
                      />
                    ))}
                  </div>
                </section>

                {/* Timetable List */}
                <section className="space-y-4">
                  {filteredTimetable.length > 0 ? (
                    filteredTimetable.map((item) => (
                      <article
                        key={item.id}
                        className="overflow-hidden rounded-2xl border border-[#26364B] bg-[#101A2B] transition hover:border-cyan-500/30"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="rounded-xl bg-cyan-500/10 p-2.5 text-cyan-400">
                              <BookMarked size={19} />
                            </div>

                            <div>
                              <h3 className="font-semibold text-white">
                                {item.subjectName}
                              </h3>
                              <p className="mt-1 text-xs text-slate-500">
                                {item.subjectCode}
                              </p>
                            </div>
                          </div>

                          <span
                            className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                              item.dayOfWeek === today
                                ? "border border-cyan-500/20 bg-cyan-500/10 text-cyan-300"
                                : "border border-slate-700 bg-slate-800/60 text-slate-400"
                            }`}
                          >
                            {formatDay(item.dayOfWeek)}
                            {item.dayOfWeek === today ? " · Today" : ""}
                          </span>
                        </div>

                        <div className="grid gap-5 p-5 sm:grid-cols-2 xl:grid-cols-4">
                          <DetailItem
                            icon={Clock3}
                            label="Lecture Time"
                            value={`${formatTime(item.startTime)} – ${formatTime(item.endTime)}`}
                          />

                          <DetailItem
                            icon={MapPin}
                            label="Classroom"
                            value={item.roomNumber || "Not assigned"}
                          />

                          <DetailItem
                            icon={Building2}
                            label="Department"
                            value={item.departmentName || `Department ${item.departmentId}`}
                          />

                          <DetailItem
                            icon={Users}
                            label="Semester"
                            value={`Semester ${item.semester}`}
                          />
                        </div>
                      </article>
                    ))
                  ) : (
                    <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-slate-800 bg-[#101A2B] p-6 text-center">
                      <div className="rounded-2xl bg-slate-800/70 p-4 text-slate-500">
                        <CalendarDays size={30} />
                      </div>

                      <h3 className="mt-4 font-semibold text-white">
                        No lectures found
                      </h3>

                      <p className="mt-2 text-sm text-slate-500">
                        {selectedDay === "ALL"
                          ? "No active lectures have been assigned to your account."
                          : `No lectures scheduled for ${formatDay(selectedDay)}.`}
                      </p>

                      {selectedDay !== "ALL" && (
                        <button
                          type="button"
                          onClick={() => setSelectedDay("ALL")}
                          className="mt-4 text-sm font-medium text-cyan-400 hover:text-cyan-300"
                        >
                          View All Days
                        </button>
                      )}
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

const StatCard = ({
  icon: Icon,
  label,
  value,
  description,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  description: string;
}) => (
  <div className="rounded-2xl border border-[#26364B] bg-[#101A2B] p-5">
    <div className="flex items-start justify-between">
      <div className="rounded-xl bg-cyan-500/10 p-3 text-cyan-400">
        <Icon size={20} />
      </div>
    </div>

    <p className="mt-5 text-sm text-slate-400">{label}</p>
    <p className="mt-1 text-2xl font-bold text-white">{value}</p>
    <p className="mt-2 text-xs text-slate-500">{description}</p>
  </div>
);

const DayButton = ({
  label,
  active,
  today,
  onClick,
}: {
  label: string;
  active: boolean;
  today?: boolean;
  onClick: () => void;
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`shrink-0 rounded-xl border px-4 py-2.5 text-sm font-medium transition ${
      active
        ? "border-cyan-400 bg-cyan-400/10 text-cyan-300"
        : "border-slate-800 bg-[#101A2B] text-slate-400 hover:border-slate-600 hover:text-white"
    }`}
  >
    {label}
    {today && !active && (
      <span className="ml-2 inline-block h-1.5 w-1.5 rounded-full bg-cyan-400" />
    )}
  </button>
);

const DetailItem = ({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
}) => (
  <div className="flex items-start gap-3">
    <div className="rounded-lg bg-[#17263A] p-2 text-cyan-400">
      <Icon size={17} />
    </div>

    <div className="min-w-0">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 break-words text-sm font-medium text-slate-200">
        {value}
      </p>
    </div>
  </div>
);

export default MyTimetable;
