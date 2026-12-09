import { useQuery } from "@tanstack/react-query";
import {
  GraduationCap,
  Users,
  Building2,
  BookOpen,
  ArrowUpRight,
  RefreshCw,
  Search,
  Bell,
  ChevronDown,
  LayoutDashboard,
  ShieldCheck,
  UserRound,
  Layers3,
  CalendarDays,
  ClipboardCheck,
  FileText,
  Settings,
  LogOut,
  Menu,
  Activity,
} from "lucide-react";

import { getAdminDashboardData } from "./adminApi";
import { useAuthStore } from "@/stores/authStore";
import { useNavigate } from "react-router-dom";

const navigation = [
  { label: "Overview", icon: LayoutDashboard, path: "/admin", active: true },
  { label: "Students", icon: GraduationCap, path: "/admin/students" },
  { label: "Faculty", icon: UserRound, path: "/admin/faculty" },
  { label: "Departments", icon: Building2, path: "/admin/departments" },
  { label: "Subjects", icon: BookOpen, path: "/admin/subjects" },
  { label: "Timetable", icon: CalendarDays, path: "/admin/timetable" },
  { label: "Attendance", icon: ClipboardCheck, path: "/admin/attendance" },
  { label: "Marks & Results", icon: FileText, path: "/admin/marks" },
  {
  label: "Access Control",
  icon: ShieldCheck,
  path: "/admin/access-control",
},
];

