
import { useNavigate } from "react-router-dom";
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
  Search,
  Bell,
  ChevronDown,
  Users,
  Clock3,
  ClipboardList,
  ArrowUpRight,
} from "lucide-react";

const navigation = [
  { label: "Overview", path: "/faculty", icon: LayoutDashboard },
  { label: "My Profile", path: "/faculty/profile", icon: UserRound },
  { label: "My Timetable", path: "/faculty/timetable", icon: CalendarDays },
  { label: "My Subjects", path: "/faculty/subjects", icon: BookOpen },
  { label: "Student Attendance", path: "/faculty/attendance", icon: ClipboardCheck },
  { label: "Marks Management", path: "/faculty/marks", icon: FileText },
];

const FacultyDashboard = () => {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();

  const initials =
    user?.fullName
      ?.split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() ?? "F";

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
                const active = path === "/faculty";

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
              <p className="text-xs text-slate-500">Faculty Portal</p>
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

          {/* Dashboard Content */}
          <div className="mx-auto max-w-[1600px] space-y-8 p-5 sm:p-8">

            {/* Welcome */}
            <section className="relative overflow-hidden rounded-2xl border border-cyan-500/20 bg-gradient-to-r from-[#12263A] via-[#102139] to-[#151B36] p-6 sm:p-8">
              <div className="relative z-10 max-w-2xl">
                <p className="text-sm font-medium text-cyan-400">
                  Faculty Dashboard
                </p>

                <h1 className="mt-3 text-2xl font-bold text-white sm:text-3xl">
                  Welcome back, {user?.fullName?.split(" ")[0] ?? "Faculty"}!
                </h1>

                <p className="mt-3 text-sm leading-6 text-slate-400">
                  Manage your classes, monitor student attendance,
                  and keep track of academic performance.
                </p>
              </div>

              <GraduationCap
                size={150}
                className="absolute -right-5 -bottom-8 hidden text-cyan-400/10 sm:block"
              />
            </section>

            {/* Overview Cards */}
            <section>
              <div className="mb-5">
                <h2 className="text-lg font-semibold text-white">
                  Academic Overview
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Your teaching and academic activity summary.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <SummaryCard
                  icon={BookOpen}
                  label="Assigned Subjects"
                  value="—"
                  description="Subject information"
                />
                <SummaryCard
                  icon={Users}
                  label="Total Students"
                  value="—"
                  description="Assigned student records"
                />
                <SummaryCard
                  icon={CalendarDays}
                  label="Today's Classes"
                  value="—"
                  description="Today's teaching schedule"
                />
                <SummaryCard
                  icon={ClipboardCheck}
                  label="Attendance Records"
                  value="—"
                  description="Attendance activity"
                />
              </div>
            </section>

            {/* Quick Actions */}
            <section>
              <div className="mb-5">
                <h2 className="text-lg font-semibold text-white">
                  Faculty Services
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Quick access to your academic responsibilities.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <QuickAction
                  icon={CalendarDays}
                  title="My Timetable"
                  description="View your weekly lecture schedule."
                  onClick={() => navigate("/faculty/timetable")}
                />

                <QuickAction
                  icon={BookOpen}
                  title="My Subjects"
                  description="View your assigned subjects and classes."
                  onClick={() => navigate("/faculty/subjects")}
                />

                <QuickAction
                  icon={ClipboardCheck}
                  title="Student Attendance"
                  description="Mark and review student attendance."
                  onClick={() => navigate("/faculty/attendance")}
                />

                <QuickAction
                  icon={FileText}
                  title="Marks Management"
                  description="Manage student assessment marks."
                  onClick={() => navigate("/faculty/marks")}
                />

                <QuickAction
                  icon={UserRound}
                  title="My Profile"
                  description="View your personal and account details."
                  onClick={() => navigate("/faculty/profile")}
                />

                <QuickAction
                  icon={ClipboardList}
                  title="Academic Records"
                  description="Access your academic responsibilities."
                  onClick={() => navigate("/faculty/subjects")}
                />
              </div>
            </section>

            {/* Information Panel */}
            <section className="rounded-2xl border border-[#26364B] bg-[#101A2B] p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-cyan-500/10 p-3 text-cyan-400">
                  <Clock3 size={21} />
                </div>

                <div>
                  <h3 className="font-semibold text-white">
                    Faculty Workspace
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-400">
                    Your timetable, assigned subjects, attendance,
                    and marks management information will appear
                    here once the respective modules are connected.
                  </p>
                </div>
              </div>
            </section>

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
      <ArrowUpRight size={17} className="text-slate-600" />
    </div>

    <p className="mt-5 text-sm text-slate-400">{label}</p>
    <p className="mt-1 text-2xl font-bold text-white">{value}</p>
    <p className="mt-2 text-xs text-slate-500">{description}</p>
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
