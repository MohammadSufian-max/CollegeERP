import { useEffect, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  GraduationCap,
  LayoutDashboard,
  Users,
  UserRound,
  ShieldCheck,
  Building2,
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
  Mail,
  X,
  Eye,
  Pencil,
  UserCheck,
  UserX,
  Loader2,
  Filter,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import api from "@/api/axios";
import { useAuthStore } from "@/stores/authStore";

interface Department {
  id: number;
  name: string;
  isActive?: boolean;
}

interface Faculty {
  id: number;
  fullName: string;
  email: string;
  role: "FACULTY";
  isActive: boolean;
  departmentId?: number | null;
  departmentName?: string | null;
  department?: {
    id: number;
    name: string;
  } | null;
  createdAt?: string;
  updatedAt?: string;
}

interface Subject {
  id: number;
  name: string;
  code: string;
  credits: number;
  semester: number;
  departmentId: number;
  isActive: boolean;
}

interface FacultySubjectAssignment {
  id: number;
  facultyId: number;
  facultyName: string;
  facultyEmail: string;
  subjectId: number;
  subjectName: string;
  subjectCode: string;
  semester: number;
  assignedAt: string;
}

const facultySchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters"),
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address"),
  password: z.string(),
  departmentId: z.string().min(1, "Please select a department"),
  subjectIds: z.array(z.number()),
});

type FacultyFormValues = z.infer<typeof facultySchema>;

type StatusFilter = "ALL" | "ACTIVE" | "INACTIVE";
type DialogMode = "ADD" | "EDIT" | "VIEW" | null;

const ITEMS_PER_PAGE = 8;

const navItems = [
  { label: "Overview", path: "/admin", icon: LayoutDashboard },
  { label: "Students", path: "/admin/students", icon: Users },
  { label: "Faculty", path: "/admin/faculty", icon: UserRound },
  { label: "Departments", path: "/admin/departments", icon: Building2 },
  { label: "Subjects", path: "/admin/subjects", icon: BookOpen },
  { label: "Timetable", path: "/admin/timetable", icon: CalendarDays },
  { label: "Attendance", path: "/admin/attendance", icon: ClipboardCheck },
  { label: "Marks & Results", path: "/admin/marks", icon: FileText },
    {
  label: "Access Control",
  icon: ShieldCheck,
  path: "/admin/access-control",
},
];

function getErrorMessage(error: unknown, fallback: string) {
  const err = error as {
    response?: { data?: { message?: string } };
    message?: string;
  };

  return err?.response?.data?.message || err?.message || fallback;
}

function normalizeList<T>(data: any, key: string): T[] {
  const result = data?.[key] ?? data?.data?.[key] ?? [];
  return Array.isArray(result) ? result : [];
}

