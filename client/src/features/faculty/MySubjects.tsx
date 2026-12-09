import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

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
  BookMarked,
  RefreshCw,
  AlertCircle,
  ArrowLeft,
  Building2,
  Hash,
  Search,
} from "lucide-react";

// Filter form validation
const subjectFilterSchema = z.object({
  searchTerm: z.string().max(100, "Search is too long."),
  selectedSemester: z.string(),
});

type SubjectFilterValues = z.infer<typeof subjectFilterSchema>;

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

const navigation = [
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
];

const formatDate = (date: string) => {
  if (!date) return "N/A";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "N/A";

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const MySubjects = () => {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  // React Hook Form + Zod
  const {
    register,
    watch,
    reset,
    formState: { errors: formErrors },
  } = useForm<SubjectFilterValues>({
    resolver: zodResolver(subjectFilterSchema),
    defaultValues: {
      searchTerm: "",
      selectedSemester: "ALL",
    },
  });

  const searchTerm = watch("searchTerm");
  const selectedSemester = watch("selectedSemester");

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery<FacultySubjectsResponse, AxiosError>({
    queryKey: ["faculty", "subjects"],
    queryFn: async () => {
      const response = await api.get<FacultySubjectsResponse>(
        "/faculty/subjects",
      );
      return response.data;
    },
  });

  const subjects = data?.subjects ?? [];

  const initials =
    user?.fullName
      ?.split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() ?? "F";

  const semesters = useMemo(
    () =>
      [...new Set(subjects.map((subject) => subject.semester))].sort(
        (a, b) => a - b,
      ),
    [subjects],
  );

  const filteredSubjects = useMemo(() => {
    return subjects.filter((subject) => {
      const search = searchTerm.toLowerCase();

      const matchesSearch =
        subject.name.toLowerCase().includes(search) ||
        subject.code.toLowerCase().includes(search) ||
        subject.departmentName.toLowerCase().includes(search);

      const matchesSemester =
        selectedSemester === "ALL" ||
        subject.semester.toString() === selectedSemester;

      return matchesSearch && matchesSemester;
    });
  }, [subjects, searchTerm, selectedSemester]);

  const totalCredits = subjects.reduce(
    (total, subject) => total + Number(subject.credits || 0),
    0,
  );

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-[#080E1B] text-slate-100">
      <div className="flex min-h-screen">
        {/* Sidebar - Same as MyTimetable */}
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
                const active = path === "/faculty/subjects";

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
          {/* Header - Exact structure from MyTimetable */}
          <header className="sticky top-0 z-10 flex h-20 items-center justify-between border-b border-slate-800 bg-[#080E1B]/90 px-5 backdrop-blur-xl sm:px-8">
            <div>
              <p className="text-xs text-slate-500">Faculty Portal</p>
              <h2 className="text-sm font-semibold sm:text-base">
                My Subjects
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

          {/* Page Content */}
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

                <h1 className="text-2xl font-bold text-white">My Subjects</h1>
                <p className="mt-1 text-sm text-slate-500">
                  View all subjects assigned to you and their details.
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
                  Loading your assigned subjects...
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
                  Unable to load subjects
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
                <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  <StatCard
                    icon={BookOpen}
                    label="Assigned Subjects"
                    value={String(subjects.length)}
                    description="Total subjects assigned to you"
                  />

                  <StatCard
                    icon={BookMarked}
                    label="Total Credits"
                    value={String(totalCredits)}
                    description="Combined credits of assigned subjects"
                  />

                  <StatCard
                    icon={GraduationCap}
                    label="Semesters Covered"
                    value={String(semesters.length)}
                    description="Different semesters represented"
                  />
                </section>

                {/* Search and Filters */}
                <section className="rounded-2xl border border-[#26364B] bg-[#101A2B] p-5">
                  <div className="flex flex-col gap-4 md:flex-row md:items-center">
                    <div className="relative flex-1">
                      <Search
                        size={18}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                      />
                      <input
                        type="text"
                        {...register("searchTerm")}
                        placeholder="Search subject, code or department..."
                        className="w-full rounded-xl border border-slate-700 bg-[#0D1626] py-3 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-500/50"
                      />

                      {formErrors.searchTerm && (
                        <p className="mt-1 text-xs text-rose-400">
                          {formErrors.searchTerm.message}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      <label className="whitespace-nowrap text-sm text-slate-400">
                        Semester
                      </label>

                      <select
                        {...register("selectedSemester")}
                        className="min-w-[145px] rounded-xl border border-slate-700 bg-[#0D1626] px-4 py-3 text-sm text-slate-300 outline-none focus:border-cyan-500/50"
                      >
                        <option value="ALL">All Semesters</option>
                        {semesters.map((semester) => (
                          <option key={semester} value={String(semester)}>
                            Semester {semester}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </section>

                {/* Subjects List */}
                <section>
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-semibold text-white">
                        Assigned Subjects
                      </h2>
                      <p className="mt-1 text-xs text-slate-500">
                        {filteredSubjects.length} subject(s) found
                      </p>
                    </div>
                  </div>

                  {filteredSubjects.length > 0 ? (
                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                      {filteredSubjects.map((subject) => (
                        <article
                          key={subject.assignmentId}
                          className="overflow-hidden rounded-2xl border border-[#26364B] bg-[#101A2B] transition hover:border-cyan-500/30"
                        >
                          <div className="border-b border-slate-800 px-5 py-4">
                            <div className="flex items-start justify-between gap-3">
                              <div className="rounded-xl bg-cyan-500/10 p-3 text-cyan-400">
                                <BookOpen size={21} />
                              </div>

                              <span className="rounded-full border border-cyan-500/20 bg-cyan-500/10 px-3 py-1.5 text-xs font-medium text-cyan-300">
                                Semester {subject.semester}
                              </span>
                            </div>

                            <h3 className="mt-4 min-h-12 text-base font-semibold text-white">
                              {subject.name}
                            </h3>

                            <p className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                              <Hash size={14} />
                              {subject.code}
                            </p>
                          </div>

                          <div className="space-y-4 p-5">
                            <DetailItem
                              icon={BookMarked}
                              label="Credits"
                              value={String(subject.credits)}
                            />

                            <DetailItem
                              icon={Building2}
                              label="Department"
                              value={subject.departmentName}
                            />

                            <div className="flex items-center justify-between border-t border-slate-800 pt-4">
                              <span className="text-xs text-slate-500">
                                Assigned On
                              </span>
                              <span className="text-xs font-medium text-slate-300">
                                {formatDate(subject.assignedAt)}
                              </span>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-slate-800 bg-[#101A2B] p-6 text-center">
                      <div className="rounded-2xl bg-slate-800/70 p-4 text-slate-500">
                        <BookOpen size={30} />
                      </div>

                      <h3 className="mt-4 font-semibold text-white">
                        {subjects.length === 0
                          ? "No subjects assigned"
                          : "No matching subjects"}
                      </h3>

                      <p className="mt-2 max-w-md text-sm text-slate-500">
                        {subjects.length === 0
                          ? "No subjects have been assigned to your account yet. Please contact the administrator."
                          : "Try changing your search term or semester filter."}
                      </p>

                      {(searchTerm || selectedSemester !== "ALL") && (
                        <button
                          type="button"
                          onClick={() =>
                            reset({
                              searchTerm: "",
                              selectedSemester: "ALL",
                            })
                          }
                          className="mt-4 text-sm font-medium text-cyan-400 hover:text-cyan-300"
                        >
                          Clear Filters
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

export default MySubjects;