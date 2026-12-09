
import { useEffect, useMemo, useState } from "react";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  GraduationCap, LayoutDashboard, Users, UserRound, Building2,
  BookOpen, CalendarDays, ClipboardCheck, FileText, Settings,ShieldCheck,
  LogOut, Search, Bell, ChevronDown, Plus, RefreshCw, X,
  Eye, Pencil, UserCheck, UserX, Loader2, Filter,
  ChevronLeft, ChevronRight, Layers, Trash2,
} from "lucide-react";

import api from "@/api/axios";
import { useAuthStore } from "@/stores/authStore";

interface Subject {
  id: number;
  name: string;
}

interface Department {
  id: number;
  name: string;
  code: string;
  description: string | null;
  isActive: boolean;
  createdAt?: string;
  subjects?: Subject[];
}

interface DepartmentForm {
  name: string;
  code: string;
  description: string;
}

type StatusFilter = "ALL" | "ACTIVE" | "INACTIVE";
type DialogMode = "ADD" | "EDIT" | "VIEW" | null;

const emptyForm: DepartmentForm = {
  name: "",
  code: "",
  description: "",
};

const PAGE_SIZE = 8;

function normalizeDepartments(data: any): Department[] {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.departments)) return data.departments;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.data?.departments)) {
    return data.data.departments;
  }
  return [];
}

function normalizeDepartment(data: any): Department {
  return (
    data?.department ??
    data?.data?.department ??
    data?.data ??
    data
  );
}