function formatDate(date?: string) {
  if (!date) return "—";

  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function FacultyPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [page, setPage] = useState(1);
  const [selectedFaculty, setSelectedFaculty] = useState<Faculty | null>(null);
  const [dialogMode, setDialogMode] = useState<DialogMode>(null);
  const [formError, setFormError] = useState("");
  const [showActions, setShowActions] = useState(false);
  const [details, setDetails] = useState<Faculty | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const schema = useMemo(
    () =>
      facultySchema.superRefine((values, ctx) => {
        if (dialogMode === "ADD" && values.password.length < 8) {
          ctx.addIssue({
            code: "custom",
            path: ["password"],
            message: "Password must be at least 8 characters",
          });
        }
      }),
    [dialogMode],
  );

  const facultyForm = useForm<FacultyFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      departmentId: "",
      subjectIds: [],
    },
  });

  const {
    register,
    control,
    handleSubmit: submitFacultyForm,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = facultyForm;

  const selectedDepartmentId = watch("departmentId");
  const selectedSubjectIds = watch("subjectIds");

  // -------------------- DATA QUERIES --------------------

  const {
    data: faculty = [],
    isPending: facultyLoading,
    isError: facultyError,
    error: facultyErrorObject,
    refetch: refetchFaculty,
  } = useQuery({
    queryKey: ["admin-faculty"],
    queryFn: async () => {
      const response = await api.get("/admin/users?role=FACULTY");
      return normalizeList<Faculty>(response.data, "users");
    },
  });

  const {
    data: departments = [],
    isPending: departmentsLoading,
  } = useQuery({
    queryKey: ["admin-departments"],
    queryFn: async () => {
      const response = await api.get("/departments");
      return normalizeList<Department>(response.data, "departments");
    },
  });

  const {
    data: subjects = [],
    isPending: subjectsLoading,
  } = useQuery({
    queryKey: ["admin-subjects"],
    queryFn: async () => {
      const response = await api.get("/subjects");
      return normalizeList<Subject>(response.data, "subjects");
    },
  });

  const {
    data: facultySubjectAssignments = [],
    isPending: assignmentsLoading,
  } = useQuery({
    queryKey: ["admin-faculty-subject-assignments"],
    queryFn: async () => {
      const response = await api.get("/admin/faculty-subjects");
      return normalizeList<FacultySubjectAssignment>(
        response.data,
        "assignments",
      );
    },
  });

  // -------------------- MUTATIONS --------------------

  const createMutation = useMutation({
    mutationFn: async () => {
      const values = facultyForm.getValues();

      return api.post("/admin/users", {
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        password: values.password,
        role: "FACULTY",
        departmentId: Number(values.departmentId),
      });
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-faculty"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] }),
      ]);
      closeDialog();
    },
    onError: (error) => {
      setFormError(getErrorMessage(error, "Failed to create faculty."));
    },
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!selectedFaculty) {
        throw new Error("Faculty not selected.");
      }

      const values = facultyForm.getValues();

      return api.patch(`/admin/faculty/${selectedFaculty.id}`, {
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        departmentId: Number(values.departmentId),
      });
    },
    onSuccess: async () => {
      try {
        await updateFacultySubjectsMutation.mutateAsync();

        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ["admin-faculty"] }),
          queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] }),
          queryClient.invalidateQueries({
            queryKey: ["admin-faculty-subject-assignments"],
          }),
        ]);

        closeDialog();
      } catch {
        // Assignment mutation displays its own error.
      }
    },
    onError: (error) => {
      setFormError(getErrorMessage(error, "Failed to update faculty."));
    },
  });

  const updateFacultySubjectsMutation = useMutation({
    mutationFn: async () => {
      if (!selectedFaculty) {
        throw new Error("Faculty not selected.");
      }

      const currentAssignments = facultySubjectAssignments.filter(
        (item) => item.facultyId === selectedFaculty.id,
      );

      const currentSubjectIds = currentAssignments.map(
        (item) => item.subjectId,
      );

      const toAssign = selectedSubjectIds.filter(
        (id) => !currentSubjectIds.includes(id),
      );

      const toRemove = currentAssignments.filter(
        (item) => !selectedSubjectIds.includes(item.subjectId),
      );

      for (const subjectId of toAssign) {
        await api.post("/admin/faculty-subjects", {
          facultyId: selectedFaculty.id,
          subjectId,
        });
      }

      for (const assignment of toRemove) {
        await api.delete(`/admin/faculty-subjects/${assignment.id}`);
      }
    },
    onError: (error) => {
      setFormError(
        getErrorMessage(error, "Failed to update faculty subjects."),
      );
    },
  });

  const statusMutation = useMutation({
    mutationFn: async ({
      id,
      isActive,
    }: {
      id: number;
      isActive: boolean;
    }) => {
      return api.patch(`/admin/users/${id}/status`, { isActive });
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-faculty"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] }),
      ]);
    },
  });

  // -------------------- DIALOG HANDLERS --------------------

  function closeDialog() {
    setDialogMode(null);
    setSelectedFaculty(null);
    setDetails(null);
    setFormError("");
    setShowActions(false);

    reset({
      fullName: "",
      email: "",
      password: "",
      departmentId: "",
      subjectIds: [],
    });
  }

  function openAddDialog() {
    setSelectedFaculty(null);
    setFormError("");

    reset({
      fullName: "",
      email: "",
      password: "",
      departmentId: "",
      subjectIds: [],
    });

    setDialogMode("ADD");
  }

  function openEditDialog(member: Faculty) {
    setSelectedFaculty(member);

    const assignedIds = facultySubjectAssignments
      .filter((item) => item.facultyId === member.id)
      .map((item) => item.subjectId);

    reset({
      fullName: member.fullName,
      email: member.email,
      password: "",
      departmentId: String(
        member.departmentId ?? member.department?.id ?? "",
      ),
      subjectIds: assignedIds,
    });

    setFormError("");
    setShowActions(false);
    setDialogMode("EDIT");
  }

  async function openViewDialog(member: Faculty) {
    setSelectedFaculty(member);
    setDetails(null);
    setDetailsLoading(true);
    setDialogMode("VIEW");
    setShowActions(false);

    try {
      const response = await api.get(`/admin/users/${member.id}`);
      setDetails(response.data.user ?? response.data.data?.user ?? member);
    } catch {
      setDetails(member);
    } finally {
      setDetailsLoading(false);
    }
  }

  function handleFormSubmit(_values: FacultyFormValues) {
    setFormError("");

    if (dialogMode === "ADD") {
      createMutation.mutate();
    } else if (dialogMode === "EDIT") {
      updateMutation.mutate();
    }
  }

  function handleStatusChange(member: Faculty) {
    statusMutation.mutate({
      id: member.id,
      isActive: !member.isActive,
    });
    setShowActions(false);
  }

  // -------------------- FILTERING --------------------

  const filteredFaculty = useMemo(() => {
    return faculty.filter((member) => {
      const searchMatch =
        member.fullName.toLowerCase().includes(search.toLowerCase()) ||
        member.email.toLowerCase().includes(search.toLowerCase()) ||
        (member.departmentName || member.department?.name || "")
          .toLowerCase()
          .includes(search.toLowerCase());

      const statusMatch =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && member.isActive) ||
        (statusFilter === "INACTIVE" && !member.isActive);

      return searchMatch && statusMatch;
    });
  }, [faculty, search, statusFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredFaculty.length / ITEMS_PER_PAGE),
  );

  const paginatedFaculty = useMemo(() => {
    const start = (page - 1) * ITEMS_PER_PAGE;
    return filteredFaculty.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredFaculty, page]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const isSaving =
    createMutation.isPending ||
    updateMutation.isPending ||
    updateFacultySubjectsMutation.isPending;

  // -------------------- UI --------------------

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
        const active = label === "Faculty";

        return (
          <button
            key={label}
            type="button"
            onClick={() => navigate(path)}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${
              active
                ? "border border-cyan-400/10 bg-cyan-400/10 font-medium text-cyan-300"
                : "text-slate-400 hover:bg-white/5 hover:text-white"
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

        {/* MAIN CONTENT */}
        <main className="min-w-0 flex-1">
          {/* Topbar */}
<header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-slate-800 bg-[#080E1B]/90 px-5 backdrop-blur-xl sm:px-8">
  <div>
    <p className="text-xs text-slate-500">
      Administration / Faculty
    </p>
    <h2 className="text-sm font-semibold sm:text-base">
      Faculty Management
    </h2>
  </div>

  <div className="flex items-center gap-3 sm:gap-5">
    <button
      type="button"
      className="relative rounded-xl border border-slate-700 p-2.5 text-slate-400 hover:bg-white/5"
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
        <p className="text-xs text-slate-500">
          Administrator
        </p>
      </div>

      <ChevronDown
        size={15}
        className="hidden text-slate-500 sm:block"
      />
    </div>
  </div>
</header>

          <div className="space-y-6 p-5 sm:p-8">
            {/* PAGE TITLE */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h1 className="text-2xl font-bold text-white">
                  Faculty Members
                </h1>
                <p className="mt-1 text-sm text-slate-400">
                  Manage faculty profiles, departments and subject assignments.
                </p>
              </div>

              <button
                onClick={openAddDialog}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300"
              >
                <Plus size={17} />
                Add Faculty
              </button>
            </div>

            {/* SUMMARY CARDS */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-800 bg-[#0E1728] p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-slate-400">Total Faculty</p>
                  <UserRound className="text-cyan-300" size={20} />
                </div>
                <p className="mt-3 text-3xl font-bold text-white">
                  {faculty.length}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-[#0E1728] p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-slate-400">Active Faculty</p>
                  <UserCheck className="text-emerald-300" size={20} />
                </div>
                <p className="mt-3 text-3xl font-bold text-white">
                  {faculty.filter((member) => member.isActive).length}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-[#0E1728] p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-slate-400">Inactive Faculty</p>
                  <UserX className="text-rose-300" size={20} />
                </div>
                <p className="mt-3 text-3xl font-bold text-white">
                  {faculty.filter((member) => !member.isActive).length}
                </p>
              </div>
            </div>

            {/* FILTERS */}
            <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-[#0E1728] p-4 md:flex-row">
              <div className="relative flex-1">
                <Search
                  size={17}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search faculty by name, email or department..."
                  className="h-11 w-full rounded-xl border border-slate-700 bg-[#080E1B] pl-11 pr-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400"
                />
              </div>

              <div className="flex gap-2">
                <div className="relative">
                  <Filter
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                  />
                  <select
                    value={statusFilter}
                    onChange={(event) =>
                      setStatusFilter(event.target.value as StatusFilter)
                    }
                    className="h-11 rounded-xl border border-slate-700 bg-[#080E1B] pl-9 pr-8 text-sm text-slate-300 outline-none focus:border-cyan-400"
                  >
                    <option value="ALL">All Status</option>
                    <option value="ACTIVE">Active</option>
                    <option value="INACTIVE">Inactive</option>
                  </select>
                </div>

                <button
                  onClick={() => refetchFaculty()}
                  className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700 text-slate-400 transition hover:border-cyan-400/40 hover:text-cyan-300"
                  title="Refresh"
                >
                  <RefreshCw
                    size={17}
                    className={facultyLoading ? "animate-spin" : ""}
                  />
                </button>
              </div>
            </div>

            {/* FACULTY TABLE */}
            <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0E1728]">
              <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
                <div>
                  <h3 className="font-semibold text-white">Faculty Directory</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {filteredFaculty.length} faculty member(s) found
                  </p>
                </div>
              </div>

              {facultyLoading ? (
                <div className="flex items-center justify-center gap-3 py-16 text-sm text-slate-400">
                  <Loader2 size={20} className="animate-spin text-cyan-300" />
                  Loading faculty...
                </div>
              ) : facultyError ? (
                <div className="p-8 text-center">
                  <p className="text-sm text-rose-300">
                    {getErrorMessage(
                      facultyErrorObject,
                      "Failed to load faculty.",
                    )}
                  </p>
                  <button
                    onClick={() => refetchFaculty()}
                    className="mt-3 text-sm text-cyan-300 hover:text-cyan-200"
                  >
                    Try again
                  </button>
                </div>
              ) : paginatedFaculty.length === 0 ? (
                <div className="py-16 text-center">
                  <UserRound
                    size={34}
                    className="mx-auto text-slate-600"
                  />
                  <p className="mt-3 text-sm font-medium text-slate-300">
                    No faculty members found
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Try changing your search or filters.
                  </p>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[760px] text-left">
                      <thead className="bg-[#0A1322] text-xs uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-5 py-4 font-medium">Faculty</th>
                          <th className="px-5 py-4 font-medium">Department</th>
                          <th className="px-5 py-4 font-medium">Joined</th>
                          <th className="px-5 py-4 font-medium">Status</th>
                          <th className="px-5 py-4 text-right font-medium">
                            Actions
                          </th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-800">
                        {paginatedFaculty.map((member) => (
                          <tr
                            key={member.id}
                            className="transition hover:bg-slate-800/20"
                          >
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-400/10 text-sm font-semibold text-cyan-300">
                                  {member.fullName.charAt(0).toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-medium text-white">
                                    {member.fullName}
                                  </p>
                                  <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-slate-500">
                                    <Mail size={12} />
                                    {member.email}
                                  </p>
                                </div>
                              </div>
                            </td>

                            <td className="px-5 py-4 text-sm text-slate-300">
                              {member.departmentName ||
                                member.department?.name ||
                                "—"}
                            </td>

                            <td className="px-5 py-4 text-sm text-slate-400">
                              {formatDate(member.createdAt)}
                            </td>

                            <td className="px-5 py-4">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                                  member.isActive
                                    ? "bg-emerald-400/10 text-emerald-300"
                                    : "bg-rose-400/10 text-rose-300"
                                }`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${
                                    member.isActive
                                      ? "bg-emerald-300"
                                      : "bg-rose-300"
                                  }`}
                                />
                                {member.isActive ? "Active" : "Inactive"}
                              </span>
                            </td>

                            <td className="px-5 py-4">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  onClick={() => openViewDialog(member)}
                                  title="View"
                                  className="rounded-lg border border-slate-700 p-2 text-slate-400 transition hover:border-cyan-400/40 hover:text-cyan-300"
                                >
                                  <Eye size={16} />
                                </button>

                                <button
                                  onClick={() => openEditDialog(member)}
                                  title="Edit"
                                  className="rounded-lg border border-slate-700 p-2 text-slate-400 transition hover:border-violet-400/40 hover:text-violet-300"
                                >
                                  <Pencil size={16} />
                                </button>

                                <button
                                  onClick={() => handleStatusChange(member)}
                                  disabled={statusMutation.isPending}
                                  title={
                                    member.isActive ? "Deactivate" : "Activate"
                                  }
                                  className={`rounded-lg border border-slate-700 p-2 transition ${
                                    member.isActive
                                      ? "text-slate-400 hover:border-rose-400/40 hover:text-rose-300"
                                      : "text-slate-400 hover:border-emerald-400/40 hover:text-emerald-300"
                                  }`}
                                >
                                  {member.isActive ? (
                                    <UserX size={16} />
                                  ) : (
                                    <UserCheck size={16} />
                                  )}
                                </button>

                                <button
                                  onClick={() => {
                                    setSelectedFaculty(member);
                                    setShowActions(true);
                                  }}
                                  title="More actions"
                                  className="rounded-lg border border-slate-700 p-2 text-slate-400 transition hover:text-white"
                                >
                                  <MoreHorizontal size={16} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* PAGINATION */}
                  <div className="flex flex-col justify-between gap-3 border-t border-slate-800 px-5 py-4 sm:flex-row sm:items-center">
                    <p className="text-xs text-slate-500">
                      Showing{" "}
                      {filteredFaculty.length === 0
                        ? 0
                        : (page - 1) * ITEMS_PER_PAGE + 1}
                      {" - "}
                      {Math.min(page * ITEMS_PER_PAGE, filteredFaculty.length)}{" "}
                      of {filteredFaculty.length}
                    </p>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setPage((current) => Math.max(1, current - 1))}
                        disabled={page === 1}
                        className="rounded-lg border border-slate-700 p-2 text-slate-400 transition hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <ChevronLeft size={16} />
                      </button>

                      <span className="px-2 text-xs text-slate-400">
                        Page {page} of {totalPages}
                      </span>

                      <button
                        onClick={() =>
                          setPage((current) => Math.min(totalPages, current + 1))
                        }
                        disabled={page === totalPages}
                        className="rounded-lg border border-slate-700 p-2 text-slate-400 transition hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </main>
      </div>

      {/* MORE ACTIONS MODAL */}
      {showActions && selectedFaculty && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setShowActions(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-slate-700 bg-[#101B2D] p-5 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-semibold text-white">Faculty Actions</h3>
              <button
                onClick={() => setShowActions(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <p className="mb-4 text-sm text-slate-400">
              {selectedFaculty.fullName}
            </p>

            <div className="space-y-2">
              <button
                onClick={() => openViewDialog(selectedFaculty)}
                className="flex w-full items-center gap-3 rounded-xl border border-slate-700 p-3 text-sm text-slate-300 transition hover:border-cyan-400/40 hover:bg-cyan-400/5"
              >
                <Eye size={17} className="text-cyan-300" />
                View Profile
              </button>

              <button
                onClick={() => openEditDialog(selectedFaculty)}
                className="flex w-full items-center gap-3 rounded-xl border border-slate-700 p-3 text-sm text-slate-300 transition hover:border-violet-400/40 hover:bg-violet-400/5"
              >
                <Pencil size={17} className="text-violet-300" />
                Edit Faculty
              </button>

              <button
                onClick={() => handleStatusChange(selectedFaculty)}
                className="flex w-full items-center gap-3 rounded-xl border border-slate-700 p-3 text-sm text-slate-300 transition hover:border-rose-400/40 hover:bg-rose-400/5"
              >
                {selectedFaculty.isActive ? (
                  <>
                    <UserX size={17} className="text-rose-300" />
                    Deactivate Faculty
                  </>
                ) : (
                  <>
                    <UserCheck size={17} className="text-emerald-300" />
                    Activate Faculty
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD / EDIT FACULTY DIALOG */}
      {(dialogMode === "ADD" || dialogMode === "EDIT") && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm"
          onClick={closeDialog}
        >
          <div
            className="my-8 w-full max-w-xl overflow-hidden rounded-2xl border border-slate-700 bg-[#101B2D] shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 px-6 py-5">
              <div>
                <h2 className="text-lg font-semibold text-white">
                  {dialogMode === "ADD" ? "Add New Faculty" : "Edit Faculty"}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {dialogMode === "ADD"
                    ? "Create a faculty account."
                    : "Update faculty details and assigned subjects."}
                </p>
              </div>

              <button
                onClick={closeDialog}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white"
              >
                <X size={19} />
              </button>
            </div>

            <form
              onSubmit={submitFacultyForm(handleFormSubmit)}
              className="space-y-5 p-6"
            >
              {formError && (
                <div className="rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-300">
                  {formError}
                </div>
              )}

              {/* FULL NAME */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Full Name
                </label>
                <input
                  {...register("fullName")}
                  type="text"
                  placeholder="Enter faculty full name"
                  className="h-12 w-full rounded-xl border border-slate-700 bg-[#080E1B] px-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400"
                />
                {errors.fullName && (
                  <p className="mt-1 text-xs text-rose-400">
                    {errors.fullName.message}
                  </p>
                )}
              </div>

              {/* EMAIL */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Email Address
                </label>
                <input
                  {...register("email")}
                  type="email"
                  placeholder="faculty@college.edu"
                  className="h-12 w-full rounded-xl border border-slate-700 bg-[#080E1B] px-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400"
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-rose-400">
                    {errors.email.message}
                  </p>
                )}
              </div>

              {/* PASSWORD - ADD ONLY */}
              {dialogMode === "ADD" && (
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-300">
                    Password
                  </label>
                  <input
                    {...register("password")}
                    type="password"
                    placeholder="Minimum 8 characters"
                    className="h-12 w-full rounded-xl border border-slate-700 bg-[#080E1B] px-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400"
                  />
                  {errors.password && (
                    <p className="mt-1 text-xs text-rose-400">
                      {errors.password.message}
                    </p>
                  )}
                </div>
              )}

              {/* DEPARTMENT */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Department
                </label>

                <Controller
                  name="departmentId"
                  control={control}
                  render={({ field }) => (
                    <select
                      {...field}
                      disabled={departmentsLoading}
                      onChange={(event) => {
                        field.onChange(event.target.value);

                        const validSubjectIds = subjects
                          .filter(
                            (subject) =>
                              String(subject.departmentId) ===
                              event.target.value,
                          )
                          .map((subject) => subject.id);

                        setValue(
                          "subjectIds",
                          selectedSubjectIds.filter((id) =>
                            validSubjectIds.includes(id),
                          ),
                        );
                      }}
                      className="h-12 w-full rounded-xl border border-slate-700 bg-[#080E1B] px-4 text-sm text-white outline-none focus:border-cyan-400"
                    >
                      <option value="">Select department</option>
                      {departments
                        .filter((department) => department.isActive !== false)
                        .map((department) => (
                          <option key={department.id} value={department.id}>
                            {department.name}
                          </option>
                        ))}
                    </select>
                  )}
                />

                {errors.departmentId && (
                  <p className="mt-1 text-xs text-rose-400">
                    {errors.departmentId.message}
                  </p>
                )}
              </div>

              {/* SUBJECT ASSIGNMENT - EDIT ONLY */}
              {dialogMode === "EDIT" && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-slate-300">
                      Assigned Subjects
                    </label>
                    <p className="mt-1 text-xs text-slate-500">
                      Select subjects assigned to this faculty member.
                    </p>
                  </div>

                  <Controller
                    name="subjectIds"
                    control={control}
                    render={({ field }) => {
                      const departmentSubjects = subjects.filter(
                        (subject) =>
                          subject.isActive !== false &&
                          String(subject.departmentId) ===
                            selectedDepartmentId,
                      );

                      return (
                        <div className="max-h-56 space-y-2 overflow-y-auto rounded-xl border border-slate-700 bg-[#080E1B] p-3">
                          {subjectsLoading || assignmentsLoading ? (
                            <div className="flex items-center justify-center gap-2 py-6 text-sm text-slate-400">
                              <Loader2
                                size={16}
                                className="animate-spin"
                              />
                              Loading subjects...
                            </div>
                          ) : departmentSubjects.length === 0 ? (
                            <p className="py-5 text-center text-sm text-slate-500">
                              No active subjects found for this department.
                            </p>
                          ) : (
                            departmentSubjects.map((subject) => (
                              <label
                                key={subject.id}
                                className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-800 p-3 transition hover:border-cyan-400/40 hover:bg-cyan-400/5"
                              >
                                <input
                                  type="checkbox"
                                  checked={field.value.includes(subject.id)}
                                  onChange={(event) => {
                                    const nextValue = event.target.checked
                                      ? [...field.value, subject.id]
                                      : field.value.filter(
                                          (id) => id !== subject.id,
                                        );

                                    field.onChange(nextValue);
                                  }}
                                  className="h-4 w-4 accent-cyan-400"
                                />

                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-medium text-slate-200">
                                    {subject.name}
                                  </p>
                                  <p className="mt-1 text-xs text-slate-500">
                                    {subject.code} · Semester {subject.semester}
                                  </p>
                                </div>

                                {field.value.includes(subject.id) && (
                                  <span className="text-xs font-medium text-cyan-300">
                                    Assigned
                                  </span>
                                )}
                              </label>
                            ))
                          )}
                        </div>
                      );
                    }}
                  />

                  <p className="text-xs text-slate-500">
                    {selectedSubjectIds.length} subject(s) selected
                  </p>
                </div>
              )}

              {/* ACTION BUTTONS */}
              <div className="flex justify-end gap-3 border-t border-slate-800 pt-5">
                <button
                  type="button"
                  onClick={closeDialog}
                  className="rounded-xl border border-slate-700 px-5 py-3 text-sm font-medium text-slate-300 transition hover:bg-slate-800"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSaving && <Loader2 size={16} className="animate-spin" />}
                  {dialogMode === "ADD" ? "Create Faculty" : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW FACULTY DIALOG */}
      {dialogMode === "VIEW" && selectedFaculty && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={closeDialog}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-700 bg-[#101B2D] shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 px-6 py-5">
              <div>
                <h2 className="font-semibold text-white">Faculty Profile</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Faculty member details
                </p>
              </div>
              <button
                onClick={closeDialog}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X size={19} />
              </button>
            </div>

            <div className="p-6">
              {detailsLoading ? (
                <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-400">
                  <Loader2 size={18} className="animate-spin text-cyan-300" />
                  Loading profile...
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-4">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-cyan-400/10 text-2xl font-bold text-cyan-300">
                      {(details?.fullName || selectedFaculty.fullName)
                        .charAt(0)
                        .toUpperCase()}
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-white">
                        {details?.fullName || selectedFaculty.fullName}
                      </h3>
                      <p className="mt-1 text-sm text-slate-400">
                        {details?.email || selectedFaculty.email}
                      </p>
                      <span
                        className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs ${
                          selectedFaculty.isActive
                            ? "bg-emerald-400/10 text-emerald-300"
                            : "bg-rose-400/10 text-rose-300"
                        }`}
                      >
                        {selectedFaculty.isActive ? "Active" : "Inactive"}
                      </span>
                    </div>
                  </div>

                  <div className="mt-6 grid gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-slate-800 bg-[#0B1423] p-4">
                      <p className="text-xs text-slate-500">Department</p>
                      <p className="mt-2 text-sm font-medium text-slate-200">
                        {details?.department?.name ||
                          details?.departmentName ||
                          selectedFaculty.departmentName ||
                          selectedFaculty.department?.name ||
                          "—"}
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-800 bg-[#0B1423] p-4">
                      <p className="text-xs text-slate-500">Joined On</p>
                      <p className="mt-2 text-sm font-medium text-slate-200">
                        {formatDate(
                          details?.createdAt || selectedFaculty.createdAt,
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 rounded-xl border border-slate-800 bg-[#0B1423] p-4">
                    <p className="text-xs text-slate-500">Assigned Subjects</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {facultySubjectAssignments
                        .filter(
                          (item) => item.facultyId === selectedFaculty.id,
                        )
                        .map((item) => (
                          <span
                            key={item.id}
                            className="rounded-lg border border-cyan-400/20 bg-cyan-400/5 px-3 py-2 text-xs text-cyan-200"
                          >
                            {item.subjectCode} · {item.subjectName}
                          </span>
                        ))}

                      {!facultySubjectAssignments.some(
                        (item) => item.facultyId === selectedFaculty.id,
                      ) && (
                        <p className="text-sm text-slate-500">
                          No subjects assigned.
                        </p>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="flex justify-end border-t border-slate-800 px-6 py-4">
              <button
                onClick={closeDialog}
                className="rounded-xl border border-slate-700 px-5 py-2.5 text-sm text-slate-300 hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}