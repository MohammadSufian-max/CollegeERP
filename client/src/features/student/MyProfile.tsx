import { useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardSidebar from "@/components/layouts/DashboardSidebar";
import DashboardHeader from "@/components/layouts/DashboardHeader";
import type { DashboardNavItem } from "@/components/layouts/DashboardSidebar";
import { useAuthStore } from "@/stores/authStore";
import {
  LayoutDashboard,
  UserRound,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  BookMarked,
  GraduationCap,
  FileText,
  Mail,
  Phone,
  Hash,
  Building2,
  Calendar,
  ShieldCheck,
  CircleUserRound,
  
} from "lucide-react";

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
  {
  label: "My Courses",
  icon: BookMarked,
  path: "/student/my-courses",
},
  {
  label: "My Quizzes",
  icon: ClipboardList,
  path: "/student/quizzes",
},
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
const navigate = useNavigate();
const [mobileOpen, setMobileOpen] = useState(false);

const handleLogout = () => {
  logout();
  navigate("/login");
};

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
      
      <DashboardSidebar
  portalLabel="Student"
  navigation={navigation}
  mobileOpen={mobileOpen}
  onCloseMobile={() => setMobileOpen(false)}
  onLogout={handleLogout}
/>

      {/* Main Content */}
      <main className="min-w-0 flex-1 lg:ml-64">
        {/* Header */}
      <DashboardHeader
  portalLabel="Student"
  pageTitle="My Profile"
  userName={user?.fullName ?? "Student"}
  roleLabel="Student"
  onMenuClick={() => setMobileOpen(true)}
/>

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
