import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import DashboardSidebar from "@/components/layouts/DashboardSidebar";
import DashboardHeader from "@/components/layouts/DashboardHeader";
import type { DashboardNavItem } from "@/components/layouts/DashboardSidebar";
import { useState } from "react";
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
  ShieldCheck,
  UserRound,
  Mail,
  Phone,
  Hash,
  Calendar,
  Activity,
    Loader2,
  AlertCircle,
  UsersRound,
  RefreshCw,
} from "lucide-react";

interface StudentDetails {
  id: number;
  fullName: string;
  email: string;
  role: string;
  isActive: boolean;
  phone?: string;
  departmentName?: string;
  department?: {
    name?: string;
  };
  semester?: number;
  enrollmentNo?: string;
  createdAt?: string;
}

interface AttendanceSummary {
  overall: {
    totalLectures: number;
    present: number;
    absent: number;
    percentage: number;
  };
  count: number;
  subjects: {
    subjectId: number;
    subjectName: string;
    subjectCode: string;
    totalLectures: number;
    present: number;
    absent: number;
    percentage: number;
  }[];
}

interface AttendanceHistory {
  count: number;
  attendance: {
    id: number;
    lectureDate: string;
    status: "PRESENT" | "ABSENT";
    timetableId: number;
    subject: {
      id: number;
      name: string;
      code: string;
    };
    startTime: string;
    endTime: string;
    roomNumber: string;
  }[];
}

interface StudentMark {
  id: number;
  subject: {
    id: number;
    name: string;
    code: string;
  };
  assessmentName: string;
  assessmentType: string;
  maxMarks: string;
  obtainedMarks: string;
  status: string;
}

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

export default function StudentDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const [mobileOpen, setMobileOpen] = useState(false);
  const studentId = Number(id);
  const validId = Number.isSafeInteger(studentId) && studentId > 0;

  const {
    data: student,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["admin-student-details", studentId],
    enabled: validId,
    queryFn: async () => {
      const response = await api.get(`/admin/users/${studentId}`);

      return (response.data?.user ??
        response.data?.data ??
        response.data) as StudentDetails;
    },
  });

  const {
  data: attendanceSummary,
  isLoading: attendanceSummaryLoading,
  isError: attendanceSummaryError,
} = useQuery({
  queryKey: ["admin-student-attendance-summary", studentId],
  queryFn: async () => {
    const response = await api.get(
      `/attendance/admin/students/${studentId}/summary`
    );

    return response.data as {
      success: boolean;
    } & AttendanceSummary;
  },
  enabled: validId && !!student,
});

const {
  data: attendanceHistory,
  isLoading: attendanceHistoryLoading,
  isError: attendanceHistoryError,
} = useQuery({
  queryKey: ["admin-student-attendance-history", studentId],
  queryFn: async () => {
    const response = await api.get(
      `/attendance/admin/students/${studentId}/history`
    );

    return response.data as {
      success: boolean;
    } & AttendanceHistory;
  },
  enabled: validId && !!student,
});

