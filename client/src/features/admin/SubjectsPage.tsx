
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  BookOpen,
  Plus,
  ShieldCheck,
  Search,
  RefreshCw,
  Pencil,
  Eye,
  Trash2,
  Power,
  X,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Layers,
  BookMarked,
  Filter,
  AlertCircle,
  Loader2,
  Building2,
  LogOut,
  LayoutDashboard,
  Users,
  UserRound,
  CalendarDays,
  ClipboardCheck,
  Award,
  Menu,
  Settings,
  Bell,
  ChevronDown,
} from "lucide-react";

import api from "@/api/axios";
import { useAuthStore } from "@/stores/authStore";

type Department = {
  id: number;
  name: string;
  code: string;
  isActive: boolean;
};

type Subject = {
  id: number;
  name: string;
  code: string;
  credits: number;
  semester: number;
  departmentId: number;
  departmentName?: string;
  isActive: boolean;
  createdAt?: string;
};

type SubjectForm = {
  name: string;
  code: string;
  credits: number;
  semester: number;
  departmentId: number;
};

type DialogType = "add" | "edit" | "view" | "delete" | null;

const ITEMS_PER_PAGE = 8;

const initialForm: SubjectForm = {
  name: "",
  code: "",
  credits: 3,
  semester: 1,
  departmentId: 0,
};

