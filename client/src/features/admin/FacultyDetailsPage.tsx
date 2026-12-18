
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import DashboardSidebar from "@/components/layouts/DashboardSidebar";
import DashboardHeader from "@/components/layouts/DashboardHeader";
import type { DashboardNavItem } from "@/components/layouts/DashboardSidebar";

import api from "@/api/axios";
import { useAuthStore } from "@/stores/authStore";

import {
  ArrowLeft,
  GraduationCap,
  LayoutDashboard,
  Users,
  Building2,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  FileText,
  UsersRound,
  ShieldCheck,
  UserRound,
  Mail,
  Phone,
  Hash,
  Calendar,
  Clock,
  Loader2,
  AlertCircle,
  RefreshCw,
  BookMarked,
} from "lucide-react";

// -------------------- TYPES --------------------

interface FacultyDetails {
  id: number;
  fullName: string;
  email: string;
  role: string;
  isActive: boolean;
  phone?: string | null;
  departmentId?: number | null;
  departmentName?: string | null;
  department?: {
    id: number;
    name: string;
  } | null;
  createdAt?: string;
  updatedAt?: string;
}

interface FacultySubjectAssignment {
  id: number;
  facultyId: number;
  facultyName?: string;
  facultyEmail?: string;
  subjectId: number;
  subjectName: string;
  subjectCode: string;
  semester: number;
  assignedAt?: string;
}

// -------------------- NAVIGATION --------------------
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

// -------------------- HELPERS --------------------

function formatDate(date?: string | null) {
  if (!date) return "Not available";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "Not available";
  }

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function DetailRow({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value?: string | number | null;
  icon: React.ElementType;
}) {
  return (
    <div className="grid grid-cols-[1fr_1.2fr] items-center gap-3 border-b border-slate-800/80 py-3 last:border-0">
      <div className="flex items-center gap-2 text-sm text-slate-400">
        <Icon size={15} className="shrink-0 text-slate-500" />
        {label}
      </div>

      <p className="break-words text-sm font-medium text-slate-200">
        {value ?? "Not available"}
      </p>
    </div>
  );
}