const {
  data: studentMarks,
  isLoading: marksLoading,
  isError: marksError,
} = useQuery({
  queryKey: ["admin-student-marks", studentId],
  queryFn: async () => {
    const response = await api.get(
      `/admin/marks/students/${studentId}`
    );

    return response.data.data as StudentMark[];
  },
  enabled: validId && !!student,
});

  const department = student?.departmentName || student?.department?.name;

  const createdDate = student?.createdAt
    ? new Date(student.createdAt).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : undefined;

  return (
    <div className="min-h-screen bg-[#080E1B] text-slate-100">
      <div className="flex min-h-screen">
        {/* Existing Sidebar - Unchanged */}
        <DashboardSidebar
          portalLabel="Administration"
          navigation={navigation}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
          onLogout={logout}
        />

        <main className="min-w-0 flex-1 lg:ml-64">
          {/* Existing Header - Unchanged */}
          <DashboardHeader
            portalLabel="Administration"
            pageTitle="Student Details"
            userName={user?.fullName ?? "Administrator"}
            roleLabel="Administrator"
            onMenuClick={() => setMobileOpen(true)}
          />

          <div className="mx-auto max-w-[1600px] space-y-6 p-5 sm:p-8">
            {/* Back Navigation */}
            <button
              type="button"
              onClick={() => navigate("/admin/students")}
              className="flex items-center gap-2 text-sm text-slate-400 transition hover:text-cyan-300"
            >
              <ArrowLeft size={17} />
              Back to Students
            </button>

            {/* Loading */}
            {isLoading && (
              <div className="flex min-h-[450px] items-center justify-center gap-3 text-slate-400">
                <Loader2 size={24} className="animate-spin text-cyan-400" />
                Loading student details...
              </div>
            )}

            {/* Error */}
            {!validId && (
              <div className="rounded-2xl border border-rose-500/20 bg-rose-500/10 p-6 text-rose-300">
                Invalid student ID.
              </div>
            )}

            {validId && isError && (
              <div className="rounded-2xl border border-rose-500/20 bg-rose-500/10 p-6">
                <div className="flex items-center gap-3 text-rose-300">
                  <AlertCircle size={20} />
                  Unable to load student details.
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

            {/* Student Details */}
            {!isLoading && !isError && student && (
              <>
                {/* Profile Banner */}
                <section className="relative overflow-hidden rounded-2xl border border-slate-700 bg-gradient-to-br from-[#10253A] via-[#101A2B] to-[#171B3B] p-6 sm:p-8">
                  <div className="pointer-events-none absolute -bottom-24 right-10 h-52 w-52 rounded-full bg-cyan-500/10 blur-3xl" />

                  <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                    <div className="flex min-w-0 flex-col gap-5 sm:flex-row sm:items-center">
                      <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-3xl border border-cyan-400/40 bg-cyan-400/10 text-4xl font-bold text-cyan-300 shadow-[0_0_30px_rgba(34,211,238,0.12)]">
                        {student.fullName?.charAt(0).toUpperCase() ?? "S"}
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-3">
                          <h1 className="break-words text-2xl font-bold sm:text-3xl">
                            {student.fullName}
                          </h1>

                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              student.isActive
                                ? "bg-emerald-400/10 text-emerald-300"
                                : "bg-rose-400/10 text-rose-300"
                            }`}
                          >
                            <span className="mr-1.5">●</span>
                            {student.isActive ? "Active" : "Inactive"}
                          </span>
                        </div>

                        <p className="mt-2 text-sm text-slate-400">
                          Student ID: #{student.id}
                        </p>

                        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-300">
                          <span className="flex items-center gap-2">
                            <Mail size={16} className="text-slate-500" />
                            {student.email}
                          </span>

                          {student.phone && (
                            <span className="flex items-center gap-2">
                              <Phone size={16} className="text-slate-500" />
                              {student.phone}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigate("/admin/students")}
                      className="flex shrink-0 items-center justify-center gap-2 rounded-xl border border-cyan-400/30 bg-cyan-400/10 px-4 py-3 text-sm font-medium text-cyan-300 transition hover:bg-cyan-400/20"
                    >
                      <Users size={17} />
                      All Students
                    </button>
                  </div>
                </section>

                {/* Information Grid */}
                <section className="grid items-start gap-5 xl:grid-cols-2">
                  {/* Personal Information */}
                  <div className="xl:col-span-1">
                    <InformationCard
                      title="Personal Information"
                      icon={UserRound}
                    >
                      <DetailRow
                        icon={UserRound}
                        label="Full Name"
                        value={student.fullName}
                      />

                      <DetailRow
                        icon={Hash}
                        label="Student ID"
                        value={`#${student.id}`}
                      />

                      <DetailRow
                        icon={Mail}
                        label="Email Address"
                        value={student.email}
                      />

                      <DetailRow
                        icon={Phone}
                        label="Phone Number"
                        value={student.phone}
                      />

                      <DetailRow
                        icon={ShieldCheck}
                        label="Account Role"
                        value={student.role}
                      />

                      <DetailRow
                        icon={Calendar}
                        label="Account Created"
                        value={createdDate}
                      />
                    </InformationCard>
                  </div>

                  {/* Academic Information */}
                  <div className="xl:col-span-1">
                    <InformationCard
                      title="Academic Information"
                      icon={GraduationCap}
                    >
                      <DetailRow
                        icon={Building2}
                        label="Department"
                        value={department}
                      />

                      <DetailRow
                        icon={BookOpen}
                        label="Current Semester"
                        value={
                          student.semester
                            ? `Semester ${student.semester}`
                            : undefined
                        }
                      />

                      <DetailRow
                        icon={Hash}
                        label="Enrollment No."
                        value={student.enrollmentNo}
                      />

                      <DetailRow
                        icon={CalendarDays}
                        label="Admission / Created"
                        value={createdDate}
                      />
                    </InformationCard>
                  </div>

                  
{/* Attendance Overview */}
<div className="xl:col-span-2">
  <InformationCard
    title="Attendance Overview"
    icon={Activity}
  >
    {attendanceSummaryLoading ? (
      <div className="flex min-h-[250px] items-center justify-center">
        <Loader2 className="animate-spin text-cyan-400" size={26} />
      </div>
    ) : attendanceSummaryError ? (
      <div className="flex min-h-[250px] flex-col items-center justify-center text-center">
        <AlertCircle size={30} className="text-rose-400" />
        <p className="mt-3 text-sm text-rose-300">
          Unable to load attendance information.
        </p>
      </div>
    ) : attendanceSummary ? (
      <div className="space-y-6">
        {/* Overall Attendance */}
        <div className="flex flex-col items-center pt-2">
          <div className="flex h-36 w-36 items-center justify-center rounded-full border-[9px] border-cyan-400/20 shadow-[0_0_25px_rgba(34,211,238,0.08)]">
            <div className="text-center">
              <p className="text-3xl font-bold text-cyan-300">
                {attendanceSummary.overall.percentage}%
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Overall
              </p>
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Attendance Percentage
          </p>
        </div>

        {/* Attendance Statistics */}
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl border border-cyan-400/10 bg-cyan-400/5 p-3 text-center">
            <p className="text-xl font-bold text-cyan-300">
              {attendanceSummary.overall.present}
            </p>
            <p className="mt-1 text-xs text-slate-500">Present</p>
          </div>

          <div className="rounded-xl border border-rose-400/10 bg-rose-400/5 p-3 text-center">
            <p className="text-xl font-bold text-rose-300">
              {attendanceSummary.overall.absent}
            </p>
            <p className="mt-1 text-xs text-slate-500">Absent</p>
          </div>

          <div className="rounded-xl border border-violet-400/10 bg-violet-400/5 p-3 text-center">
            <p className="text-xl font-bold text-violet-300">
              {attendanceSummary.overall.totalLectures}
            </p>
            <p className="mt-1 text-xs text-slate-500">Total</p>
          </div>
        </div>

        {/* Subject-wise Attendance */}
        <div>
          <h3 className="mb-3 text-sm font-semibold text-slate-200">
            Subject-wise Attendance
          </h3>

          <div className="space-y-3">
            {attendanceSummary.subjects.map((subject) => (
              <div
                key={subject.subjectId}
                className="rounded-xl border border-slate-800 bg-[#0B1424] p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-200">
                      {subject.subjectName}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {subject.subjectCode}
                    </p>
                  </div>

                  <span className="shrink-0 text-sm font-semibold text-cyan-300">
                    {subject.percentage}%
                  </span>
                </div>

                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-400"
                    style={{
                      width: `${Math.min(100, Math.max(0, subject.percentage))}%`,
                    }}
                  />
                </div>

                <div className="mt-2 flex justify-between text-xs text-slate-500">
                  <span>
                    Present: {subject.present}
                  </span>
                  <span>
                    Absent: {subject.absent}
                  </span>
                  <span>
                    Total: {subject.totalLectures}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    ) : (
      <div className="flex min-h-[200px] items-center justify-center text-sm text-slate-500">
        No attendance information available.
      </div>
    )}
  </InformationCard>
</div>

                </section>


{/* Attendance History */}
<InformationCard
  title="Attendance History"
  icon={CalendarDays}
>
  {attendanceHistoryLoading ? (
    <div className="flex min-h-[120px] items-center justify-center">
      <Loader2 className="animate-spin text-cyan-400" size={24} />
    </div>
  ) : attendanceHistoryError ? (
    <p className="py-6 text-center text-sm text-rose-300">
      Unable to load attendance history.
    </p>
  ) : attendanceHistory?.attendance.length ? (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[650px] text-left text-sm">
        <thead>
          <tr className="border-b border-slate-800 text-xs text-slate-500">
            <th className="px-3 py-3">Date</th>
            <th className="px-3 py-3">Subject</th>
            <th className="px-3 py-3">Time</th>
            <th className="px-3 py-3">Room</th>
            <th className="px-3 py-3">Status</th>
          </tr>
        </thead>

        <tbody>
          {attendanceHistory.attendance.map((record) => (
            <tr
              key={record.id}
              className="border-b border-slate-800/70 last:border-0"
            >
              <td className="px-3 py-4 text-slate-300">
                {new Date(
                  `${record.lectureDate}T00:00:00`
                ).toLocaleDateString("en-IN")}
              </td>

              <td className="px-3 py-4">
                <p className="font-medium text-slate-200">
                  {record.subject.name}
                </p>
                <p className="text-xs text-slate-500">
                  {record.subject.code}
                </p>
              </td>

              <td className="px-3 py-4 text-slate-400">
                {record.startTime.slice(0, 5)} -{" "}
                {record.endTime.slice(0, 5)}
              </td>

              <td className="px-3 py-4 text-slate-400">
                {record.roomNumber}
              </td>

              <td className="px-3 py-4">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    record.status === "PRESENT"
                      ? "bg-emerald-400/10 text-emerald-300"
                      : "bg-rose-400/10 text-rose-300"
                  }`}
                >
                  {record.status}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <p className="py-6 text-center text-sm text-slate-500">
      No attendance history available.
    </p>
  )}
</InformationCard>

               
                 
{/* Lower Analytics */}
<section className="grid gap-5 lg:grid-cols-1">
  <InformationCard
    title="Academic Performance"
    icon={Activity}
  >
    {marksLoading ? (
      <div className="flex min-h-[180px] items-center justify-center">
        <Loader2 className="animate-spin text-violet-400" size={26} />
      </div>
    ) : marksError ? (
      <p className="py-8 text-center text-sm text-rose-300">
        Unable to load academic results.
      </p>
    ) : studentMarks && studentMarks.length > 0 ? (
      <div className="space-y-4">
        {studentMarks.map((mark) => {
          const obtained = Number(mark.obtainedMarks);
          const maximum = Number(mark.maxMarks);
          const percentage =
            maximum > 0 ? (obtained / maximum) * 100 : 0;

          return (
            <div
              key={mark.id}
              className="rounded-xl border border-slate-800 bg-[#0B1424] p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-slate-200">
                    {mark.subject.name}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {mark.subject.code} · {mark.assessmentName}
                  </p>
                </div>

                <span className="rounded-full bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-300">
                  {mark.status}
                </span>
              </div>

              <div className="mt-4 flex items-end justify-between">
                <div>
                  <p className="text-2xl font-bold text-violet-300">
                    {obtained}
                    <span className="text-sm font-normal text-slate-500">
                      {" "}/ {maximum}
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {mark.assessmentType}
                  </p>
                </div>

                <p className="text-sm font-semibold text-cyan-300">
                  {percentage.toFixed(1)}%
                </p>
              </div>

              <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-400"
                  style={{
                    width: `${Math.min(100, Math.max(0, percentage))}%`,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    ) : (
      <p className="py-8 text-center text-sm text-slate-500">
        No approved marks available for this student.
      </p>
    )}
  </InformationCard>
</section>


                {/* Footer */}
                <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-5 text-xs text-slate-600">
                  <span>College ERP · Administration Portal</span>
                </footer>

                {isFetching && (
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Loader2 size={13} className="animate-spin" />
                    Refreshing student information...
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