const navItems = [
  { label: "Dashboard", path: "/admin", icon: LayoutDashboard },
  { label: "Students", path: "/admin/students", icon: Users },
  { label: "Faculty", path: "/admin/faculty", icon: UserRound },
  { label: "Departments", path: "/admin/departments", icon: Building2 },
  { label: "Subjects", path: "/admin/subjects", icon: BookOpen },
  { label: "Timetable", path: "/admin/timetable", icon: CalendarDays },
  { label: "Attendance", path: "/admin/attendance", icon: ClipboardCheck },
  { label: "Marks", path: "/admin/marks", icon: Award },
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

function normalizeSubjects(data: any): Subject[] {
  const subjects = data?.subjects ?? data?.data?.subjects ?? [];
  return Array.isArray(subjects) ? subjects : [];
}

function normalizeDepartments(data: any): Department[] {
  const departments = data?.departments ?? data?.data?.departments ?? [];
  return Array.isArray(departments) ? departments : [];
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

export default function SubjectsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  
  
const user = useAuthStore((state) => state.user);
const logout = useAuthStore((state) => state.logout);

  const [dialog, setDialog] = useState<DialogType>(null);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [form, setForm] = useState<SubjectForm>(initialForm);

  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("ALL");
  const [semesterFilter, setSemesterFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [formError, setFormError] = useState("");

  // Fetch subjects
  const {
    data: subjects = [],
    isPending: subjectsLoading,
    isError: subjectsError,
    error: subjectsErrorObject,
    refetch: refetchSubjects,
  } = useQuery({
    queryKey: ["admin-subjects", departmentFilter, semesterFilter],
    queryFn: async () => {
      const params: Record<string, number> = {};

      if (departmentFilter !== "ALL") {
        params.departmentId = Number(departmentFilter);
      }

      if (semesterFilter !== "ALL") {
        params.semester = Number(semesterFilter);
      }

      const response = await api.get("/subjects", { params });
      return normalizeSubjects(response.data);
    },
  });

  // Fetch departments
  const {
    data: departments = [],
    isPending: departmentsLoading,
  } = useQuery({
    queryKey: ["admin-departments"],
    queryFn: async () => {
      const response = await api.get("/departments");
      return normalizeDepartments(response.data);
    },
  });

  const activeDepartments = useMemo(
    () => departments.filter((department) => department.isActive),
    [departments]
  );

  // Fetch individual subject details
  const {
    data: subjectDetails,
    isPending: detailsLoading,
    isError: detailsError,
  } = useQuery({
    queryKey: ["admin-subject", selectedSubject?.id],
    queryFn: async () => {
      const response = await api.get(`/subjects/${selectedSubject!.id}`);
      return response.data?.subject ?? response.data?.data?.subject;
    },
    enabled: dialog === "view" && !!selectedSubject?.id,
  });

  const invalidateSubjects = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin-subjects"] }),
      queryClient.invalidateQueries({ queryKey: ["admin-subject"] }),
    ]);
  };

  // Create subject
  const createMutation = useMutation({
    mutationFn: async (payload: SubjectForm) => {
      return api.post("/subjects", payload);
    },
    onSuccess: async () => {
      await invalidateSubjects();
      closeDialog();
    },
    onError: (error) => {
      setFormError(getErrorMessage(error, "Failed to create subject."));
    },
  });

  // Update subject
  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: number;
      payload: SubjectForm;
    }) => {
      return api.put(`/subjects/${id}`, payload);
    },
    onSuccess: async () => {
      await invalidateSubjects();
      closeDialog();
    },
    onError: (error) => {
      setFormError(getErrorMessage(error, "Failed to update subject."));
    },
  });

  // Activate / Deactivate
  const statusMutation = useMutation({
    mutationFn: async ({
      id,
      isActive,
    }: {
      id: number;
      isActive: boolean;
    }) => {
      return api.patch(`/subjects/${id}/status`, { isActive });
    },
    onSuccess: invalidateSubjects,
  });

  // Delete subject
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return api.delete(`/subjects/${id}`);
    },
    onSuccess: async () => {
      await invalidateSubjects();
      closeDialog();
    },
    onError: (error) => {
      setFormError(getErrorMessage(error, "Failed to delete subject."));
    },
  });

  function closeDialog() {
    setDialog(null);
    setSelectedSubject(null);
    setForm(initialForm);
    setFormError("");
  }

  function openAddDialog() {
    setSelectedSubject(null);
    setForm(initialForm);
    setFormError("");
    setDialog("add");
  }

  function openEditDialog(subject: Subject) {
    setSelectedSubject(subject);
    setForm({
      name: subject.name,
      code: subject.code,
      credits: subject.credits,
      semester: subject.semester,
      departmentId: subject.departmentId,
    });
    setFormError("");
    setDialog("edit");
  }

  function openViewDialog(subject: Subject) {
    setSelectedSubject(subject);
    setFormError("");
    setDialog("view");
  }

  function openDeleteDialog(subject: Subject) {
    setSelectedSubject(subject);
    setFormError("");
    setDialog("delete");
  }

  function updateField<K extends keyof SubjectForm>(
    field: K,
    value: SubjectForm[K]
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function validateForm() {
    if (!form.name.trim()) {
      setFormError("Subject name is required.");
      return false;
    }

    if (!form.code.trim()) {
      setFormError("Subject code is required.");
      return false;
    }

    if (!Number.isInteger(form.departmentId) || form.departmentId <= 0) {
      setFormError("Please select a department.");
      return false;
    }

    if (!activeDepartments.some((department) => department.id === form.departmentId)) {
      setFormError("Please select an active department.");
      return false;
    }

    if (!Number.isInteger(form.semester) || form.semester < 1 || form.semester > 8) {
      setFormError("Semester must be between 1 and 8.");
      return false;
    }

    if (!Number.isInteger(form.credits) || form.credits < 1 || form.credits > 10) {
      setFormError("Credits must be between 1 and 10.");
      return false;
    }

    return true;
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    if (!validateForm()) return;

    const payload: SubjectForm = {
      name: form.name.trim(),
      code: form.code.trim().toUpperCase(),
      credits: Number(form.credits),
      semester: Number(form.semester),
      departmentId: Number(form.departmentId),
    };

    if (dialog === "add") {
      createMutation.mutate(payload);
    } else if (dialog === "edit" && selectedSubject) {
      updateMutation.mutate({
        id: selectedSubject.id,
        payload,
      });
    }
  }

  function handleLogout() {
    logout();
    navigate("/login");
  }

  // Client-side search and status filtering
  const filteredSubjects = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return subjects.filter((subject) => {
      const matchesSearch =
        !normalizedSearch ||
        subject.name?.toLowerCase().includes(normalizedSearch) ||
        subject.code?.toLowerCase().includes(normalizedSearch) ||
        subject.departmentName?.toLowerCase().includes(normalizedSearch);

      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && subject.isActive) ||
        (statusFilter === "INACTIVE" && !subject.isActive);

      return matchesSearch && matchesStatus;
    });
  }, [subjects, search, statusFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredSubjects.length / ITEMS_PER_PAGE)
  );

  const paginatedSubjects = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredSubjects.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredSubjects, currentPage]);

  const activeCount = subjects.filter((subject) => subject.isActive).length;
  const inactiveCount = subjects.length - activeCount;

  const isSaving = createMutation.isPending || updateMutation.isPending;

  function handleFilterChange(
    setter: (value: string) => void,
    value: string
  ) {
    setter(value);
    setCurrentPage(1);
  }

  return (
  <div className="min-h-screen bg-[#080E1B] text-slate-100">
    <div className="flex min-h-screen">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close sidebar"
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-800 bg-[#0D1626] transition-transform duration-300 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-20 items-center gap-3 border-b border-slate-800 px-6">
          <div className="rounded-xl bg-cyan-400/10 p-2.5 text-cyan-300">
            <GraduationCap size={25} />
          </div>
          <div>
            <h1 className="font-bold tracking-wide text-white">College ERP</h1>
            <p className="text-xs text-slate-500">Administration</p>
          </div>
        </div>

        <div className="px-4 pt-7">
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
            Main Menu
          </p>

          <nav className="space-y-1">
            {navItems.map(({ label, path, icon: Icon }) => {
              const active = path === "/admin/subjects";

              return (
                <button
                  key={path}
                  type="button"
                  onClick={() => {
                    setSidebarOpen(false);
                    navigate(path);
                  }}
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
            onClick={handleLogout}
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
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-800 bg-[#080E1B]/90 px-5 backdrop-blur-xl sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-400 hover:bg-white/5 lg:hidden"
              aria-label="Open sidebar"
            >
              <Menu size={21} />
            </button>

            <div>
              <p className="text-xs text-slate-500">
                Administration / Subjects
              </p>
              <h2 className="text-sm font-semibold sm:text-base">
                Subject Management
              </h2>
            </div>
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
                  {user?.fullName ?? "Administrator"}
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
        

          <div className="mx-auto max-w-[1600px] space-y-7 p-5 md:p-8">
            {/* Page heading */}
            <section className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <div className="mb-2 flex items-center gap-2 text-xs font-medium text-cyan-400">
                  <BookOpen size={14} />
                  ACADEMIC MANAGEMENT
                </div>
                <h1 className="text-2xl font-bold tracking-tight text-white md:text-3xl">
                  Subjects
                </h1>
                <p className="mt-2 text-sm text-slate-400">
                  Manage academic subjects, credits, departments and semesters.
                </p>
              </div>
              <Button
  onClick={openAddDialog}
  className="shrink-0 bg-gradient-to-r from-cyan-500 to-blue-600 text-white hover:from-cyan-400 hover:to-blue-500"
>
  <Plus size={18} className="mr-2" />
  Add Subject
</Button>
            </section>

            {/* Statistics */}
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <StatCard
                title="Total Subjects"
                value={subjects.length}
                subtitle="All registered subjects"
                icon={BookMarked}
                iconClass="bg-cyan-400/10 text-cyan-400"
              />
              <StatCard
                title="Active Subjects"
                value={activeCount}
                subtitle="Currently available"
                icon={Layers}
                iconClass="bg-emerald-400/10 text-emerald-400"
              />
              <StatCard
                title="Inactive Subjects"
                value={inactiveCount}
                subtitle="Currently disabled"
                icon={BookOpen}
                iconClass="bg-amber-400/10 text-amber-400"
              />
            </section>

            {/* Filters */}
            <section className="rounded-2xl border border-white/[0.07] bg-[#101b2e] p-4 md:p-5">
              <div className="mb-4 flex items-center gap-2">
                <Filter size={16} className="text-cyan-400" />
                <h3 className="text-sm font-semibold text-white">
                  Search & Filters
                </h3>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <div className="relative">
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                  />
                  <Input
                    placeholder="Search name or code..."
                    value={search}
                    onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
  setSearch(event.target.value);
  setCurrentPage(1);
}}
                    className="h-11 border-white/10 bg-[#0b1425] pl-10 text-sm text-white placeholder:text-slate-500 focus-visible:ring-cyan-400/50"
                  />
                </div>

                <select
                  value={departmentFilter}
                  onChange={(event: React.ChangeEvent<HTMLSelectElement>) =>
  handleFilterChange(setDepartmentFilter, event.target.value)
}
                  className="h-11 rounded-md border border-white/10 bg-[#0b1425] px-3 text-sm text-slate-300 outline-none focus:border-cyan-400"
                >
                  <option value="ALL">All Departments</option>
                  {departments.map((department) => (
                    <option key={department.id} value={department.id}>
                      {department.name}
                    </option>
                  ))}
                </select>

                <select
                  value={semesterFilter}
                  onChange={(event: React.ChangeEvent<HTMLSelectElement>) =>
  handleFilterChange(setSemesterFilter, event.target.value)
}
                  className="h-11 rounded-md border border-white/10 bg-[#0b1425] px-3 text-sm text-slate-300 outline-none focus:border-cyan-400"
                >
                  <option value="ALL">All Semesters</option>
                  {Array.from({ length: 8 }, (_, index) => index + 1).map(
                    (semester) => (
                      <option key={semester} value={semester}>
                        Semester {semester}
                      </option>
                    )
                  )}
                </select>

                <select
                  value={statusFilter}
                  onChange={(event: React.ChangeEvent<HTMLSelectElement>) =>
  handleFilterChange(setStatusFilter, event.target.value)
}
                  className="h-11 rounded-md border border-white/10 bg-[#0b1425] px-3 text-sm text-slate-300 outline-none focus:border-cyan-400"
                >
                  <option value="ALL">All Status</option>
                  <option value="ACTIVE">Active</option>
                  <option value="INACTIVE">Inactive</option>
                </select>
              </div>
            </section>

            {/* Subjects table */}
            <section className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#101b2e]">
              <div className="flex flex-col justify-between gap-2 border-b border-white/[0.07] px-5 py-5 sm:flex-row sm:items-center">
                <div>
                  <h3 className="font-semibold text-white">Subject Directory</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {filteredSubjects.length} subjects found
                  </p>
                </div>
                <span className="w-fit rounded-lg border border-white/[0.07] bg-white/[0.03] px-3 py-1.5 text-xs text-slate-400">
                  Academic Records
                </span>
              </div>

              {subjectsLoading ? (
                <div className="flex min-h-64 flex-col items-center justify-center gap-3">
                  <Loader2 className="animate-spin text-cyan-400" size={30} />
                  <p className="text-sm text-slate-400">
                    Loading subjects...
                  </p>
                </div>
              ) : subjectsError ? (
                <div className="flex min-h-64 flex-col items-center justify-center gap-3 px-5 text-center">
                  <AlertCircle size={32} className="text-red-400" />
                  <p className="font-medium text-white">
                    Unable to load subjects
                  </p>
                  <p className="text-sm text-slate-400">
                    {getErrorMessage(
                      subjectsErrorObject,
                      "Something went wrong."
                    )}
                  </p>
                  <Button
                    variant="outline"
                    onClick={() => refetchSubjects()}
                    className="border-white/10 text-slate-300 hover:bg-white/5"
                  >
                    Try Again
                  </Button>
                </div>
              ) : paginatedSubjects.length === 0 ? (
                <div className="flex min-h-64 flex-col items-center justify-center px-5 text-center">
                  <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-400/10 text-cyan-400">
                    <BookOpen size={26} />
                  </div>
                  <h3 className="font-semibold text-white">
                    No subjects found
                  </h3>
                  <p className="mt-2 max-w-sm text-sm text-slate-500">
                    {search ||
                    departmentFilter !== "ALL" ||
                    semesterFilter !== "ALL" ||
                    statusFilter !== "ALL"
                      ? "Try changing your search or filters."
                      : "Start by adding your first academic subject."}
                  </p>
                  {search ||
                  departmentFilter !== "ALL" ||
                  semesterFilter !== "ALL" ||
                  statusFilter !== "ALL" ? (
                    <Button
                      variant="outline"
                      onClick={() => {
                        setSearch("");
                        setDepartmentFilter("ALL");
                        setSemesterFilter("ALL");
                        setStatusFilter("ALL");
                        setCurrentPage(1);
                      }}
                      className="mt-4 border-white/10 text-slate-300 hover:bg-white/5"
                    >
                      Clear Filters
                    </Button>
                  ) : (
                    <Button
                      onClick={openAddDialog}
                      className="mt-4 bg-cyan-400 text-slate-950 hover:bg-cyan-300"
                    >
                      <Plus size={16} className="mr-2" />
                      Add First Subject
                    </Button>
                  )}
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[950px] text-left">
                      <thead>
                        <tr className="border-b border-white/[0.07] bg-white/[0.02]">
                          {[
                            "Subject",
                            "Code",
                            "Department",
                            "Semester",
                            "Credits",
                            "Status",
                            "Created",
                            "Actions",
                          ].map((heading) => (
                            <th
                              key={heading}
                              className="px-5 py-4 text-[10px] font-semibold uppercase tracking-[1.4px] text-slate-500"
                            >
                              {heading}
                            </th>
                          ))}
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-white/[0.05]">
                        {paginatedSubjects.map((subject) => (
                          <tr
                            key={subject.id}
                            className="transition hover:bg-white/[0.025]"
                          >
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-3">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-400">
                                  <BookOpen size={17} />
                                </div>
                                <span className="max-w-[220px] truncate text-sm font-medium text-white">
                                  {subject.name}
                                </span>
                              </div>
                            </td>

                            <td className="px-5 py-4">
                              <span className="rounded-md border border-white/[0.07] bg-white/[0.03] px-2 py-1 font-mono text-xs text-cyan-300">
                                {subject.code}
                              </span>
                            </td>

                            <td className="px-5 py-4 text-sm text-slate-300">
                              {subject.departmentName || "—"}
                            </td>

                            <td className="px-5 py-4">
                              <span className="text-sm text-slate-300">
                                Sem {subject.semester}
                              </span>
                            </td>

                            <td className="px-5 py-4">
                              <span className="text-sm text-slate-300">
                                {subject.credits}
                              </span>
                            </td>

                            <td className="px-5 py-4">
                              <StatusBadge isActive={subject.isActive} />
                            </td>

                            <td className="px-5 py-4 text-xs text-slate-500">
                              {formatDate(subject.createdAt)}
                            </td>

                            <td className="px-5 py-4">
                              <div className="flex items-center gap-1">
                                <ActionButton
                                  title="View"
                                  onClick={() => openViewDialog(subject)}
                                >
                                  <Eye size={16} />
                                </ActionButton>

                                <ActionButton
                                  title="Edit"
                                  onClick={() => openEditDialog(subject)}
                                >
                                  <Pencil size={15} />
                                </ActionButton>

                                <ActionButton
                                  title={
                                    subject.isActive ? "Deactivate" : "Activate"
                                  }
                                  disabled={statusMutation.isPending}
                                  onClick={() =>
                                    statusMutation.mutate({
                                      id: subject.id,
                                      isActive: !subject.isActive,
                                    })
                                  }
                                >
                                  <Power
                                    size={15}
                                    className={
                                      subject.isActive
                                        ? "text-amber-400"
                                        : "text-emerald-400"
                                    }
                                  />
                                </ActionButton>

                                <ActionButton
                                  title="Delete"
                                  onClick={() => openDeleteDialog(subject)}
                                >
                                  <Trash2
                                    size={15}
                                    className="text-red-400"
                                  />
                                </ActionButton>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination */}
                  <div className="flex flex-col justify-between gap-3 border-t border-white/[0.07] px-5 py-4 sm:flex-row sm:items-center">
                    <p className="text-xs text-slate-500">
                      Showing{" "}
                      {(currentPage - 1) * ITEMS_PER_PAGE + 1}–
                      {Math.min(
                        currentPage * ITEMS_PER_PAGE,
                        filteredSubjects.length
                      )}{" "}
                      of {filteredSubjects.length} subjects
                    </p>

                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={currentPage === 1}
                        onClick={() =>
                          setCurrentPage((page) => Math.max(1, page - 1))
                        }
                        className="border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.08] disabled:opacity-40"
                      >
                        <ChevronLeft size={16} />
                        Previous
                      </Button>

                      <span className="min-w-16 text-center text-xs text-slate-400">
                        {currentPage} / {totalPages}
                      </span>

                      <Button
                        size="sm"
                        variant="outline"
                        disabled={currentPage >= totalPages}
                        onClick={() =>
                          setCurrentPage((page) =>
                            Math.min(totalPages, page + 1)
                          )
                        }
                        className="border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.08] disabled:opacity-40"
                      >
                        Next
                        <ChevronRight size={16} />
                      </Button>
                    </div>
                  </div>
                </>
              )}
            </section>
          </div>
        </main>
      </div>

      {/* ADD / EDIT DIALOG */}
      {(dialog === "add" || dialog === "edit") && (
        <DialogOverlay onClose={closeDialog}>
          <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-white/10 bg-[#101b2e] shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/[0.07] px-6 py-5">
              <div>
                <h3 className="text-lg font-bold text-white">
                  {dialog === "add" ? "Add New Subject" : "Edit Subject"}
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  {dialog === "add"
                    ? "Enter the academic subject details."
                    : "Update the subject information."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeDialog}
                className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="grid grid-cols-1 gap-5 p-6 sm:grid-cols-2">
                <div className="space-y-2 sm:col-span-2">
                  <label className="text-xs font-medium text-slate-300">
                    Subject Name <span className="text-red-400">*</span>
                  </label>
                  <Input
                    value={form.name}
                    onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
  updateField("name", event.target.value)
}
                    placeholder="e.g. Data Structures and Algorithms"
                    maxLength={150}
                    className="h-11 border-white/10 bg-[#0b1425] text-white placeholder:text-slate-500 focus-visible:ring-cyan-400/50"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-medium text-slate-300">
                    Subject Code <span className="text-red-400">*</span>
                  </label>
                  <Input
                    value={form.code}
                    onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
  updateField("code", event.target.value.toUpperCase())
}
                    placeholder="e.g. CS301"
                    maxLength={30}
                    className="h-11 border-white/10 bg-[#0b1425] font-mono text-white placeholder:text-slate-500 focus-visible:ring-cyan-400/50"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-medium text-slate-300">
                    Department <span className="text-red-400">*</span>
                  </label>
                  <select
                    value={form.departmentId || ""}
                    onChange={(event: React.ChangeEvent<HTMLSelectElement>) =>
  updateField("departmentId", Number(event.target.value))
}
                    disabled={departmentsLoading}
                    className="h-11 w-full rounded-md border border-white/10 bg-[#0b1425] px-3 text-sm text-slate-300 outline-none focus:border-cyan-400 disabled:opacity-50"
                  >
                    <option value="">
                      {departmentsLoading
                        ? "Loading departments..."
                        : "Select department"}
                    </option>
                    {activeDepartments.map((department) => (
                      <option key={department.id} value={department.id}>
                        {department.name} ({department.code})
                      </option>
                    ))}
                  </select>
                  {!departmentsLoading && activeDepartments.length === 0 && (
                    <p className="text-xs text-amber-400">
                      No active departments available. Create or activate a department first.
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-medium text-slate-300">
                    Semester <span className="text-red-400">*</span>
                  </label>
                  <select
                    value={form.semester}
                    onChange={(event: React.ChangeEvent<HTMLSelectElement>) =>
  updateField("semester", Number(event.target.value))
}
                    className="h-11 w-full rounded-md border border-white/10 bg-[#0b1425] px-3 text-sm text-slate-300 outline-none focus:border-cyan-400"
                  >
                    {Array.from({ length: 8 }, (_, index) => index + 1).map(
                      (semester) => (
                        <option key={semester} value={semester}>
                          Semester {semester}
                        </option>
                      )
                    )}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-medium text-slate-300">
                    Credits <span className="text-red-400">*</span>
                  </label>
                  <Input
                    type="number"
                    min={1}
                    max={10}
                    value={form.credits}
                    onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
  updateField("credits", Number(event.target.value))
}
                    className="h-11 border-white/10 bg-[#0b1425] text-white focus-visible:ring-cyan-400/50"
                  />
                  <p className="text-[11px] text-slate-500">
                    Allowed range: 1–10 credits
                  </p>
                </div>

                {formError && (
                  <div className="flex items-start gap-2 rounded-lg border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-300 sm:col-span-2">
                    <AlertCircle size={17} className="mt-0.5 shrink-0" />
                    {formError}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 border-t border-white/[0.07] px-6 py-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={closeDialog}
                  className="border-white/10 text-slate-300 hover:bg-white/5"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSaving}
                  className="min-w-32 bg-cyan-400 font-semibold text-slate-950 hover:bg-cyan-300"
                >
                  {isSaving ? (
                    <>
                      <Loader2 size={16} className="mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : dialog === "add" ? (
                    "Create Subject"
                  ) : (
                    "Save Changes"
                  )}
                </Button>
              </div>
            </form>
          </div>
        </DialogOverlay>
      )}

      {/* VIEW DIALOG */}
      {dialog === "view" && selectedSubject && (
        <DialogOverlay onClose={closeDialog}>
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-white/10 bg-[#101b2e] shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/[0.07] px-6 py-5">
              <div>
                <h3 className="text-lg font-bold text-white">
                  Subject Details
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  Complete academic subject information
                </p>
              </div>
              <button
                type="button"
                onClick={closeDialog}
                className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X size={19} />
              </button>
            </div>

            <div className="p-6">
              {detailsLoading ? (
                <div className="flex min-h-40 items-center justify-center">
                  <Loader2 className="animate-spin text-cyan-400" size={28} />
                </div>
              ) : detailsError || !subjectDetails ? (
                <div className="rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-300">
                  Unable to load subject details. Please close and try again.
                </div>
              ) : (
                <>
                  <div className="mb-6 flex items-center gap-4">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-400/10 text-cyan-400">
                      <BookOpen size={27} />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-lg font-bold text-white">
                        {subjectDetails.name}
                      </h4>
                      <p className="mt-1 font-mono text-sm text-cyan-300">
                        {subjectDetails.code}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <DetailItem
                      label="Department"
                      value={subjectDetails.departmentName || "—"}
                    />
                    <DetailItem
                      label="Department ID"
                      value={String(subjectDetails.departmentId)}
                    />
                    <DetailItem
                      label="Semester"
                      value={`Semester ${subjectDetails.semester}`}
                    />
                    <DetailItem
                      label="Credits"
                      value={`${subjectDetails.credits} Credits`}
                    />
                    <DetailItem
                      label="Status"
                      value={
                        subjectDetails.isActive ? "Active" : "Inactive"
                      }
                    />
                    <DetailItem
                      label="Created At"
                      value={formatDate(subjectDetails.createdAt)}
                    />
                  </div>
                </>
              )}
            </div>

            <div className="flex justify-end border-t border-white/[0.07] px-6 py-4">
              <Button
                variant="outline"
                onClick={closeDialog}
                className="border-white/10 text-slate-300 hover:bg-white/5"
              >
                Close
              </Button>
            </div>
          </div>
        </DialogOverlay>
      )}

      {/* DELETE CONFIRMATION */}
      {dialog === "delete" && selectedSubject && (
        <DialogOverlay onClose={closeDialog}>
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#101b2e] p-6 shadow-2xl">
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-red-400/10 text-red-400">
              <Trash2 size={23} />
            </div>

            <h3 className="text-lg font-bold text-white">
              Delete Subject?
            </h3>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              Are you sure you want to permanently delete{" "}
              <span className="font-semibold text-white">
                {selectedSubject.name}
              </span>{" "}
              ({selectedSubject.code})? This action cannot be undone.
            </p>

            {formError && (
              <div className="mt-4 rounded-lg border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-300">
                {formError}
              </div>
            )}

            <div className="mt-7 flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={closeDialog}
                disabled={deleteMutation.isPending}
                className="border-white/10 text-slate-300 hover:bg-white/5"
              >
                Cancel
              </Button>
              <Button
                disabled={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate(selectedSubject.id)}
                className="bg-red-500 text-white hover:bg-red-600"
              >
                {deleteMutation.isPending ? (
                  <>
                    <Loader2 size={15} className="mr-2 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  "Delete Subject"
                )}
              </Button>
            </div>
          </div>
        </DialogOverlay>
      )}
    </div>
  );
}

// -------------------- REUSABLE COMPONENTS --------------------


function DialogOverlay({
  children,
  onClose,
}: {
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm"
      onMouseDown={(event: React.MouseEvent<HTMLDivElement>) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="my-auto flex w-full justify-center">
        {children}
      </div>
    </div>
  );
}


function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  iconClass,
}: {
  title: string;
  value: number;
  subtitle: string;
  icon: React.ElementType;
  iconClass: string;
}) {
  return (
    <div className="rounded-2xl border border-white/[0.07] bg-[#101b2e] p-5 transition hover:border-cyan-400/20">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-400">{title}</p>
          <p className="mt-3 text-3xl font-bold tracking-tight text-white">
            {value}
          </p>
          <p className="mt-2 text-xs text-slate-500">{subtitle}</p>
        </div>
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${iconClass}`}>
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ isActive }: { isActive: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
        isActive
          ? "border border-emerald-400/15 bg-emerald-400/10 text-emerald-400"
          : "border border-slate-400/15 bg-slate-400/10 text-slate-400"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          isActive ? "bg-emerald-400" : "bg-slate-400"
        }`}
      />
      {isActive ? "Active" : "Inactive"}
    </span>
  );
}

function ActionButton({
  children,
  title,
  onClick,
  disabled = false,
}: {
  children: React.ReactNode;
  title: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      disabled={disabled}
      onClick={onClick}
      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/[0.08] hover:text-cyan-300 disabled:opacity-40"
    >
      {children}
    </button>
  );
}

function DetailItem({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-white/[0.06] bg-[#0b1425] p-3">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
        {label}
      </p>
      <p className="mt-2 break-words text-sm font-medium text-slate-200">
        {value}
      </p>
    </div>
  );
}

function Button({
  children,
  onClick,
  disabled = false,
  type = "button",
  variant = "default",
  size,
  className = "",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
  variant?: "default" | "outline";
  size?: "sm" | "default";
  className?: string;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
        size === "sm" ? "min-h-9" : "min-h-10"
      } ${
        variant === "outline"
          ? "border border-white/10 bg-transparent hover:bg-white/5"
          : "bg-cyan-400 text-slate-950 hover:bg-cyan-300"
      } ${className}`}
    >
      {children}
    </button>
  );
}

function Input({
  value,
  onChange,
  placeholder,
  type = "text",
  maxLength,
  min,
  max,
  className = "",
}: {
  value: string | number;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  type?: string;
  maxLength?: number;
  min?: number;
  max?: number;
  className?: string;
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      maxLength={maxLength}
      min={min}
      max={max}
      className={`w-full rounded-md px-3 outline-none ${className}`}
    />
  );
}