function InformationCard({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: React.ElementType;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-800 bg-[#101A2B] p-5 sm:p-6">
      <div className="mb-4 flex items-center gap-3 border-b border-slate-800 pb-4">
        <div className="rounded-xl bg-cyan-400/10 p-2.5">
          <Icon size={20} className="text-cyan-300" />
        </div>

        <h2 className="font-semibold text-slate-100">{title}</h2>
      </div>

      {children}
    </section>
  );
}

// -------------------- MAIN PAGE --------------------

export default function FacultyDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const [mobileOpen, setMobileOpen] = useState(false);

  const facultyId = Number(id);
  const validId = Number.isSafeInteger(facultyId) && facultyId > 0;

  // -------------------- FACULTY DETAILS QUERY --------------------

  const {
    data: faculty,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["admin-faculty-details", facultyId],
    enabled: validId,
    queryFn: async () => {
      const response = await api.get(`/admin/users/${facultyId}`);

      return (
        response.data?.user ??
        response.data?.data?.user ??
        response.data?.data ??
        response.data
      ) as FacultyDetails;
    },
  });

  // -------------------- SUBJECT ASSIGNMENTS QUERY --------------------

  const {
    data: allAssignments = [],
    isLoading: assignmentsLoading,
    isError: assignmentsError,
  } = useQuery({
    queryKey: ["admin-faculty-subject-assignments"],
    queryFn: async () => {
      const response = await api.get("/admin/faculty-subjects");

      const assignments =
        response.data?.assignments ??
        response.data?.data?.assignments ??
        [];

      return (Array.isArray(assignments)
        ? assignments
        : []) as FacultySubjectAssignment[];
    },
    enabled: validId && !!faculty && faculty.role === "FACULTY",
  });

  const assignedSubjects = allAssignments.filter(
    (assignment) => assignment.facultyId === facultyId
  );

  const department =
    faculty?.department?.name ||
    faculty?.departmentName ||
    undefined;

  const joinedDate = formatDate(faculty?.createdAt);

  // -------------------- UI --------------------

  return (
    <div className="min-h-screen bg-[#080E1B] text-slate-100">
      <div className="flex min-h-screen">
        {/* Sidebar */}
        <DashboardSidebar
          portalLabel="Administration"
          navigation={navigation}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
          onLogout={logout}
        />

        <main className="min-w-0 flex-1 lg:ml-64">
          {/* Header */}
          <DashboardHeader
            portalLabel="Administration"
            pageTitle="Faculty Details"
            userName={user?.fullName ?? "Administrator"}
            roleLabel="Administrator"
            onMenuClick={() => setMobileOpen(true)}
          />

          <div className="mx-auto max-w-[1600px] space-y-6 p-5 sm:p-8">
            {/* Back Navigation */}
            <button
              type="button"
              onClick={() => navigate("/admin/faculty")}
              className="flex items-center gap-2 text-sm text-slate-400 transition hover:text-cyan-300"
            >
              <ArrowLeft size={17} />
              Back to Faculty
            </button>

            {/* Loading */}
            {isLoading && (
              <div className="flex min-h-[450px] items-center justify-center gap-3 text-slate-400">
                <Loader2
                  size={24}
                  className="animate-spin text-cyan-400"
                />
                Loading faculty details...
              </div>
            )}

            {/* Invalid ID */}
            {!validId && (
              <div className="rounded-2xl border border-rose-500/20 bg-rose-500/10 p-6 text-rose-300">
                Invalid faculty ID.
              </div>
            )}

            {/* Error */}
            {validId && isError && (
              <div className="rounded-2xl border border-rose-500/20 bg-rose-500/10 p-6">
                <div className="flex items-center gap-3 text-rose-300">
                  <AlertCircle size={20} />
                  Unable to load faculty details.
                </div>

                <button
                  type="button"
                  onClick={() => refetch()}
                  className="mt-4 flex items-center gap-2 text-sm text-cyan-300 hover:text-cyan-200"
                >
                  <RefreshCw size={15} />
                  Retry
                </button>
              </div>
            )}

            {/* Wrong Account Type */}
            {!isLoading &&
              !isError &&
              faculty &&
              faculty.role !== "FACULTY" && (
                <div className="rounded-2xl border border-rose-500/20 bg-rose-500/10 p-6 text-rose-300">
                  This account is not a faculty account.
                </div>
              )}

            {/* Faculty Details */}
            {!isLoading &&
              !isError &&
              faculty &&
              faculty.role === "FACULTY" && (
                <>
                  {/* Profile Banner */}
                  <section className="relative overflow-hidden rounded-2xl border border-slate-700 bg-gradient-to-br from-[#10253A] via-[#101A2B] to-[#171B3B] p-6 sm:p-8">
                    <div className="pointer-events-none absolute -bottom-24 right-10 h-52 w-52 rounded-full bg-cyan-500/10 blur-3xl" />

                    <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                      <div className="flex min-w-0 flex-col gap-5 sm:flex-row sm:items-center">
                        <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-3xl border border-cyan-400/40 bg-cyan-400/10 text-4xl font-bold text-cyan-300 shadow-[0_0_30px_rgba(34,211,238,0.12)]">
                          {faculty.fullName?.charAt(0).toUpperCase() ?? "F"}
                        </div>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-3">
                            <h1 className="break-words text-2xl font-bold sm:text-3xl">
                              {faculty.fullName}
                            </h1>

                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                faculty.isActive
                                  ? "bg-emerald-400/10 text-emerald-300"
                                  : "bg-rose-400/10 text-rose-300"
                              }`}
                            >
                              <span className="mr-1.5">●</span>
                              {faculty.isActive ? "Active" : "Inactive"}
                            </span>
                          </div>

                          <p className="mt-2 text-sm text-slate-400">
                            Faculty ID: #{faculty.id}
                          </p>

                          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-300">
                            <span className="flex items-center gap-2">
                              <Mail size={16} className="text-slate-500" />
                              {faculty.email}
                            </span>

                            {faculty.phone && (
                              <span className="flex items-center gap-2">
                                <Phone size={16} className="text-slate-500" />
                                {faculty.phone}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => navigate("/admin/faculty")}
                        className="flex shrink-0 items-center justify-center gap-2 rounded-xl border border-cyan-400/30 bg-cyan-400/10 px-4 py-3 text-sm font-medium text-cyan-300 transition hover:bg-cyan-400/20"
                      >
                        <Users size={17} />
                        All Faculty
                      </button>
                    </div>
                  </section>

                  {/* Information Grid */}
                  <section className="grid items-start gap-5 xl:grid-cols-2">
                    {/* Personal Information */}
                    <InformationCard
                      title="Personal Information"
                      icon={UserRound}
                    >
                      <DetailRow
                        icon={UserRound}
                        label="Full Name"
                        value={faculty.fullName}
                      />

                      <DetailRow
                        icon={Hash}
                        label="Faculty ID"
                        value={`#${faculty.id}`}
                      />

                      <DetailRow
                        icon={Mail}
                        label="Email Address"
                        value={faculty.email}
                      />

                      <DetailRow
                        icon={Phone}
                        label="Phone Number"
                        value={faculty.phone}
                      />

                      <DetailRow
                        icon={ShieldCheck}
                        label="Account Role"
                        value={faculty.role}
                      />

                      <DetailRow
                        icon={Calendar}
                        label="Account Created"
                        value={joinedDate}
                      />
                    </InformationCard>

                    {/* Professional Information */}
                    <InformationCard
                      title="Professional Information"
                      icon={BriefcaseIcon}
                    >
                      <DetailRow
                        icon={Building2}
                        label="Department"
                        value={department}
                      />

                      <DetailRow
                        icon={Hash}
                        label="Department ID"
                        value={faculty.departmentId}
                      />

                      <DetailRow
                        icon={BookOpen}
                        label="Assigned Subjects"
                        value={assignedSubjects.length}
                      />

                      <DetailRow
                        icon={CalendarDays}
                        label="Joined On"
                        value={joinedDate}
                      />

                      <DetailRow
                        icon={Clock}
                        label="Last Updated"
                        value={formatDate(faculty.updatedAt)}
                      />
                    </InformationCard>
                  </section>

                  {/* Assigned Subjects */}
                  <InformationCard
                    title="Assigned Subjects"
                    icon={BookMarked}
                  >
                    {assignmentsLoading ? (
                      <div className="flex min-h-[150px] items-center justify-center">
                        <Loader2
                          size={24}
                          className="animate-spin text-cyan-400"
                        />
                      </div>
                    ) : assignmentsError ? (
                      <p className="py-6 text-center text-sm text-rose-300">
                        Unable to load assigned subjects.
                      </p>
                    ) : assignedSubjects.length > 0 ? (
                      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {assignedSubjects.map((assignment) => (
                          <div
                            key={assignment.id}
                            className="rounded-xl border border-slate-800 bg-[#0B1424] p-4 transition hover:border-cyan-400/30"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-400/10">
                                <BookOpen
                                  size={20}
                                  className="text-cyan-300"
                                />
                              </div>

                              <span className="rounded-full border border-violet-400/20 bg-violet-400/10 px-3 py-1 text-xs font-medium text-violet-300">
                                Semester {assignment.semester}
                              </span>
                            </div>

                            <h3 className="mt-4 font-semibold text-slate-100">
                              {assignment.subjectName}
                            </h3>

                            <p className="mt-1 text-xs text-slate-500">
                              {assignment.subjectCode}
                            </p>

                            <div className="mt-4 flex items-center gap-2 border-t border-slate-800 pt-3 text-xs text-slate-500">
                              <CalendarDays size={14} />
                              Assigned: {formatDate(assignment.assignedAt)}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="flex min-h-[150px] flex-col items-center justify-center text-center">
                        <BookOpen
                          size={30}
                          className="text-slate-600"
                        />
                        <p className="mt-3 text-sm text-slate-400">
                          No subjects assigned to this faculty member.
                        </p>
                      </div>
                    )}
                  </InformationCard>

                  {/* Footer */}
                  <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-5 text-xs text-slate-600">
                    <span>College ERP · Administration Portal</span>
                  </footer>

                  {isFetching && (
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <Loader2 size={13} className="animate-spin" />
                      Refreshing faculty information...
                    </div>
                  )}
                </>
              )}
          </div>
        </main>
      </div>
    </div>
  );
}

// Lucide icon alias
import { BriefcaseBusiness as BriefcaseIcon } from "lucide-react";