function getErrorMessage(error: any, fallback: string) {
  return (
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
}

export default function DepartmentsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("ALL");
  const [page, setPage] = useState(1);

  const [dialogMode, setDialogMode] =
    useState<DialogMode>(null);

  const [selectedDepartment, setSelectedDepartment] =
    useState<Department | null>(null);

  const [form, setForm] = useState<DepartmentForm>(emptyForm);
  const [formError, setFormError] = useState("");

  const [details, setDetails] = useState<Department | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  // GET ALL DEPARTMENTS
  const {
    data: departments = [],
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["admin-departments"],
    queryFn: async () => {
      const response = await api.get("/departments");
      return normalizeDepartments(response.data);
    },
  });

  // SEARCH AND FILTER
  const filteredDepartments = useMemo(() => {
    const term = search.trim().toLowerCase();

    return departments.filter((department) => {
      const matchesSearch =
        department.name?.toLowerCase().includes(term) ||
        department.code?.toLowerCase().includes(term) ||
        String(department.id).includes(term);

      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && department.isActive) ||
        (statusFilter === "INACTIVE" && !department.isActive);

      return matchesSearch && matchesStatus;
    });
  }, [departments, search, statusFilter]);

  const activeCount = departments.filter(
    (department) => department.isActive
  ).length;

  const inactiveCount = departments.length - activeCount;

  const totalPages = Math.max(
    1,
    Math.ceil(filteredDepartments.length / PAGE_SIZE)
  );

  const paginatedDepartments = filteredDepartments.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE
  );

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const invalidateDepartmentData = async () => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: ["admin-departments"],
      }),
      queryClient.invalidateQueries({
        queryKey: ["admin-faculty"],
      }),
      queryClient.invalidateQueries({
        queryKey: ["admin-students"],
      }),
      queryClient.invalidateQueries({
        queryKey: ["admin-dashboard"],
      }),
      queryClient.invalidateQueries({
        queryKey: ["admin-subjects"],
      }),
    ]);
  };

  const closeDialog = () => {
    setDialogMode(null);
    setSelectedDepartment(null);
    setDetails(null);
    setForm(emptyForm);
    setFormError("");
    setDetailsLoading(false);
  };

  const openAddDialog = () => {
    setForm(emptyForm);
    setFormError("");
    setSelectedDepartment(null);
    setDialogMode("ADD");
  };

  const openEditDialog = (department: Department) => {
    setSelectedDepartment(department);
    setForm({
      name: department.name,
      code: department.code,
      description: department.description ?? "",
    });
    setFormError("");
    setDialogMode("EDIT");
  };

  // CREATE DEPARTMENT
  const createMutation = useMutation({
    mutationFn: async () => {
      return api.post("/departments", {
        name: form.name.trim(),
        code: form.code.trim().toUpperCase(),
        description: form.description.trim() || null,
      });
    },
    onSuccess: async () => {
      await invalidateDepartmentData();
      closeDialog();
    },
    onError: (error: any) => {
      setFormError(
        getErrorMessage(error, "Unable to create department.")
      );
    },
  });

  // UPDATE DEPARTMENT
  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!selectedDepartment) {
        throw new Error("Department not selected.");
      }

      return api.put(
        `/departments/${selectedDepartment.id}`,
        {
          name: form.name.trim(),
          code: form.code.trim().toUpperCase(),
          description: form.description.trim() || null,
        }
      );
    },
    onSuccess: async () => {
      await invalidateDepartmentData();
      closeDialog();
    },
    onError: (error: any) => {
      setFormError(
        getErrorMessage(error, "Unable to update department.")
      );
    },
  });

  // ACTIVATE / DEACTIVATE
  const statusMutation = useMutation({
    mutationFn: async (department: Department) => {
      return api.patch(
        `/departments/${department.id}/status`,
        {
          isActive: !department.isActive,
        }
      );
    },
    onSuccess: invalidateDepartmentData,
  });

  // DELETE DEPARTMENT
  const deleteMutation = useMutation({
    mutationFn: async (department: Department) => {
      return api.delete(`/departments/${department.id}`);
    },
    onSuccess: async () => {
      await invalidateDepartmentData();
      closeDialog();
    },
    onError: (error: any) => {
      setFormError(
        getErrorMessage(error, "Unable to delete department.")
      );
    },
  });

  // GET DEPARTMENT DETAILS
  const openViewDialog = async (department: Department) => {
    setSelectedDepartment(department);
    setDetails(null);
    setFormError("");
    setDetailsLoading(true);
    setDialogMode("VIEW");

    try {
      const response = await api.get(
        `/departments/${department.id}`
      );

      setDetails(normalizeDepartment(response.data));
    } catch (error: any) {
      setFormError(
        getErrorMessage(error, "Unable to load department details.")
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");

    if (!form.name.trim() || !form.code.trim()) {
      setFormError("Department name and code are required.");
      return;
    }

    if (form.name.trim().length < 2) {
      setFormError("Department name must contain at least 2 characters.");
      return;
    }

    if (form.name.trim().length > 100) {
      setFormError("Department name cannot exceed 100 characters.");
      return;
    }

    if (form.code.trim().length > 20) {
      setFormError("Department code cannot exceed 20 characters.");
      return;
    }

    if (dialogMode === "ADD") createMutation.mutate();
    if (dialogMode === "EDIT") updateMutation.mutate();
  };

  const handleStatusChange = (department: Department) => {
    const action = department.isActive ? "deactivate" : "activate";

    if (
      window.confirm(
        `Are you sure you want to ${action} ${department.name}?`
      )
    ) {
      statusMutation.mutate(department);
    }
  };

  const handleDelete = (department: Department) => {
    const confirmed = window.confirm(
      `Are you sure you want to permanently delete ${department.name} (${department.code})? This action cannot be undone.`
    );

    if (confirmed) {
      setFormError("");
      deleteMutation.mutate(department);
    }
  };

  const isSaving =
    createMutation.isPending || updateMutation.isPending;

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

  return (
    <div className="min-h-screen bg-[#080E1B] text-slate-100">
      <div className="flex min-h-screen">

        {/* SIDEBAR */}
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
                const active = label === "Departments";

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

        {/* MAIN */}
        <main className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-slate-800 bg-[#080E1B]/90 px-5 backdrop-blur-xl sm:px-8">
            <div>
              <p className="text-xs text-slate-500">
                Administration / Departments
              </p>
              <h2 className="text-sm font-semibold sm:text-base">
                Department Management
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
                  <p className="text-xs text-slate-500">Administrator</p>
                </div>
                <ChevronDown size={15} className="hidden text-slate-500 sm:block" />
              </div>
            </div>
          </header>

          <div className="space-y-7 p-5 sm:p-8">

            {/* HEADING */}
            <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="mb-2 text-sm text-slate-500">
                  Organize academic departments
                </p>
                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  Departments
                </h1>
                <p className="mt-2 text-sm text-slate-400">
                  Create and manage departments across your institution.
                </p>
              </div>

              <button
                type="button"
                onClick={openAddDialog}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300"
              >
                <Plus size={18} />
                Add Department
              </button>
            </section>

            {/* STATISTICS */}
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {[
                {
                  label: "Total Departments",
                  value: departments.length,
                  icon: Building2,
                  color: "text-cyan-300",
                  bg: "bg-cyan-400/10",
                  description: "All registered departments",
                },
                {
                  label: "Active Departments",
                  value: activeCount,
                  icon: UserCheck,
                  color: "text-emerald-400",
                  bg: "bg-emerald-400/10",
                  description: "Currently active departments",
                },
                {
                  label: "Inactive Departments",
                  value: inactiveCount,
                  icon: UserX,
                  color: "text-rose-400",
                  bg: "bg-rose-400/10",
                  description: "Deactivated departments",
                },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.label}
                    className="rounded-2xl border border-slate-800 bg-[#0D1626] p-5"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-slate-400">{item.label}</p>
                        <h3 className={`mt-2 text-3xl font-bold ${item.color}`}>
                          {item.value}
                        </h3>
                      </div>
                      <div className={`rounded-xl p-3 ${item.bg} ${item.color}`}>
                        <Icon size={22} />
                      </div>
                    </div>
                    <p className="mt-3 text-xs text-slate-500">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </section>

            {/* TABLE */}
            <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0D1626]">
              <div className="flex flex-col gap-4 border-b border-slate-800 p-5 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h2 className="font-semibold">All Departments</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    View and manage department records
                  </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <div className="relative">
                    <Search
                      size={17}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                    />
                    <input
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search name, code or ID..."
                      className="h-11 w-full rounded-xl border border-slate-700 bg-[#080E1B] pl-10 pr-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400 sm:w-64"
                    />
                  </div>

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
                      className="h-11 w-full appearance-none rounded-xl border border-slate-700 bg-[#080E1B] pl-9 pr-8 text-sm text-slate-300 outline-none focus:border-cyan-400 sm:w-40"
                    >
                      <option value="ALL">All Status</option>
                      <option value="ACTIVE">Active</option>
                      <option value="INACTIVE">Inactive</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={() => refetch()}
                    disabled={isFetching}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 text-sm text-slate-300 transition hover:bg-white/5 disabled:opacity-50"
                  >
                    <RefreshCw
                      size={16}
                      className={isFetching ? "animate-spin" : ""}
                    />
                    Refresh
                  </button>
                </div>
              </div>

              {statusMutation.isError && (
                <div className="mx-5 mt-4 rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-300">
                  {getErrorMessage(
                    statusMutation.error,
                    "Unable to update department status."
                  )}
                  <button
                    type="button"
                    onClick={() => statusMutation.reset()}
                    className="ml-3 underline"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left">
                  <thead className="bg-white/[0.02]">
                    <tr className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-500">
                      <th className="px-6 py-4 font-medium">Department</th>
                      <th className="px-6 py-4 font-medium">Code</th>
                      <th className="px-6 py-4 font-medium">Department ID</th>
                      <th className="px-6 py-4 font-medium">Subjects</th>
                      <th className="px-6 py-4 font-medium">Status</th>
                      <th className="px-6 py-4 font-medium">Created At</th>
                      <th className="px-6 py-4 text-right font-medium">Actions</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-800">
                    {isLoading ? (
                      <tr>
                        <td colSpan={7} className="px-6 py-16 text-center">
                          <Loader2 size={25} className="mx-auto animate-spin text-cyan-300" />
                          <p className="mt-3 text-sm text-slate-400">
                            Loading departments...
                          </p>
                        </td>
                      </tr>
                    ) : isError ? (
                      <tr>
                        <td colSpan={7} className="px-6 py-16 text-center">
                          <p className="text-sm text-rose-400">
                            Failed to load departments.
                          </p>
                          <button
                            type="button"
                            onClick={() => refetch()}
                            className="mt-3 text-sm text-cyan-300 hover:underline"
                          >
                            Try again
                          </button>
                        </td>
                      </tr>
                    ) : paginatedDepartments.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-6 py-16 text-center">
                          <Building2 size={25} className="mx-auto text-slate-500" />
                          <p className="mt-3 font-medium text-slate-300">
                            No departments found
                          </p>
                          <p className="mt-1 text-sm text-slate-500">
                            {search || statusFilter !== "ALL"
                              ? "Try changing your search or filters."
                              : "Add your first department to get started."}
                          </p>
                        </td>
                      </tr>
                    ) : (
                      paginatedDepartments.map((department) => (
                        <tr
                          key={department.id}
                          className="transition hover:bg-white/[0.025]"
                        >
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400/20 to-blue-500/20 text-cyan-300">
                                <Building2 size={19} />
                              </div>
                              <div>
                                <p className="text-sm font-medium text-slate-200">
                                  {department.name}
                                </p>
                                <p className="mt-1 text-xs text-slate-500">
                                  Academic Department
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-6 py-4">
                            <span className="rounded-lg bg-white/5 px-2.5 py-1 text-xs font-medium text-cyan-300">
                              {department.code}
                            </span>
                          </td>

                          <td className="px-6 py-4 text-sm text-slate-400">
                            DEPT-{String(department.id).padStart(4, "0")}
                          </td>

                          <td className="px-6 py-4">
                            <span className="inline-flex items-center gap-2 text-sm text-slate-300">
                              <Layers size={15} className="text-slate-500" />
                              Not loaded
                            </span>
                          </td>

                          <td className="px-6 py-4">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
                                department.isActive
                                  ? "bg-emerald-400/10 text-emerald-400"
                                  : "bg-rose-400/10 text-rose-400"
                              }`}
                            >
                              <span className={`h-1.5 w-1.5 rounded-full ${
                                department.isActive ? "bg-emerald-400" : "bg-rose-400"
                              }`} />
                              {department.isActive ? "Active" : "Inactive"}
                            </span>
                          </td>

                          <td className="px-6 py-4 text-sm text-slate-400">
                            {department.createdAt
                              ? new Date(department.createdAt).toLocaleDateString()
                              : "—"}
                          </td>

                          <td className="px-6 py-4">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                title="View department"
                                onClick={() => openViewDialog(department)}
                                className="rounded-lg p-2 text-slate-400 transition hover:bg-cyan-400/10 hover:text-cyan-300"
                              >
                                <Eye size={17} />
                              </button>

                              <button
                                type="button"
                                title="Edit department"
                                onClick={() => openEditDialog(department)}
                                className="rounded-lg p-2 text-slate-400 transition hover:bg-blue-400/10 hover:text-blue-300"
                              >
                                <Pencil size={17} />
                              </button>

                              <button
                                type="button"
                                title={department.isActive ? "Deactivate" : "Activate"}
                                disabled={statusMutation.isPending}
                                onClick={() => handleStatusChange(department)}
                                className={`rounded-lg p-2 transition disabled:opacity-50 ${
                                  department.isActive
                                    ? "text-slate-400 hover:bg-rose-400/10 hover:text-rose-400"
                                    : "text-slate-400 hover:bg-emerald-400/10 hover:text-emerald-400"
                                }`}
                              >
                                {department.isActive
                                  ? <UserX size={17} />
                                  : <UserCheck size={17} />}
                              </button>

                              <button
                                type="button"
                                title="Delete department"
                                disabled={deleteMutation.isPending}
                                onClick={() => handleDelete(department)}
                                className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-400/10 hover:text-rose-400 disabled:opacity-50"
                              >
                                <Trash2 size={17} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* PAGINATION */}
              <div className="flex flex-col gap-3 border-t border-slate-800 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-slate-500">
                  Showing{" "}
                  <span className="font-medium text-slate-300">
                    {filteredDepartments.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}
                  </span>
                  {" "}to{" "}
                  <span className="font-medium text-slate-300">
                    {Math.min(page * PAGE_SIZE, filteredDepartments.length)}
                  </span>
                  {" "}of{" "}
                  <span className="font-medium text-slate-300">
                    {filteredDepartments.length}
                  </span>
                  {" "}departments
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((current) => current - 1)}
                    className="rounded-lg border border-slate-700 p-2 text-slate-400 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <ChevronLeft size={17} />
                  </button>
                  <span className="px-3 text-xs text-slate-400">
                    Page {page} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((current) => current + 1)}
                    className="rounded-lg border border-slate-700 p-2 text-slate-400 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <ChevronRight size={17} />
                  </button>
                </div>
              </div>
            </section>
          </div>
        </main>
      </div>

      {/* ADD / EDIT / VIEW DIALOG */}
      {dialogMode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeDialog();
          }}
        >
          <div className="my-auto w-full max-w-xl overflow-hidden rounded-2xl border border-slate-700 bg-[#0D1626] shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 px-6 py-5">
              <div>
                <h2 className="text-lg font-semibold">
                  {dialogMode === "ADD"
                    ? "Add Department"
                    : dialogMode === "EDIT"
                      ? "Edit Department"
                      : "Department Details"}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {dialogMode === "ADD"
                    ? "Create a new academic department"
                    : dialogMode === "EDIT"
                      ? "Update department information"
                      : "Department information and associated subjects"}
                </p>
              </div>
              <button
                type="button"
                onClick={closeDialog}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-white/5 hover:text-white"
              >
                <X size={19} />
              </button>
            </div>

            {/* VIEW DETAILS */}
            {dialogMode === "VIEW" ? (
              <div className="p-6">
                {detailsLoading ? (
                  <div className="py-12 text-center">
                    <Loader2 className="mx-auto animate-spin text-cyan-300" />
                    <p className="mt-3 text-sm text-slate-400">
                      Loading department...
                    </p>
                  </div>
                ) : details ? (
                  <>
                    <div className="mb-6 flex items-center gap-4">
                      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400/20 to-blue-500/20 text-cyan-300">
                        <Building2 size={30} />
                      </div>
                      <div>
                        <h3 className="text-xl font-semibold">{details.name}</h3>
                        <p className="mt-1 text-sm text-cyan-300">
                          {details.code}
                        </p>
                        <span className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-xs ${
                          details.isActive
                            ? "bg-emerald-400/10 text-emerald-400"
                            : "bg-rose-400/10 text-rose-400"
                        }`}>
                          {details.isActive ? "Active" : "Inactive"}
                        </span>
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="rounded-xl border border-slate-800 bg-[#080E1B] p-4">
                        <p className="text-xs text-slate-500">Department ID</p>
                        <p className="mt-2 text-sm font-medium">
                          DEPT-{String(details.id).padStart(4, "0")}
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-800 bg-[#080E1B] p-4">
                        <p className="text-xs text-slate-500">Department Code</p>
                        <p className="mt-2 text-sm font-medium">{details.code}</p>
                      </div>

                      <div className="rounded-xl border border-slate-800 bg-[#080E1B] p-4 sm:col-span-2">
                        <p className="text-xs text-slate-500">Description</p>
                        <p className="mt-2 text-sm text-slate-300">
                          {details.description || "No description provided."}
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-800 bg-[#080E1B] p-4 sm:col-span-2">
                        <p className="text-xs text-slate-500">Created At</p>
                        <p className="mt-2 text-sm font-medium">
                          {details.createdAt
                            ? new Date(details.createdAt).toLocaleString()
                            : "—"}
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-800 bg-[#080E1B] p-4 sm:col-span-2">
                        <div className="flex items-center justify-between">
                          <p className="text-xs text-slate-500">Assigned Subjects</p>
                          <span className="text-xs text-cyan-300">
                            {details.subjects?.length ?? 0} subjects
                          </span>
                        </div>

                        {details.subjects?.length ? (
                          <div className="mt-3 flex flex-wrap gap-2">
                            {details.subjects.map((subject) => (
                              <span
                                key={subject.id}
                                className="rounded-lg border border-slate-700 bg-white/[0.03] px-3 py-1.5 text-xs text-slate-300"
                              >
                                {subject.name}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-2 text-sm text-slate-500">
                            No subjects assigned.
                          </p>
                        )}
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="rounded-xl border border-rose-400/20 bg-rose-400/10 p-4">
                    <p className="text-sm text-rose-300">
                      {formError || "Unable to load department details."}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedDepartment) openViewDialog(selectedDepartment);
                      }}
                      className="mt-3 text-sm text-cyan-300 underline"
                    >
                      Retry
                    </button>
                  </div>
                )}

                <div className="mt-6 flex flex-wrap justify-end gap-3">
                  <button
                    type="button"
                    onClick={closeDialog}
                    className="rounded-xl border border-slate-700 px-5 py-2.5 text-sm text-slate-300 hover:bg-white/5"
                  >
                    Close
                  </button>

                  {details && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleDelete(details)}
                        disabled={deleteMutation.isPending}
                        className="inline-flex items-center gap-2 rounded-xl border border-rose-400/30 px-4 py-2.5 text-sm text-rose-400 hover:bg-rose-400/10 disabled:opacity-50"
                      >
                        <Trash2 size={15} />
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditDialog(details)}
                        className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-300"
                      >
                        <Pencil size={15} />
                        Edit Department
                      </button>
                    </>
                  )}
                </div>
              </div>
            ) : (
              /* ADD / EDIT FORM */
              <form onSubmit={handleSubmit} className="space-y-5 p-6">
                {formError && (
                  <div className="rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-300">
                    {formError}
                  </div>
                )}

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-300">
                    Department Name <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        name: event.target.value,
                      }))
                    }
                    placeholder="e.g. Computer Science"
                    required
                    minLength={2}
                    maxLength={100}
                    className="h-12 w-full rounded-xl border border-slate-700 bg-[#080E1B] px-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400"
                  />
                  <p className="mt-2 text-xs text-slate-500">
                    Enter the official department name.
                  </p>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-300">
                    Department Code <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.code}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        code: event.target.value.toUpperCase(),
                      }))
                    }
                    placeholder="e.g. CSE"
                    required
                    maxLength={20}
                    className="h-12 w-full rounded-xl border border-slate-700 bg-[#080E1B] px-4 text-sm uppercase text-white outline-none placeholder:text-slate-500 focus:border-cyan-400"
                  />
                  <p className="mt-2 text-xs text-slate-500">
                    A unique short code, for example CSE, IT or ECE.
                  </p>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-300">
                    Description
                    <span className="ml-2 text-xs font-normal text-slate-500">
                      (Optional)
                    </span>
                  </label>
                  <textarea
                    value={form.description}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        description: event.target.value,
                      }))
                    }
                    placeholder="Enter department description..."
                    rows={3}
                    className="w-full resize-y rounded-xl border border-slate-700 bg-[#080E1B] px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400"
                  />
                </div>

                <div className="flex flex-col-reverse gap-3 border-t border-slate-800 pt-5 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={closeDialog}
                    disabled={isSaving}
                    className="rounded-xl border border-slate-700 px-5 py-3 text-sm text-slate-300 transition hover:bg-white/5 disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={isSaving}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-400 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isSaving && (
                      <Loader2 size={16} className="animate-spin" />
                    )}
                    {dialogMode === "ADD"
                      ? isSaving ? "Creating..." : "Create Department"
                      : isSaving ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
