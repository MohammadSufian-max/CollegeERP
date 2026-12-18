
import { useQuery } from "@tanstack/react-query";

import DashboardLayout from "@/components/layouts/DashboardLayout";
import type { DashboardNavItem } from "@/components/layouts/DashboardSidebar";


import {
  GraduationCap,
  Users,
  Building2,
  BookOpen,
  RefreshCw,
  LayoutDashboard,
  ShieldCheck,
  Layers3,
  CalendarDays,
  ClipboardCheck,
  FileText,
  Activity,
  UsersRound,
  TrendingUp,
} from "lucide-react";

import { getAdminDashboardData } from "./adminApi";
import { useAuthStore } from "@/stores/authStore";

const navigation: DashboardNavItem[] = [
  { label: "Overview", path: "/admin", icon: LayoutDashboard },
  { label: "Students", path: "/admin/students", icon: Users },
  { label: "Faculty", path: "/admin/faculty", icon: GraduationCap },
  { label: "Departments", path: "/admin/departments", icon: Building2 },
  { label: "Subjects", path: "/admin/subjects", icon: BookOpen },
  { label: "Courses", path: "/admin/courses", icon: BookOpen },
  {
  label: "Enrolled Students",
  path: "/admin/enrolled-students",
  icon: UsersRound,
},
  { label: "Timetable", path: "/admin/timetable", icon: CalendarDays },
  { label: "Attendance", path: "/admin/attendance", icon: ClipboardCheck },
  { label: "Marks & Results", path: "/admin/marks", icon: FileText },
  { label: "Access Control", path: "/admin/access-control", icon: ShieldCheck },
  
];