export default function AdminDashboard() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: getAdminDashboardData,
  });

  const stats = [
    {
      label: "Total Students",
      value: data?.totalStudents,
      subtitle: `${data?.activeStudents ?? 0} active students`,
      icon: GraduationCap,
      color: "cyan",
    },
    {
      label: "Total Faculty",
      value: data?.totalFaculty,
      subtitle: `${data?.activeFaculty ?? 0} active faculty`,
      icon: Users,
      color: "blue",
    },
    {
      label: "Departments",
      value: data?.totalDepartments,
      subtitle: "Academic departments",
      icon: Building2,
      color: "violet",
    },
    {
      label: "Total Subjects",
      value: data?.totalSubjects,
      subtitle: "Registered subjects",
      icon: BookOpen,
      color: "amber",
    },
  ];

  const colorStyles: Record<string, string> = {
    cyan: "bg-cyan-400/10 text-cyan-300 ring-cyan-400/20",
    blue: "bg-blue-400/10 text-blue-300 ring-blue-400/20",
    violet: "bg-violet-400/10 text-violet-300 ring-violet-400/20",
    amber: "bg-amber-400/10 text-amber-300 ring-amber-400/20",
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
              <p className="text-xs text-slate-500">Administration</p>
            </div>
          </div>

          <div className="px-4 pt-7">
            <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
              Main Menu
            </p>

            <nav className="space-y-1">
              {navigation.map(({ label, icon: Icon, active, path }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => navigate(path)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${
                    active
                      ? "border border-cyan-400/10 bg-cyan-400/10 font-medium text-cyan-300"
                      : "text-slate-500 hover:bg-white/5"
                  }`}
                >
                  <Icon size={18} />
                  {label}
                  {active && (
                    <span className="ml-auto h-1.5 w-1.5 rounded-full bg-cyan-300" />
                  )}
                </button>
              ))}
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
              onClick={logout}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-rose-400 hover:bg-rose-400/10"
            >
              <LogOut size={18} />
              Sign out
            </button>
          </div>
        </aside>

        {/* Main content */}
        <main className="min-w-0 flex-1">
          {/* Topbar */}
          <header className="sticky top-0 z-10 flex h-20 items-center justify-between border-b border-slate-800 bg-[#080E1B]/90 px-5 backdrop-blur-xl sm:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                className="text-slate-400 lg:hidden"
                aria-label="Menu"
              >
                <Menu size={22} />
              </button>

              <div>
                <p className="text-xs text-slate-500">Administration</p>
                <h2 className="text-sm font-semibold sm:text-base">
                  Dashboard Overview
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-3 sm:gap-5">
              <div className="hidden items-center gap-2 rounded-xl border border-slate-700 bg-[#101A2B] px-3 py-2 md:flex">
                <Search size={16} className="text-slate-500" />
                <input
                  placeholder="Search..."
                  className="w-36 bg-transparent text-sm outline-none placeholder:text-slate-500"
                />
              </div>

              <button
                type="button"
                className="relative rounded-xl border border-slate-700 p-2.5 text-slate-400 hover:text-cyan-300"
                aria-label="Notifications"
              >
                <Bell size={18} />
                <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-cyan-400" />
              </button>

              <div className="flex items-center gap-2 border-l border-slate-800 pl-3 sm:pl-5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 text-sm font-bold text-white">
                  {user?.fullName?.charAt(0) ?? "A"}
                </div>

                <div className="hidden sm:block">
                  <p className="max-w-32 truncate text-sm font-medium">
                    {user?.fullName}
                  </p>
                  <p className="text-xs text-slate-500">Administrator</p>
                </div>

                <ChevronDown
                  size={15}
                  className="hidden text-slate-500 sm:block"
                />
              </div>
            </div>
          </header>

          <div className="mx-auto max-w-[1600px] space-y-8 p-5 sm:p-8">
            {/* Welcome */}
            <section className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="mb-2 text-sm text-cyan-300">
                  Welcome back, Administrator
                </p>
                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  Campus Overview
                </h1>
                <p className="mt-2 text-sm text-slate-400">
                  Here's what's happening across your institution.
                </p>
              </div>

              <button
                type="button"
                onClick={() => refetch()}
                className="flex items-center gap-2 rounded-xl border border-slate-700 bg-[#101A2B] px-4 py-2.5 text-sm text-slate-300 transition hover:border-cyan-400/40 hover:text-cyan-300"
              >
                <RefreshCw size={15} />
                Refresh data
              </button>
            </section>

            {/* Error */}
            {isError && (
              <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-300">
                Unable to load dashboard data. Check that the backend is running
                and your admin session is valid.
                <button
                  type="button"
                  onClick={() => refetch()}
                  className="ml-2 underline"
                >
                  Retry
                </button>
              </div>
            )}

            {/* Statistics */}
            <section>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-semibold">Institution Statistics</h2>
                <span className="text-xs text-slate-500">
                  Live data from backend
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {stats.map((stat) => {
                  const Icon = stat.icon;

                  return (
                    <article
                      key={stat.label}
                      className="rounded-2xl border border-slate-800 bg-[#101A2B] p-5 transition hover:-translate-y-0.5 hover:border-slate-700"
                    >
                      <div className="flex items-start justify-between">
                        <div
                          className={`rounded-xl p-3 ring-1 ${colorStyles[stat.color]}`}
                        >
                          <Icon size={21} />
                        </div>
                        <ArrowUpRight size={18} className="text-slate-600" />
                      </div>

                      <p className="mt-5 text-sm text-slate-400">
                        {stat.label}
                      </p>

                      <p className="mt-1 text-3xl font-bold tracking-tight">
                        {isLoading ? (
                          <span className="inline-block h-9 w-16 animate-pulse rounded bg-slate-700" />
                        ) : (
                          (stat.value ?? 0).toLocaleString()
                        )}
                      </p>

                      <p className="mt-2 text-xs text-slate-500">
                        {isLoading ? "Loading..." : stat.subtitle}
                      </p>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Lower section */}
            <section className="grid gap-5 xl:grid-cols-3">
              <div className="rounded-2xl border border-slate-800 bg-[#101A2B] p-6 xl:col-span-2">
                <div className="mb-6 flex items-center justify-between">
                  <div>
                    <h2 className="font-semibold">Academic Structure</h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Department and subject overview
                    </p>
                  </div>
                  <Layers3 size={20} className="text-cyan-300" />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-800 bg-[#0B1423] p-5">
                    <div className="flex items-center gap-2 text-sm text-slate-400">
                      <Building2 size={17} className="text-violet-300" />
                      Departments
                    </div>
                    <p className="mt-3 text-2xl font-bold">
                      {isLoading ? "—" : (data?.totalDepartments ?? 0)}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-[#0B1423] p-5">
                    <div className="flex items-center gap-2 text-sm text-slate-400">
                      <BookOpen size={17} className="text-cyan-300" />
                      Subjects
                    </div>
                    <p className="mt-3 text-2xl font-bold">
                      {isLoading ? "—" : (data?.totalSubjects ?? 0)}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex items-center gap-3 rounded-xl border border-cyan-400/10 bg-cyan-400/[0.04] p-4">
                  <Activity size={19} className="shrink-0 text-cyan-300" />
                  <p className="text-xs leading-5 text-slate-400">
                    Statistics are calculated from the current department,
                    subject and user records.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-[#101A2B] p-6">
                <h2 className="font-semibold">Quick Summary</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Current institution records
                </p>

                <div className="mt-6 space-y-5">
                  {[
                    {
                      label: "Active Students",
                      value: data?.activeStudents,
                      color: "bg-cyan-400",
                    },
                    {
                      label: "Active Faculty",
                      value: data?.activeFaculty,
                      color: "bg-blue-400",
                    },
                    {
                      label: "Total Departments",
                      value: data?.totalDepartments,
                      color: "bg-violet-400",
                    },
                  ].map((item) => (
                    <div key={item.label}>
                      <div className="mb-2 flex justify-between text-sm">
                        <span className="text-slate-400">{item.label}</span>
                        <span className="font-semibold">
                          {isLoading ? "—" : (item.value ?? 0)}
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
                        <div
                          className={`h-full rounded-full ${item.color}`}
                          style={{
                            width: item.value && item.value > 0 ? "100%" : "0%",
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <p className="mt-6 border-t border-slate-800 pt-4 text-xs leading-5 text-slate-500">
                  More analytics will be added as the attendance and academic
                  reporting screens are integrated.
                </p>
              </div>
            </section>

            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-5 text-xs text-slate-600">
              <span>College ERP · Administration Portal</span>
              <span>Midnight Campus Theme</span>
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}
