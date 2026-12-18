
import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AxiosError } from "axios";
import api from "@/api/axios";
import { useAuthStore } from "@/stores/authStore";
import DashboardLayout from "@/components/layouts/DashboardLayout";
import type { DashboardNavItem } from "@/components/layouts/DashboardSidebar";

import {
  LayoutDashboard,
  UserRound,
  CalendarDays,
  BookOpen,
  ClipboardCheck,
  FileText,
  Clock3,
  MapPin,
  RefreshCw,
  ArrowUpRight,
  BookMarked,
  CalendarCheck,
  GraduationCap,
  AlertCircle,
  ChevronRight,
} from "lucide-react";

// --------------------------------------------------
// TYPES
// --------------------------------------------------

type DayOfWeek =
  | "MONDAY"
  | "TUESDAY"
  | "WEDNESDAY"
  | "THURSDAY"
  | "FRIDAY"
  | "SATURDAY";

interface FacultySubject {
  assignmentId: number;
  subjectId: number;
  name: string;
  code: string;
  credits: number;
  semester: number;
  departmentId: number;
  departmentName: string;
  assignedAt: string;
}

interface FacultySubjectsResponse {
  success: boolean;
  count: number;
  subjects: FacultySubject[];
}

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

// --------------------------------------------------
// CONSTANTS
// --------------------------------------------------

const DAYS: DayOfWeek[] = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
];

const DAY_LABELS: Record<DayOfWeek, string> = {
  MONDAY: "Monday",
  TUESDAY: "Tuesday",
  WEDNESDAY: "Wednesday",
  THURSDAY: "Thursday",
  FRIDAY: "Friday",
  SATURDAY: "Saturday",
};

const navigation: DashboardNavItem[] = [
  { label: "Overview", path: "/faculty", icon: LayoutDashboard },
  { label: "My Profile", path: "/faculty/profile", icon: UserRound },
  { label: "My Timetable", path: "/faculty/timetable", icon: CalendarDays },
  { label: "My Subjects", path: "/faculty/subjects", icon: BookOpen },
 
  {
    label: "Student Attendance",
    path: "/faculty/attendance",
    icon: ClipboardCheck,
  },
  { label: "Marks Management", path: "/faculty/marks", icon: FileText },
   {
  label: "My Courses",
  path: "/faculty/courses",
  icon: BookOpen,
},
];

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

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

const formatTime = (time: string) => {
  const [hours, minutes] = time.split(":").map(Number);
  const period = hours >= 12 ? "PM" : "AM";
  const formattedHours = hours % 12 || 12;

  return `${formattedHours}:${String(minutes).padStart(2, "0")} ${period}`;
};

const formatDay = (day: DayOfWeek) => DAY_LABELS[day];

const getMinutes = (time: string) => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

const getErrorMessage = (error: unknown) => {
  const err = error as AxiosError<{ message?: string }>;
  return (
    err.response?.data?.message ??
    "Unable to load faculty dashboard data."
  );
};

// --------------------------------------------------
// MAIN COMPONENT
// --------------------------------------------------

