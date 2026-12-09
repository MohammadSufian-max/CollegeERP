
import { NavLink } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";
import {
  LayoutDashboard,
  UserRound,
  CalendarDays,
  ClipboardCheck,
  GraduationCap,
  Settings,
  LogOut,
  Bell,
  Search,
  Mail,
  Phone,
  Hash,
  Building2,
  Calendar,
  ShieldCheck,
  CircleUserRound,
  ChevronDown,
} from "lucide-react";

const navigation = [
  { name: "Overview", path: "/student", icon: LayoutDashboard },
  { name: "My Profile", path: "/student/profile", icon: UserRound },
  { name: "My Timetable", path: "/student/timetable", icon: CalendarDays },
  { name: "My Attendance", path: "/student/attendance", icon: ClipboardCheck },
  { name: "Marks & Results", path: "/student/marks", icon: GraduationCap },
];

const ProfileField = ({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: React.ElementType;
}) => (
  <div className="flex items-start gap-3 rounded-xl border border-[#26364B] bg-[#0D1829] p-4">
    <div className="rounded-lg bg-[#172B42] p-2.5 text-cyan-400">
      <Icon size={18} />
    </div>
    <div className="min-w-0">
      <p className="text-xs text-slate-400">{label}</p>
      <p className="mt-1 break-words text-sm font-medium text-slate-100">
        {value}
      </p>
    </div>
  </div>
);

const MyProfile = () => {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080E1B] text-slate-300">
        Please login to view your profile.
      </div>
    );
  }

  const joinedDate = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      })
    : "Not available";

  const initials = user.fullName
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="flex min-h-screen bg-[#080E1B] text-slate-100">
      {/* Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[#1E2B40] bg-[#0D1626] lg:flex lg:flex-col">
        <div className="flex h-20 items-center gap-3 border-b border-[#1E2B40] px-6">
          <div className="rounded-xl bg-cyan-500/15 p-2 text-cyan-400">
            <GraduationCap size={25} />
          </div>
          <div>
            <h1 className="font-bold tracking-wide text-white">College ERP</h1>
            <p className="text-xs text-slate-500">Student Portal</p>
          </div>
        </div>

        <div className="px-5 pt-7">
          <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[2px] text-slate-500">
            Main Menu
          </p>

          <nav className="space-y-1.5">
            {navigation.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === "/student"}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition ${
                      isActive
                        ? "border border-cyan-500/20 bg-cyan-500/10 font-medium text-cyan-400"
                        : "text-slate-400 hover:bg-[#172438] hover:text-white"
                    }`
                  }
                >
                  <Icon size={18} />
                  {item.name}
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="mt-auto space-y-2 border-t border-[#1E2B40] p-5">
          <button className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-400 hover:bg-[#172438] hover:text-white">
            <Settings size={18} />
            Settings
          </button>
          <button
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-red-400 hover:bg-red-500/10"
          >
            <LogOut size={18} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="min-w-0 flex-1">
        {/* Header */}
        <header className="flex min-h-20 items-center justify-between gap-4 border-b border-[#1E2B40] bg-[#0D1626] px-5 py-4 sm:px-8">
          <div>
            <p className="text-xs text-slate-500">Student Portal / My Profile</p>
            <h2 className="mt-1 text-lg font-semibold text-white">
              My Profile
            </h2>
          </div>

          <div className="flex items-center gap-3 sm:gap-5">
            <div className="hidden items-center gap-2 rounded-xl border border-[#26364B] bg-[#101D30] px-3 py-2 md:flex">
              <Search size={16} className="text-slate-500" />
              <input
                placeholder="Search..."
                className="w-32 bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
              />
            </div>

            <button className="relative rounded-xl border border-[#26364B] p-2.5 text-slate-400 hover:text-white">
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

        {/* Page */}
        <div className="mx-auto max-w-7xl space-y-6 p-5 sm:p-8">
          <div>
            <h1 className="text-2xl font-bold text-white">Personal Information</h1>
            <p className="mt-1 text-sm text-slate-400">
              View your personal and academic account details.
            </p>
          </div>

          {/* Profile Overview */}
          <section className="relative overflow-hidden rounded-2xl border border-[#26364B] bg-gradient-to-br from-[#14263D] to-[#101A2B] p-6 sm:p-8">
            <div className="absolute -right-16 -top-24 h-64 w-64 rounded-full bg-cyan-500/5 blur-3xl" />

            <div className="relative flex flex-col items-start gap-5 sm:flex-row sm:items-center">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-500/10 text-3xl font-bold text-cyan-400">
                {initials}
              </div>

              <div className="min-w-0">
                <h2 className="text-2xl font-bold text-white">
                  {user.fullName}
                </h2>
                <p className="mt-1 text-sm text-slate-400">{user.email}</p>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-cyan-500/20 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-400">
                    Student
                  </span>
                  <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
                    {user.isActive ? "Active Account" : "Inactive Account"}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Personal Details */}
          <section className="rounded-2xl border border-[#26364B] bg-[#101A2B] p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-lg bg-cyan-500/10 p-2 text-cyan-400">
                <CircleUserRound size={20} />
              </div>
              <div>
                <h3 className="font-semibold text-white">Personal Details</h3>
                <p className="text-xs text-slate-500">
                  Your registered personal information
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <ProfileField label="Full Name" value={user.fullName} icon={UserRound} />
              <ProfileField label="Email Address" value={user.email} icon={Mail} />
              <ProfileField label="Phone Number" value={user.phone || "Not provided"} icon={Phone} />
              <ProfileField label="Enrollment Number" value={user.enrollmentNo || "Not assigned"} icon={Hash} />
            </div>
          </section>

          {/* Academic Details */}
          <section className="rounded-2xl border border-[#26364B] bg-[#101A2B] p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-lg bg-violet-500/10 p-2 text-violet-400">
                <GraduationCap size={20} />
              </div>
              <div>
                <h3 className="font-semibold text-white">Academic Details</h3>
                <p className="text-xs text-slate-500">
                  Your academic registration information
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <ProfileField
                label="Department ID"
                value={user.departmentId?.toString() || "Not assigned"}
                icon={Building2}
              />
              <ProfileField
                label="Current Semester"
                value={user.semester?.toString() || "Not assigned"}
                icon={CalendarDays}
              />
              <ProfileField
                label="Account Created"
                value={joinedDate}
                icon={Calendar}
              />
            </div>
          </section>

          {/* Account Information */}
          <section className="rounded-2xl border border-[#26364B] bg-[#101A2B] p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-emerald-500/10 p-2 text-emerald-400">
                <ShieldCheck size={20} />
              </div>
              <div>
                <h3 className="font-semibold text-white">Account Information</h3>
                <p className="text-xs text-slate-500">
                  Your College ERP account status
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#26364B] bg-[#0D1829] p-4">
              <div>
                <p className="text-sm font-medium text-white">Account Status</p>
                <p className="mt-1 text-xs text-slate-500">
                  Your account is currently {user.isActive ? "active" : "inactive"}.
                </p>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-medium ${
                  user.isActive
                    ? "bg-emerald-500/10 text-emerald-400"
                    : "bg-red-500/10 text-red-400"
                }`}
              >
                {user.isActive ? "Active" : "Inactive"}
              </span>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};

export default MyProfile;
