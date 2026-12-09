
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

const navigation = [
  {
    label: "Overview",
    icon: LayoutDashboard,
    path: "/student",
    active: true,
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
              {navigation.map(({ label, icon: Icon, active, path }) => (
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
          {/* Header */}
          <header className="sticky top-0 z-10 flex h-20 items-center justify-between border-b border-slate-800 bg-[#080E1B]/90 px-5 backdrop-blur-xl sm:px-8">
            <div>
              <p className="text-xs text-slate-500">Student Portal</p>
              <h2 className="text-sm font-semibold sm:text-base">
                Dashboard Overview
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
