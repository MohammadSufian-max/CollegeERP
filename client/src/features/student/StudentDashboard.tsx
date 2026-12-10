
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
  Clock3,
  CalendarCheck,
  ArrowUpRight,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";
import { useState } from "react";

import DashboardSidebar from "@/components/layouts/DashboardSidebar";
import DashboardHeader from "@/components/layouts/DashboardHeader";
import type { DashboardNavItem } from "@/components/layouts/DashboardSidebar";

const navigation: DashboardNavItem[] = [
  {
    label: "Overview",
    icon: LayoutDashboard,
    path: "/student",
  },
  {
    label: "My Profile",
    icon: UserRound,
    path: "/student/profile",
  },
  {
    label: "My Timetable",
    icon: CalendarDays,
    path: "/student/timetable",
  },
  {
    label: "My Attendance",
    icon: ClipboardCheck,
    path: "/student/attendance",
  },
  {
    label: "Marks & Results",
    icon: FileText,
    path: "/student/marks",
  },
];

const quickLinks = [
  {
    label: "My Profile",
    description: "View your personal and account information",
    icon: UserRound,
    path: "/student/profile",
    color: "cyan",
  },
  {
    label: "My Timetable",
    description: "Check your daily class schedule",
    icon: CalendarDays,
    path: "/student/timetable",
    color: "blue",
  },
  {
    label: "My Attendance",
    description: "View your attendance records",
    icon: CalendarCheck,
    path: "/student/attendance",
    color: "violet",
  },
  {
    label: "Marks & Results",
    description: "View published examination results",
    icon: BookOpen,
    path: "/student/marks",
    color: "amber",
  },
];

export default function StudentDashboard() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();
const [mobileOpen, setMobileOpen] = useState(false);

const handleLogout = () => {
  logout();
  navigate("/login");
};
  const firstName = user?.fullName?.split(" ")[0] ?? "Student";
  const initials =
    user?.fullName
      ?.split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() ?? "S";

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
        <DashboardSidebar
  portalLabel="Student"
  navigation={navigation}
  mobileOpen={mobileOpen}
  onCloseMobile={() => setMobileOpen(false)}
  onLogout={handleLogout}
/>

   {/* Main content */}
        <main className="min-w-0 flex-1 lg:ml-64">
          {/* Header */}
          <DashboardHeader
  portalLabel="Student"
  pageTitle="Dashboard Overview"
  userName={user?.fullName ?? "Student"}
  roleLabel="Student"
  onMenuClick={() => setMobileOpen(true)}
/>

          {/* Dashboard content */}
          <div className="mx-auto max-w-[1600px] space-y-8 p-5 sm:p-8">
            {/* Welcome */}
            <section>
              <p className="mb-2 text-sm text-cyan-300">
                Welcome back, {firstName}
              </p>

              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Student Dashboard
              </h1>

              <p className="mt-2 text-sm text-slate-400">
                Your academic information and student services in one place.
              </p>
            </section>

            {/* Academic overview */}
            <section>
              <div className="mb-4">
                <h2 className="font-semibold">Academic Overview</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Your academic information at a glance
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  {
                    label: "Attendance",
                    subtitle: "Attendance summary",
                    icon: ClipboardCheck,
                    color: "cyan",
                  },
                  {
                    label: "Today's Classes",
                    subtitle: "Daily class schedule",
                    icon: Clock3,
                    color: "blue",
                  },
                  {
                    label: "Examination Results",
                    subtitle: "Published results",
                    icon: FileText,
                    color: "violet",
                  },
                  {
                    label: "My Subjects",
                    subtitle: "Academic subjects",
                    icon: BookOpen,
                    color: "amber",
                  },
                ].map((item) => {
                  const Icon = item.icon;

                  return (
                    <article
                      key={item.label}
                      className="rounded-2xl border border-slate-800 bg-[#101A2B] p-5"
                    >
                      <div className="flex items-start justify-between">
                        <div
                          className={`rounded-xl p-3 ring-1 ${colorStyles[item.color]}`}
                        >
                          <Icon size={21} />
                        </div>

                        <ArrowUpRight
                          size={18}
                          className="text-slate-600"
                        />
                      </div>

                      <p className="mt-5 text-sm text-slate-300">
                        {item.label}
                      </p>

                      <p className="mt-2 text-xs text-slate-500">
                        {item.subtitle}
                      </p>

                      <p className="mt-3 text-xs text-slate-600">
                        Data will appear here
                      </p>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Quick access */}
            <section>
              <div className="mb-4">
                <h2 className="font-semibold">Student Services</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Quickly access your academic information
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {quickLinks.map((item) => {
                  const Icon = item.icon;

                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => navigate(item.path)}
                      className="group rounded-2xl border border-slate-800 bg-[#101A2B] p-5 text-left transition hover:-translate-y-0.5 hover:border-cyan-400/30"
                    >
                      <div className="flex items-center justify-between">
                        <div
                          className={`rounded-xl p-3 ring-1 ${colorStyles[item.color]}`}
                        >
                          <Icon size={21} />
                        </div>

                        <ArrowUpRight
                          size={18}
                          className="text-slate-600 transition group-hover:text-cyan-300"
                        />
                      </div>

                      <h3 className="mt-5 font-semibold">{item.label}</h3>

                      <p className="mt-2 text-xs leading-5 text-slate-500">
                        {item.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Information panel */}
            <section className="rounded-2xl border border-cyan-400/10 bg-cyan-400/[0.04] p-5 sm:p-6">
              <div className="flex items-start gap-4">
                <div className="rounded-xl bg-cyan-400/10 p-3 text-cyan-300">
                  <GraduationCap size={22} />
                </div>

                <div>
                  <h2 className="font-semibold">Your Student Portal</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-400">
                    Access your profile, class timetable, attendance records
                    and published examination results from the Student
                    Portal.
                  </p>
                </div>
              </div>
            </section>

            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-5 text-xs text-slate-600">
              <span>College ERP · Student Portal</span>
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}
