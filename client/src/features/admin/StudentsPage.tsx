import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import AddStudentDialog from "./components/AddStudentDialog";
import EditStudentDialog from "./components/EditStudentDialog";
import {
  GraduationCap,
  LayoutDashboard,
  Users,
  Building2,
  ShieldCheck,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  FileText,
  Settings,
  LogOut,
  Search,
  Bell,
  ChevronDown,
  Plus,
  RefreshCw,
  MoreHorizontal,
  UserRound,
  Mail,
  Filter,
  X,
} from "lucide-react";

import api from "@/api/axios";
import { useAuthStore } from "@/stores/authStore";
import StudentDetailsDialog from "./components/StudentDetailsDialog";

interface Student {
  id: number;
  fullName: string;
  email: string;
  role: "STUDENT";
  isActive: boolean;
}

interface StudentsResponse {
  success: boolean;
  count: number;
  users: Student[];
}

type StatusFilter = "ALL" | "ACTIVE" | "INACTIVE";

function StudentsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [addStudentOpen, setAddStudentOpen] = useState(false);
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const token = useAuthStore((state) => state.token);
  const [editStudentOpen, setEditStudentOpen] = useState(false);
  const [editStudentId, setEditStudentId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [detailsStudentId, setDetailsStudentId] = useState<
    number | string | null
  >(null);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const {
    data: students = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["admin-students"],
    queryFn: async () => {
      const response = await api.get<StudentsResponse>(
        "/admin/users?role=STUDENT",
      );
      return response.data.users;
    },
  });

  const statusMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: number; isActive: boolean }) => {
      const response = await api.patch(`/admin/users/${id}/status`, {
        isActive,
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-students"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      setSelectedStudent(null);
    },
  });

  const filteredStudents = useMemo(() => {
    return students.filter((student) => {
      const matchesSearch =
        student.fullName.toLowerCase().includes(search.toLowerCase()) ||
        student.email.toLowerCase().includes(search.toLowerCase()) ||
        String(student.id).includes(search);

      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && student.isActive) ||
        (statusFilter === "INACTIVE" && !student.isActive);

      return matchesSearch && matchesStatus;
    });
  }, [students, search, statusFilter]);

  const activeCount = students.filter((student) => student.isActive).length;
  const inactiveCount = students.length - activeCount;

  const handleStatusChange = (student: Student) => {
    const nextStatus = !student.isActive;
    const action = nextStatus ? "activate" : "deactivate";

    if (
      !window.confirm(`Are you sure you want to ${action} ${student.fullName}?`)
    ) {
      return;
    }

    statusMutation.mutate({
      id: student.id,
      isActive: nextStatus,
    });
  };

  const navItems = [
  { label: "Overview", icon: LayoutDashboard, path: "/admin" },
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
              {navItems.map(({ label, icon: Icon, path }) => {
                const active = label === "Students";

                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => path && navigate(path)}
disabled={!path}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${
                      active
                        ? "border border-cyan-400/10 bg-cyan-400/10 font-medium text-cyan-300"
                        : path
                          ? "text-slate-400 hover:bg-white/5 hover:text-white"
                          : "cursor-not-allowed text-slate-600"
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

        {/* Main */}
        <main className="min-w-0 flex-1">
          {/* Topbar */}
          <header className="sticky top-0 z-10 flex h-20 items-center justify-between border-b border-slate-800 bg-[#080E1B]/90 px-5 backdrop-blur-xl sm:px-8">
            <div>
              <p className="text-xs text-slate-500">
                Administration / Students
              </p>
              <h2 className="text-sm font-semibold sm:text-base">
                Student Management
              </h2>
            </div>

            <div className="flex items-center gap-3 sm:gap-5">
              <button
                type="button"
                className="relative rounded-xl border border-slate-700 p-2.5 text-slate-400"
                aria-label="Notifications"
              >
                <Bell size={18} />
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

          <div className="mx-auto max-w-[1600px] space-y-7 p-5 sm:p-8">
            {/* Heading */}
            <section className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="mb-2 text-sm text-cyan-300">
                  Manage your institution
                </p>
                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  Students
                </h1>
                <p className="mt-2 text-sm text-slate-400">
                  View and manage all registered student accounts.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setAddStudentOpen(true)}
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:brightness-110"
              >
                <Plus size={18} />
                Add Student
              </button>
            </section>

            {/* Summary cards */}
            <section className="grid gap-4 sm:grid-cols-3">
              {[
                {
                  label: "Total Students",
                  value: students.length,
                  icon: Users,
                  color: "text-cyan-300 bg-cyan-400/10",
                },
                {
                  label: "Active Students",
                  value: activeCount,
                  icon: GraduationCap,
                  color: "text-emerald-300 bg-emerald-400/10",
                },
                {
                  label: "Inactive Students",
                  value: inactiveCount,
                  icon: UserRound,
                  color: "text-amber-300 bg-amber-400/10",
                },
              ].map(({ label, value, icon: Icon, color }) => (
                <article
                  key={label}
                  className="rounded-2xl border border-slate-800 bg-[#101A2B] p-5"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-slate-400">{label}</p>
                    <div className={`rounded-xl p-2.5 ${color}`}>
                      <Icon size={19} />
                    </div>
                  </div>
                  <p className="mt-4 text-3xl font-bold">
                    {isLoading ? "—" : value}
                  </p>
                </article>
              ))}
            </section>

            {/* Student table */}
            <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#101A2B]">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 p-5">
                <div>
                  <h2 className="font-semibold">All Students</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    {filteredStudents.length} records found
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => refetch()}
                  className="flex items-center gap-2 rounded-xl border border-slate-700 px-3 py-2 text-sm text-slate-300 hover:border-cyan-400/40 hover:text-cyan-300"
                >
                  <RefreshCw size={15} />
                  Refresh
                </button>
              </div>

              {/* Filters */}
              <div className="flex flex-col gap-3 border-b border-slate-800 p-5 md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-2 rounded-xl border border-slate-700 bg-[#0B1423] px-3 py-2.5 md:w-80">
                  <Search size={17} className="shrink-0 text-slate-500" />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search name, email or ID..."
                    className="w-full bg-transparent text-sm outline-none placeholder:text-slate-500"
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch("")}
                      aria-label="Clear search"
                    >
                      <X size={15} className="text-slate-500" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Filter size={16} className="text-slate-500" />
                  {(["ALL", "ACTIVE", "INACTIVE"] as StatusFilter[]).map(
                    (status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setStatusFilter(status)}
                        className={`rounded-lg px-3 py-2 text-xs font-medium transition ${
                          statusFilter === status
                            ? "bg-cyan-400/10 text-cyan-300 ring-1 ring-cyan-400/20"
                            : "text-slate-400 hover:bg-white/5"
                        }`}
                      >
                        {status === "ALL"
                          ? "All"
                          : status === "ACTIVE"
                            ? "Active"
                            : "Inactive"}
                      </button>
                    ),
                  )}
                </div>
              </div>

              {isError && (
                <div className="m-5 rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-300">
                  Failed to load students. Please check your backend connection.
                  <button
                    type="button"
                    onClick={() => refetch()}
                    className="ml-2 underline"
                  >
                    Retry
                  </button>
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left">
                  <thead>
                    <tr className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-500">
                      <th className="px-5 py-4 font-medium">Student</th>
                      <th className="px-5 py-4 font-medium">Student ID</th>
                      <th className="px-5 py-4 font-medium">Email Address</th>
                      <th className="px-5 py-4 font-medium">Status</th>
                      <th className="px-5 py-4 text-right font-medium">
                        Action
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-800/80">
                    {isLoading &&
                      Array.from({ length: 4 }).map((_, index) => (
                        <tr key={index}>
                          {Array.from({ length: 5 }).map((__, cell) => (
                            <td key={cell} className="px-5 py-5">
                              <div className="h-4 animate-pulse rounded bg-slate-800" />
                            </td>
                          ))}
                        </tr>
                      ))}

                    {!isLoading &&
                      !isError &&
                      filteredStudents.map((student) => (
                        <tr
                          key={student.id}
                          className="transition hover:bg-white/[0.025]"
                        >
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-400/10 font-semibold text-cyan-300">
                                {student.fullName?.charAt(0).toUpperCase() ??
                                  "S"}
                              </div>
                              <div>
                                <p className="text-sm font-medium text-slate-200">
                                  {student.fullName}
                                </p>
                                <p className="text-xs text-slate-500">
                                  Student
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-4 text-sm text-slate-400">
                            #{student.id}
                          </td>

                          <td className="px-5 py-4">
                            <div className="flex items-center gap-2 text-sm text-slate-400">
                              <Mail size={15} className="text-slate-500" />
                              {student.email}
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <span
                              className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium ${
                                student.isActive
                                  ? "bg-emerald-400/10 text-emerald-300"
                                  : "bg-rose-400/10 text-rose-300"
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  student.isActive
                                    ? "bg-emerald-400"
                                    : "bg-rose-400"
                                }`}
                              />
                              {student.isActive ? "Active" : "Inactive"}
                            </span>
                          </td>

                          <td className="px-5 py-4 text-right">
                            <button
                              type="button"
                              onClick={() => setSelectedStudent(student)}
                              className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white"
                              aria-label={`Actions for ${student.fullName}`}
                            >
                              <MoreHorizontal size={19} />
                            </button>
                          </td>
                        </tr>
                      ))}

                    {!isLoading &&
                      !isError &&
                      filteredStudents.length === 0 && (
                        <tr>
                          <td colSpan={5} className="px-5 py-16 text-center">
                            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800 text-slate-400">
                              <GraduationCap size={23} />
                            </div>
                            <p className="font-medium text-slate-300">
                              No students found
                            </p>
                            <p className="mt-1 text-sm text-slate-500">
                              Try changing your search or status filter.
                            </p>
                          </td>
                        </tr>
                      )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </main>
      </div>

      {/* Student action dialog */}
      {selectedStudent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setSelectedStudent(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="student-dialog-title"
            className="w-full max-w-md rounded-2xl border border-slate-700 bg-[#101A2B] p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 id="student-dialog-title" className="text-lg font-semibold">
                Student Actions
              </h2>
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="rounded-lg p-2 text-slate-400 hover:bg-white/5"
                aria-label="Close dialog"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mb-6 flex items-center gap-3 rounded-xl bg-[#0B1423] p-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-400/10 font-semibold text-cyan-300">
                {selectedStudent.fullName.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="truncate font-medium">
                  {selectedStudent.fullName}
                </p>
                <p className="truncate text-xs text-slate-500">
                  {selectedStudent.email}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Student ID: #{selectedStudent.id}
                </p>
              </div>
            </div>
<div className="space-y-3">
            <button
              type="button"
              disabled={statusMutation.isPending}
              onClick={() => handleStatusChange(selectedStudent)}
              className={`w-full rounded-xl px-4 py-3 text-sm font-semibold transition disabled:opacity-50 ${
                selectedStudent.isActive
                  ? "bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
                  : "bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
              }`}
            >
              {statusMutation.isPending
                ? "Updating..."
                : selectedStudent.isActive
                  ? "Deactivate Student"
                  : "Activate Student"}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditStudentId(selectedStudent.id);
                setEditStudentOpen(true);
                setSelectedStudent(null);
              }}
              className="w-full rounded-xl border border-cyan-400/20 px-4 py-3 text-sm font-semibold text-cyan-300 transition hover:bg-cyan-400/10"
            >
              Edit Academic Details
            </button>

            <button
              type="button"
              onClick={() => {
                setDetailsStudentId(selectedStudent.id);
                setDetailsOpen(true);
                setSelectedStudent(null);
              }}
              className=" w-full rounded-xl border border-cyan-400/20 px-4 py-3 text-sm font-semibold text-cyan-300 transition hover:bg-cyan-400/10"
            >
              View Details
            </button>
</div>
            {statusMutation.isError && (
              <p className="mt-3 text-sm text-rose-300">
                Unable to update student status. Please try again.
              </p>
            )}
          </div>
        </div>
      )}

      
      <AddStudentDialog
        open={addStudentOpen}
        onOpenChange={setAddStudentOpen}
        token={token ?? ""}
        onCreated={() => refetch()}
      />

      <StudentDetailsDialog
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
        studentId={detailsStudentId}
        token={token ?? ""}
      />

      <EditStudentDialog
        open={editStudentOpen}
        onOpenChange={setEditStudentOpen}
        studentId={editStudentId}
        onUpdated={() => refetch()}
      />
      </div>
  );
}

export default StudentsPage;