export default function AdminDashboard() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: getAdminDashboardData,
  });

  // Actual backend values
  const totalStudents = data?.totalStudents ?? 0;
  const activeStudents = data?.activeStudents ?? 0;

  const totalFaculty = data?.totalFaculty ?? 0;
  const activeFaculty = data?.activeFaculty ?? 0;

  const totalDepartments = data?.totalDepartments ?? 0;
  const totalSubjects = data?.totalSubjects ?? 0;

  // Active / inactive distribution
  const inactiveStudents = Math.max(0, totalStudents - activeStudents);
  const inactiveFaculty = Math.max(0, totalFaculty - activeFaculty);

  const totalUsers = totalStudents + totalFaculty;

  const chartSegments = [
    {
      label: "Active Students",
      value: activeStudents,
      color: "#22D3EE",
      dot: "bg-cyan-400",
    },
    {
      label: "Inactive Students",
      value: inactiveStudents,
      color: "#3B82F6",
      dot: "bg-blue-500",
    },
    {
      label: "Active Faculty",
      value: activeFaculty,
      color: "#A78BFA",
      dot: "bg-violet-400",
    },
    {
      label: "Inactive Faculty",
      value: inactiveFaculty,
      color: "#F59E0B",
      dot: "bg-amber-400",
    },
  ];

  // Dynamic donut chart calculation
  let currentPercentage = 0;

  const gradientStops = chartSegments.map((segment) => {
    const percentage =
      totalUsers > 0 ? (segment.value / totalUsers) * 100 : 0;

    const start = currentPercentage;
    currentPercentage += percentage;

    return `${segment.color} ${start}% ${currentPercentage}%`;
  });

  const donutBackground =
    totalUsers > 0
      ? `conic-gradient(${gradientStops.join(", ")})`
      : "#253449";

  const academicStats = [
    {
      label: "Departments",
      value: totalDepartments,
      icon: Building2,
      color: "text-violet-300",
      bg: "bg-violet-400/10",
    },
    {
      label: "Total Subjects",
      value: totalSubjects,
      icon: BookOpen,
      color: "text-cyan-300",
      bg: "bg-cyan-400/10",
    },
  ];

  const activePercentage = (active: number, total: number) =>
    total > 0 ? Math.round((active / total) * 100) : 0;

  return (
    <DashboardLayout
      portalLabel="Administration"
      pageTitle="Dashboard Overview"
      userName={user?.fullName ?? "Administrator"}
      roleLabel="Administrator"
      navigation={navigation}
      onLogout={logout}
    >
      <div className="mx-auto max-w-[1600px] space-y-8 p-5 sm:p-8">

        {/* Welcome Section */}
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
            disabled={isFetching}
            className="flex items-center gap-2 rounded-xl border border-slate-700 bg-[#101A2B] px-4 py-2.5 text-sm text-slate-300 transition hover:border-cyan-400/40 hover:text-cyan-300 disabled:opacity-50"
          >
            <RefreshCw
              size={15}
              className={isFetching ? "animate-spin" : ""}
            />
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

        {/* Main Analytics Section */}
        <section className="grid gap-5 xl:grid-cols-5">

          {/* Large Donut Chart */}
          <div className="rounded-2xl border border-slate-800 bg-[#101A2B] p-6 sm:p-8 xl:col-span-3">

            <div className="mb-8 flex items-center justify-between">
              <div>
                <h2 className="font-semibold">
                  User Distribution
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Active and inactive users across the institution
                </p>
              </div>

              <div className="rounded-xl bg-cyan-400/10 p-3 text-cyan-300">
                <Users size={21} />
              </div>
            </div>

            <div className="flex flex-col items-center justify-center gap-9 lg:flex-row lg:gap-12">

              {/* Donut */}
              <div className="relative flex h-[240px] w-[240px] shrink-0 items-center justify-center sm:h-[270px] sm:w-[270px]">

                <div
                  className="h-full w-full rounded-full p-[19px] shadow-[0_0_45px_rgba(34,211,238,0.08)]"
                  style={{ background: donutBackground }}
                  role="img"
                  aria-label={`User distribution: ${totalUsers} total users`}
                >
                  <div className="flex h-full w-full flex-col items-center justify-center rounded-full border border-slate-700/60 bg-[#101A2B]">
                    <span className="text-xs font-medium text-slate-400">
                      Total Users
                    </span>

                    <span className="mt-2 text-4xl font-bold tracking-tight text-white">
                      {isLoading
                        ? "—"
                        : totalUsers.toLocaleString()}
                    </span>

                    <span className="mt-1 text-xs text-slate-500">
                      Students & Faculty
                    </span>
                  </div>
                </div>
              </div>

              {/* Chart Legend */}
              <div className="w-full max-w-[260px] space-y-5">

                <div className="mb-5">
                  <p className="text-sm font-semibold text-slate-200">
                    Distribution Details
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    User account breakdown
                  </p>
                </div>

                {chartSegments.map((segment) => {
                  const percentage =
                    totalUsers > 0
                      ? ((segment.value / totalUsers) * 100).toFixed(1)
                      : "0.0";

                  return (
                    <div key={segment.label}>
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <span
                            className={`h-2.5 w-2.5 rounded-full ${segment.dot}`}
                          />

                          <span className="text-xs text-slate-400">
                            {segment.label}
                          </span>
                        </div>

                        <span className="text-sm font-semibold text-slate-200">
                          {isLoading
                            ? "—"
                            : segment.value.toLocaleString()}
                        </span>
                      </div>

                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full transition-all duration-700"
                          style={{
                            width: `${percentage}%`,
                            backgroundColor: segment.color,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}

              </div>
            </div>
          </div>

          {/* Academic Overview */}
          <div className="rounded-2xl border border-slate-800 bg-[#101A2B] p-6 sm:p-8 xl:col-span-2">

            <div className="mb-7 flex items-center justify-between">
              <div>
                <h2 className="font-semibold">
                  Academic Structure
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Institution academic records
                </p>
              </div>

              <Layers3 size={21} className="text-violet-300" />
            </div>

            <div className="space-y-5">

              {academicStats.map((stat) => {
                const Icon = stat.icon;

                return (
                  <div
                    key={stat.label}
                    className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#0B1423] p-5 transition hover:border-slate-700"
                  >
                    <div className="flex items-center gap-4">
                      <div className={`rounded-xl p-3 ${stat.bg}`}>
                        <Icon size={21} className={stat.color} />
                      </div>

                      <div>
                        <p className="text-sm text-slate-400">
                          {stat.label}
                        </p>

                        <p className="mt-1 text-xs text-slate-600">
                          Registered records
                        </p>
                      </div>
                    </div>

                    <p className="text-2xl font-bold text-white">
                      {isLoading
                        ? "—"
                        : stat.value.toLocaleString()}
                    </p>
                  </div>
                );
              })}

            </div>

            <div className="mt-6 rounded-xl border border-violet-400/10 bg-violet-400/[0.04] p-4">
              <div className="flex items-center gap-2">
                <Activity size={17} className="text-violet-300" />
                <span className="text-sm font-medium text-slate-300">
                  Academic Overview
                </span>
              </div>

              <p className="mt-2 text-xs leading-5 text-slate-500">
                Academic structure is based on the currently registered
                departments and subjects.
              </p>
            </div>

          </div>
        </section>

        {/* Active Users Analytics */}
        <section className="rounded-2xl border border-slate-800 bg-[#101A2B] p-6 sm:p-8">

          <div className="mb-7 flex items-center justify-between">
            <div>
              <h2 className="font-semibold">
                Account Activity Overview
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Active accounts compared with total registered accounts
              </p>
            </div>

            <TrendingUp size={21} className="text-cyan-300" />
          </div>

          <div className="grid gap-8 md:grid-cols-2">

            {[
              {
                label: "Students",
                active: activeStudents,
                total: totalStudents,
                icon: GraduationCap,
                color: "bg-cyan-400",
                text: "text-cyan-300",
              },
              {
                label: "Faculty",
                active: activeFaculty,
                total: totalFaculty,
                icon: Users,
                color: "bg-blue-400",
                text: "text-blue-300",
              },
            ].map((item) => {
              const Icon = item.icon;
              const percentage = activePercentage(
                item.active,
                item.total
              );

              return (
                <div key={item.label}>
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="rounded-xl bg-slate-800 p-3">
                        <Icon size={20} className={item.text} />
                      </div>

                      <div>
                        <p className="text-sm font-medium text-slate-200">
                          {item.label}
                        </p>

                        <p className="text-xs text-slate-500">
                          Account status
                        </p>
                      </div>
                    </div>

                    <span className={`text-xl font-bold ${item.text}`}>
                      {isLoading ? "—" : `${percentage}%`}
                    </span>
                  </div>

                  <div className="mb-2 flex justify-between text-xs">
                    <span className="text-slate-400">
                      Active: {isLoading ? "—" : item.active.toLocaleString()}
                    </span>

                    <span className="text-slate-500">
                      Total: {isLoading ? "—" : item.total.toLocaleString()}
                    </span>
                  </div>

                  <div className="h-3 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${item.color}`}
                      style={{
                        width: `${isLoading ? 0 : percentage}%`,
                      }}
                    />
                  </div>
                </div>
              );
            })}

          </div>
        </section>

        {/* Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-5 text-xs text-slate-600">
          <span>College ERP · Administration Portal</span>
          
        </footer>

      </div>
    </DashboardLayout>
  );
}