const FacultyDashboard = () => {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();

  // Assigned subjects
  const {
    data: subjectData,
    isLoading: subjectsLoading,
    isError: subjectsError,
    error: subjectError,
    refetch: refetchSubjects,
  } = useQuery<FacultySubjectsResponse, AxiosError>({
    queryKey: ["faculty", "subjects"],
    queryFn: async () => {
      const response = await api.get<FacultySubjectsResponse>(
        "/faculty/subjects"
      );
      return response.data;
    },
  });

  // Faculty timetable
  const {
    data: timetableData,
    isLoading: timetableLoading,
    isError: timetableError,
    error: timetableErrorMessage,
    refetch: refetchTimetable,
  } = useQuery<FacultyTimetableResponse, AxiosError>({
    queryKey: ["faculty", "timetable"],
    queryFn: async () => {
      const response = await api.get<FacultyTimetableResponse>(
        "/faculty/timetable"
      );
      return response.data;
    },
  });

  const subjects = subjectData?.subjects ?? [];
  const allTimetables = timetableData?.timetables ?? [];

  const activeTimetables = useMemo(
    () => allTimetables.filter((item) => item.isActive),
    [allTimetables]
  );

  const today = getToday();

  // Today's classes
  const todayClasses = useMemo(() => {
    if (!today) return [];

    return activeTimetables
      .filter((item) => item.dayOfWeek === today)
      .sort(
        (a, b) => getMinutes(a.startTime) - getMinutes(b.startTime)
      );
  }, [activeTimetables, today]);

  // Next upcoming classes in the weekly timetable
  const upcomingClasses = useMemo(() => {
    if (!today) return [];

    const currentDayIndex = DAYS.indexOf(today);
    const currentMinutes =
      new Date().getHours() * 60 + new Date().getMinutes();

    return [...activeTimetables]
      .map((item) => {
        const classDayIndex = DAYS.indexOf(item.dayOfWeek);

        let dayOffset =
          (classDayIndex - currentDayIndex + DAYS.length) % DAYS.length;

        const startMinutes = getMinutes(item.startTime);

        if (dayOffset === 0 && startMinutes <= currentMinutes) {
          dayOffset = DAYS.length;
        }

        return { ...item, dayOffset };
      })
      .sort((a, b) => {
        if (a.dayOffset !== b.dayOffset) {
          return a.dayOffset - b.dayOffset;
        }

        return getMinutes(a.startTime) - getMinutes(b.startTime);
      })
      .slice(0, 4);
  }, [activeTimetables, today]);

  // Weekly class distribution
  const weeklySchedule = useMemo(
    () =>
      DAYS.map((day) => ({
        day,
        count: activeTimetables.filter(
          (item) => item.dayOfWeek === day
        ).length,
      })),
    [activeTimetables]
  );

  const maxClasses = Math.max(
    ...weeklySchedule.map((item) => item.count),
    1
  );

  const semesters = new Set(subjects.map((item) => item.semester));

  const isLoading = subjectsLoading || timetableLoading;
  const hasError = subjectsError || timetableError;

  const refreshDashboard = () => {
    refetchSubjects();
    refetchTimetable();
  };

  return (
    <DashboardLayout
      portalLabel="Faculty Portal"
      pageTitle="Dashboard Overview"
      userName={user?.fullName ?? "Faculty"}
      roleLabel="Faculty"
      navigation={navigation}
      onLogout={logout}
    >
      <div className="mx-auto max-w-[1600px] space-y-8 p-5 sm:p-8">

        {/* WELCOME SECTION */}
        <section className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-2 text-sm font-medium text-cyan-300">
              Faculty Workspace
            </p>

            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Welcome back, {user?.fullName?.split(" ")[0] ?? "Faculty"}!
            </h1>

            <p className="mt-2 text-sm text-slate-400">
              Here's your teaching schedule and academic overview.
            </p>
          </div>

          <button
            type="button"
            onClick={refreshDashboard}
            disabled={isLoading}
            className="flex items-center gap-2 rounded-xl border border-slate-700 bg-[#101A2B] px-4 py-2.5 text-sm text-slate-300 transition hover:border-cyan-400/40 hover:text-cyan-300 disabled:opacity-50"
          >
            <RefreshCw
              size={15}
              className={isLoading ? "animate-spin" : ""}
            />
            Refresh Data
          </button>
        </section>

        {/* ERROR STATE */}
        {hasError && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-300">
            <div className="flex items-center gap-2">
              <AlertCircle size={18} />
              <span>
                {subjectsError
                  ? getErrorMessage(subjectError)
                  : getErrorMessage(timetableErrorMessage)}
              </span>
            </div>

            <button
              type="button"
              onClick={refreshDashboard}
              className="font-medium underline"
            >
              Try again
            </button>
          </div>
        )}

        {/* STATISTICS */}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-white">
                Academic Overview
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Your current teaching responsibilities.
              </p>
            </div>

            <span className="text-xs text-slate-500">
              Live academic data
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              icon={BookOpen}
              label="Assigned Subjects"
              value={subjectsLoading ? null : subjects.length}
              subtitle="Subjects assigned to you"
              iconStyle="bg-cyan-400/10 text-cyan-300"
            />

            <StatCard
              icon={CalendarDays}
              label="Weekly Classes"
              value={timetableLoading ? null : activeTimetables.length}
              subtitle="Active scheduled lectures"
              iconStyle="bg-violet-400/10 text-violet-300"
            />

            <StatCard
              icon={CalendarCheck}
              label="Today's Classes"
              value={timetableLoading ? null : todayClasses.length}
              subtitle={today ? formatDay(today) : "Sunday"}
              iconStyle="bg-blue-400/10 text-blue-300"
            />

            <StatCard
              icon={GraduationCap}
              label="Semesters"
              value={subjectsLoading ? null : semesters.size}
              subtitle="Semesters with assigned subjects"
              iconStyle="bg-amber-400/10 text-amber-300"
            />
          </div>
        </section>

        {/* TODAY + UPCOMING CLASSES */}
        <section className="grid gap-5 xl:grid-cols-5">

          {/* TODAY'S SCHEDULE */}
          <div className="rounded-2xl border border-[#26364B] bg-[#101A2B] p-5 xl:col-span-3 sm:p-6">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <CalendarDays size={19} className="text-cyan-400" />
                  <h2 className="font-semibold text-white">
                    Today's Schedule
                  </h2>
                </div>

                <p className="mt-1 text-xs text-slate-500">
                  Your scheduled lectures for today.
                </p>
              </div>

              <button
                type="button"
                onClick={() => navigate("/faculty/timetable")}
                className="flex items-center gap-1 text-xs font-medium text-cyan-400 hover:text-cyan-300"
              >
                Full Timetable
                <ArrowUpRight size={14} />
              </button>
            </div>

            {timetableLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="h-20 animate-pulse rounded-xl bg-slate-800/70"
                  />
                ))}
              </div>
            ) : todayClasses.length > 0 ? (
              <div className="space-y-3">
                {todayClasses.map((item, index) => {
                  const isNext =
                    today === getToday() &&
                    getMinutes(item.endTime) >
                      new Date().getHours() * 60 +
                        new Date().getMinutes();

                  return (
                    <div
                      key={item.id}
                      className="flex items-center gap-4 rounded-xl border border-slate-800 bg-[#0C1728] p-4 transition hover:border-cyan-500/30"
                    >
                      <div className="flex min-w-[76px] flex-col items-center justify-center rounded-lg bg-cyan-400/10 px-2 py-3 text-center">
                        <span className="text-sm font-bold text-cyan-300">
                          {formatTime(item.startTime)}
                        </span>
                        <span className="mt-1 text-[10px] text-slate-500">
                          {formatTime(item.endTime)}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-sm font-semibold text-white">
                          {item.subjectName}
                        </h3>

                        <p className="mt-1 text-xs text-slate-400">
                          {item.subjectCode} · Semester {item.semester}
                        </p>

                        <div className="mt-2 flex items-center gap-1 text-xs text-slate-500">
                          <MapPin size={12} />
                          {item.roomNumber || "Room not assigned"}
                        </div>
                      </div>

                      {isNext && index === 0 && (
                        <span className="hidden rounded-full bg-emerald-400/10 px-2.5 py-1 text-[10px] font-medium text-emerald-300 sm:inline-flex">
                          Upcoming
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <EmptyState
                icon={CalendarCheck}
                title="No classes scheduled today"
                description="Your timetable does not contain any active lectures for today."
              />
            )}
          </div>

          {/* UPCOMING CLASSES */}
          <div className="rounded-2xl border border-[#26364B] bg-[#101A2B] p-5 xl:col-span-2 sm:p-6">
            <div className="mb-6 flex items-center gap-2">
              <Clock3 size={19} className="text-violet-400" />
              <div>
                <h2 className="font-semibold text-white">
                  Upcoming Classes
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Next scheduled lectures.
                </p>
              </div>
            </div>

            {timetableLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="h-16 animate-pulse rounded-xl bg-slate-800/70"
                  />
                ))}
              </div>
            ) : upcomingClasses.length > 0 ? (
              <div className="space-y-4">
                {upcomingClasses.map((item) => (
                  <div
                    key={item.id}
                    className="flex gap-3 border-b border-slate-800 pb-4 last:border-0 last:pb-0"
                  >
                    <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-violet-400/10">
                      <CalendarDays
                        size={17}
                        className="text-violet-300"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-white">
                        {item.subjectName}
                      </p>

                      <p className="mt-1 text-xs text-slate-400">
                        {item.dayOffset === 0
                          ? "Today"
                          : item.dayOffset === 1
                            ? "Tomorrow"
                            : formatDay(item.dayOfWeek)}
                        {" · "}
                        {formatTime(item.startTime)}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {item.roomNumber || "Room not assigned"}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={Clock3}
                title="No upcoming classes"
                description="No active lectures are available in your timetable."
              />
            )}
          </div>
        </section>

        {/* WEEKLY SCHEDULE */}
        <section className="rounded-2xl border border-[#26364B] bg-[#101A2B] p-5 sm:p-6">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <CalendarCheck size={19} className="text-cyan-400" />
                <h2 className="font-semibold text-white">
                  Weekly Teaching Schedule
                </h2>
              </div>

              <p className="mt-1 text-xs text-slate-500">
                Distribution of your scheduled classes across the week.
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate("/faculty/timetable")}
              className="text-xs font-medium text-cyan-400 hover:text-cyan-300"
            >
              View timetable →
            </button>
          </div>

          {timetableLoading ? (
            <div className="h-32 animate-pulse rounded-xl bg-slate-800/70" />
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {weeklySchedule.map((item) => (
                <div
                  key={item.day}
                  className={`rounded-xl border p-4 ${
                    item.day === today
                      ? "border-cyan-400/30 bg-cyan-400/5"
                      : "border-slate-800 bg-[#0C1728]"
                  }`}
                >
                  <p className="text-xs font-medium text-slate-400">
                    {DAY_LABELS[item.day].slice(0, 3)}
                  </p>

                  <p className="mt-2 text-2xl font-bold text-white">
                    {item.count}
                  </p>

                  <p className="mt-1 text-[10px] text-slate-500">
                    {item.count === 1 ? "Class" : "Classes"}
                  </p>

                  <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-slate-700">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-500 transition-all"
                      style={{
                        width: `${(item.count / maxClasses) * 100}%`,
                      }}
                    />
                  </div>

                  {item.day === today && (
                    <span className="mt-3 inline-block text-[10px] font-semibold text-cyan-300">
                      TODAY
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ASSIGNED SUBJECTS */}
        <section>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold text-white">
                My Assigned Subjects
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Subjects allocated to your faculty account.
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate("/faculty/subjects")}
              className="flex items-center gap-1 text-xs font-medium text-cyan-400 hover:text-cyan-300"
            >
              View All Subjects
              <ChevronRight size={15} />
            </button>
          </div>

          {subjectsLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-36 animate-pulse rounded-2xl bg-[#101A2B]"
                />
              ))}
            </div>
          ) : subjects.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {subjects.slice(0, 6).map((subject) => (
                <div
                  key={subject.assignmentId}
                  className="group rounded-2xl border border-[#26364B] bg-[#101A2B] p-5 transition hover:-translate-y-0.5 hover:border-cyan-500/40"
                >
                  <div className="flex items-start justify-between">
                    <div className="rounded-xl bg-cyan-400/10 p-3 text-cyan-300">
                      <BookMarked size={21} />
                    </div>

                    <span className="rounded-lg border border-violet-400/20 bg-violet-400/10 px-2.5 py-1 text-[10px] font-medium text-violet-300">
                      Semester {subject.semester}
                    </span>
                  </div>

                  <h3 className="mt-4 font-semibold text-white">
                    {subject.name}
                  </h3>

                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                    <span>{subject.code}</span>
                    <span>•</span>
                    <span>{subject.credits} Credits</span>
                  </div>

                  <p className="mt-3 truncate text-xs text-slate-400">
                    {subject.departmentName}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={BookOpen}
              title="No subjects assigned"
              description="Your assigned subjects will appear here once the administrator allocates them."
            />
          )}
        </section>

        {/* FACULTY SERVICES */}
        <section>
          <div className="mb-5">
            <h2 className="font-semibold text-white">
              Faculty Services
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Quick access to your academic responsibilities.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <QuickAction
              icon={CalendarDays}
              title="My Timetable"
              description="View your weekly lecture schedule."
              onClick={() => navigate("/faculty/timetable")}
            />

            <QuickAction
              icon={BookOpen}
              title="My Subjects"
              description="View your assigned subjects."
              onClick={() => navigate("/faculty/subjects")}
            />

            <QuickAction
              icon={ClipboardCheck}
              title="Student Attendance"
              description="Mark and manage student attendance."
              onClick={() => navigate("/faculty/attendance")}
            />

            <QuickAction
              icon={FileText}
              title="Marks Management"
              description="Manage student assessment marks."
              onClick={() => navigate("/faculty/marks")}
            />
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
};

// --------------------------------------------------
// REUSABLE COMPONENTS
// --------------------------------------------------

const StatCard = ({
  icon: Icon,
  label,
  value,
  subtitle,
  iconStyle,
}: {
  icon: React.ElementType;
  label: string;
  value: number | null;
  subtitle: string;
  iconStyle: string;
}) => (
  <article className="rounded-2xl border border-[#26364B] bg-[#101A2B] p-5 transition hover:-translate-y-0.5 hover:border-slate-700">
    <div className="flex items-start justify-between">
      <div className={`rounded-xl p-3 ${iconStyle}`}>
        <Icon size={21} />
      </div>
      <ArrowUpRight size={18} className="text-slate-600" />
    </div>

    <p className="mt-5 text-sm text-slate-400">{label}</p>

    <p className="mt-1 text-3xl font-bold tracking-tight text-white">
      {value === null ? (
        <span className="inline-block h-9 w-14 animate-pulse rounded bg-slate-700" />
      ) : (
        value.toLocaleString()
      )}
    </p>

    <p className="mt-2 text-xs text-slate-500">{subtitle}</p>
  </article>
);

const EmptyState = ({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
}) => (
  <div className="flex min-h-[180px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-[#0C1728]/50 px-5 text-center">
    <div className="rounded-xl bg-slate-800 p-3 text-slate-400">
      <Icon size={22} />
    </div>

    <h3 className="mt-3 text-sm font-semibold text-slate-200">
      {title}
    </h3>

    <p className="mt-1 max-w-sm text-xs leading-5 text-slate-500">
      {description}
    </p>
  </div>
);

const QuickAction = ({
  icon: Icon,
  title,
  description,
  onClick,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  onClick: () => void;
}) => (
  <button
    type="button"
    onClick={onClick}
    className="group flex w-full items-center gap-4 rounded-2xl border border-[#26364B] bg-[#101A2B] p-5 text-left transition hover:-translate-y-0.5 hover:border-cyan-500/40 hover:bg-[#132238]"
  >
    <div className="rounded-xl bg-cyan-500/10 p-3 text-cyan-400 transition group-hover:bg-cyan-500/20">
      <Icon size={21} />
    </div>

    <div className="min-w-0 flex-1">
      <h3 className="font-semibold text-white">{title}</h3>
      <p className="mt-1 text-xs leading-5 text-slate-500">
        {description}
      </p>
    </div>

    <ArrowUpRight
      size={17}
      className="shrink-0 text-slate-600 transition group-hover:text-cyan-400"
    />
  </button>
);

export default FacultyDashboard;
