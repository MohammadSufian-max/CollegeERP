
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";
import DashboardSidebar from "@/components/layouts/DashboardSidebar";
import DashboardHeader from "@/components/layouts/DashboardHeader";
import type { DashboardNavItem } from "@/components/layouts/DashboardSidebar";
import { useState } from "react";
import {
  
  LayoutDashboard,
  UserRound,
  CalendarDays,
  BookOpen,
  ClipboardCheck,
  FileText,

  Mail,
  Phone,
  ShieldCheck,
  Building2,
  CalendarDays as CalendarIcon,
  IdCard,
  ArrowLeft,
} from "lucide-react";

const navigation: DashboardNavItem[] = [
  { label: "Overview", path: "/faculty", icon: LayoutDashboard },
  { label: "My Profile", path: "/faculty/profile", icon: UserRound },
  { label: "My Timetable", path: "/faculty/timetable", icon: CalendarDays },
  { label: "My Subjects", path: "/faculty/subjects", icon: BookOpen },
  { label: "Student Attendance", path: "/faculty/attendance", icon: ClipboardCheck },
  { label: "Marks Management", path: "/faculty/marks", icon: FileText },
  {
  label: "My Courses",
  path: "/faculty/courses",
  icon: BookOpen,
},
];

const MyProfile = () => {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const initials =
    user?.fullName
      ?.split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() ?? "F";

  const formatDate = (date?: string) => {
    if (!date) return "Not available";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "Not available";

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  return (
    <div className="min-h-screen bg-[#080E1B] text-slate-100">
      <div className="flex min-h-screen">

        {/* Sidebar */}
  <DashboardSidebar
  portalLabel="Faculty"
  navigation={navigation}
  mobileOpen={mobileOpen}
  onCloseMobile={() => setMobileOpen(false)}
  onLogout={() => {
    logout();
    navigate("/login");
  }}
/>

        {/* Main Content */}
        <main className="min-w-0 flex-1 lg:ml-64">

          {/* Header */}
          <DashboardHeader
  portalLabel="Faculty"
  pageTitle="My Profile"
  userName={user?.fullName ?? "Faculty"}
  roleLabel="Faculty"
  onMenuClick={() => setMobileOpen(true)}
/>

          {/* Profile Content */}
          <div className="mx-auto max-w-[1400px] space-y-6 p-5 sm:p-8">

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
                  My Profile
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  View your personal and account information.
                </p>
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-3 py-2">
                <span
                  className={`h-2 w-2 rounded-full ${
                    user?.isActive ? "bg-emerald-400" : "bg-rose-400"
                  }`}
                />
                <span
                  className={`text-xs font-medium ${
                    user?.isActive ? "text-emerald-400" : "text-rose-400"
                  }`}
                >
                  {user?.isActive ? "Active Account" : "Inactive Account"}
                </span>
              </div>
            </div>

            {/* Profile Banner */}
            <section className="overflow-hidden rounded-2xl border border-[#26364B] bg-[#101A2B]">
              <div className="h-32 bg-gradient-to-r from-[#12344B] via-[#15304A] to-[#25234A] sm:h-40" />

              <div className="px-5 pb-6 sm:px-8">
                <div className="-mt-12 flex flex-wrap items-end gap-5 sm:-mt-14">
                  <div className="flex h-24 w-24 items-center justify-center rounded-2xl border-4 border-[#101A2B] bg-gradient-to-br from-cyan-400 to-blue-600 text-3xl font-bold text-white shadow-xl sm:h-28 sm:w-28">
                    {initials}
                  </div>

                  <div className="min-w-0 flex-1 pb-1">
                    <h2 className="truncate text-xl font-bold text-white sm:text-2xl">
                      {user?.fullName ?? "Faculty Name"}
                    </h2>
                    <p className="mt-1 text-sm text-slate-400">
                      Faculty Member
                    </p>
                  </div>

                  <div className="mb-1 flex items-center gap-2 rounded-xl border border-cyan-500/20 bg-cyan-500/10 px-3 py-2 text-xs font-medium text-cyan-300">
                    <ShieldCheck size={15} />
                    Faculty Account
                  </div>
                </div>
              </div>
            </section>

            {/* Personal Information */}
            <section className="rounded-2xl border border-[#26364B] bg-[#101A2B] p-5 sm:p-7">
              <div className="mb-6 flex items-center gap-3 border-b border-slate-800 pb-5">
                <div className="rounded-xl bg-cyan-500/10 p-2.5 text-cyan-400">
                  <UserRound size={20} />
                </div>
                <div>
                  <h3 className="font-semibold text-white">
                    Personal Information
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Your registered personal details.
                  </p>
                </div>
              </div>

              <div className="grid gap-x-8 gap-y-7 sm:grid-cols-2">
                <ProfileField
                  icon={UserRound}
                  label="Full Name"
                  value={user?.fullName}
                />

                <ProfileField
                  icon={Mail}
                  label="Email Address"
                  value={user?.email}
                />

                <ProfileField
                  icon={Phone}
                  label="Phone Number"
                  value={user?.phone}
                />

                <ProfileField
                  icon={IdCard}
                  label="Faculty ID"
                  value={user?.id}
                />

                <ProfileField
                  icon={Building2}
                  label="Department ID"
                  value={user?.departmentId}
                />

                <ProfileField
                  icon={CalendarIcon}
                  label="Account Created"
                  value={formatDate(user?.createdAt)}
                />
              </div>
            </section>

            {/* Account Information */}
            <section className="rounded-2xl border border-[#26364B] bg-[#101A2B] p-5 sm:p-7">
              <div className="mb-6 flex items-center gap-3 border-b border-slate-800 pb-5">
                <div className="rounded-xl bg-violet-500/10 p-2.5 text-violet-400">
                  <ShieldCheck size={20} />
                </div>
                <div>
                  <h3 className="font-semibold text-white">
                    Account Information
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Your ERP account details and access status.
                  </p>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-800 bg-[#0D1626] p-4">
                  <p className="text-xs text-slate-500">Account Role</p>
                  <p className="mt-2 font-semibold text-white">
                    {user?.role ?? "FACULTY"}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#0D1626] p-4">
                  <p className="text-xs text-slate-500">Account Status</p>
                  <p
                    className={`mt-2 font-semibold ${
                      user?.isActive ? "text-emerald-400" : "text-rose-400"
                    }`}
                  >
                    {user?.isActive ? "Active" : "Inactive"}
                  </p>
                </div>
              </div>
            </section>

            {/* Notice */}
            <div className="rounded-xl border border-cyan-500/15 bg-cyan-500/5 p-4">
              <p className="text-sm font-medium text-cyan-300">
                Profile Information
              </p>
              <p className="mt-1 text-xs leading-5 text-slate-400">

                To update your information, please contact the ERP
                administrator.
              </p>
            </div>

          </div>
        </main>
      </div>
    </div>
  );
};

const ProfileField = ({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value?: string | number | null;
}) => (
  <div className="flex min-w-0 items-start gap-3">
    <div className="rounded-lg bg-[#17263A] p-2.5 text-cyan-400">
      <Icon size={17} />
    </div>

    <div className="min-w-0 flex-1">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 break-words text-sm font-medium text-slate-200">
        {value !== undefined && value !== null && value !== ""
          ? String(value)
          : "Not available"}
      </p>
    </div>
  </div>
);

export default MyProfile;
