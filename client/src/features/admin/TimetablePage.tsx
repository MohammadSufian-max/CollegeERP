import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  CalendarDays,
  Plus,
  Search,
  Bell,
ChevronDown,
ShieldCheck,
Settings,
FileText,
  RefreshCw,
  Pencil,
  Eye,
  Power,
  X,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Building2,
  Users,
  UserRound,
  BookOpen,
  ClipboardCheck,
  Award,
  LayoutDashboard,
  LogOut,
  Menu,
  Clock,
  MapPin,
  AlertCircle,
  Loader2,
  Filter,
  CalendarClock,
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
  departmentId: number;
  semester: number;
  isActive: boolean;
};

type Faculty = {
  id: number;
  name: string;
  email?: string;
  departmentId?: number;
  isActive: boolean;
};

type Timetable = {
  id: number;
  departmentId: number;
  departmentName?: string;
  semester: number;
  subjectId: number;
  subjectName?: string;
  subjectCode?: string;
  facultyId: number;
  facultyName?: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  roomNumber: string;
  isActive: boolean;
};

type TimetableForm = {
  departmentId: number;
  semester: number;
  subjectId: number;
  facultyId: number;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  roomNumber: string;
};

type DialogType = "add" | "edit" | "view" | null;

const ITEMS_PER_PAGE = 8;

const DAYS = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
  "SUNDAY",
];

const initialForm: TimetableForm = {
  departmentId: 0,
  semester: 1,
  subjectId: 0,
  facultyId: 0,
  dayOfWeek: "MONDAY",
  startTime: "09:00",
  endTime: "10:00",
  roomNumber: "",
};

const navItems = [
  { label: "Overview", path: "/admin", icon: LayoutDashboard },
  { label: "Students", path: "/admin/students", icon: GraduationCap },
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
  const value = data?.[key] ?? data?.data?.[key] ?? [];
  return Array.isArray(value) ? value : [];
}

function normalizeFaculty(data: any): Faculty[] {
  const list =
    data?.faculty ??
    data?.users ??
    data?.data?.faculty ??
    data?.data?.users ??
    [];

  if (!Array.isArray(list)) return [];

  return list
    .filter((item: any) => {
      const role = item.role ?? item.user?.role;
      return role === "FACULTY";
    })
    .map((item: any) => ({
      id: Number(item.id ?? item.userId),
      name:
        item.name ??
        item.fullName ??
        item.user?.name ??
        item.user?.fullName ??
        item.email ??
        `Faculty ${item.id}`,
      email: item.email ?? item.user?.email,
      departmentId:
        item.departmentId != null
          ? Number(item.departmentId)
          : item.user?.departmentId != null
            ? Number(item.user.departmentId)
            : undefined,
      isActive: item.isActive ?? item.user?.isActive ?? true,
    }));
}

function normalizeTimetables(data: any): Timetable[] {
  return normalizeList<Timetable>(data, "timetables");
}

function formatDay(day: string) {
  return day.charAt(0) + day.slice(1).toLowerCase();
}

function formatTime(time?: string) {
  if (!time) return "—";

  const [hours, minutes] = time.split(":");
  const hour = Number(hours);

  if (Number.isNaN(hour)) return time;

  const suffix = hour >= 12 ? "PM" : "AM";
  const formattedHour = hour % 12 || 12;

  return `${formattedHour}:${minutes || "00"} ${suffix}`;
}

function formatDuration(start: string, end: string) {
  const [startHour, startMinute] = start.split(":").map(Number);
  const [endHour, endMinute] = end.split(":").map(Number);

  const duration = endHour * 60 + endMinute - (startHour * 60 + startMinute);

  if (!Number.isFinite(duration) || duration <= 0) return "—";

  const hours = Math.floor(duration / 60);
  const minutes = duration % 60;

  if (hours && minutes) return `${hours}h ${minutes}m`;
  if (hours) return `${hours}h`;
  return `${minutes}m`;
}

export default function TimetablePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const user = useAuthStore((state) => state.user);
const logout = useAuthStore((state) => state.logout);

  const [dialog, setDialog] = useState<DialogType>(null);
  const [selectedTimetable, setSelectedTimetable] = useState<Timetable | null>(
    null,
  );

  const [form, setForm] = useState<TimetableForm>(initialForm);
  const [formError, setFormError] = useState("");

  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("ALL");
  const [semesterFilter, setSemesterFilter] = useState("ALL");
  const [dayFilter, setDayFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [currentPage, setCurrentPage] = useState(1);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // -------------------- DATA QUERIES --------------------

  const {
    data: timetables = [],
    isPending: timetableLoading,
    isError: timetableError,
    error: timetableErrorObject,
    refetch: refetchTimetables,
  } = useQuery({
    queryKey: ["admin-timetables"],
    queryFn: async () => {
      const response = await api.get("/admin/timetables");
      return normalizeTimetables(response.data);
    },
  });

  const { data: departments = [], isPending: departmentsLoading } = useQuery({
    queryKey: ["admin-departments"],
    queryFn: async () => {
      const response = await api.get("/departments");
      return normalizeList<Department>(response.data, "departments");
    },
  });

  const { data: subjects = [], isPending: subjectsLoading } = useQuery({
    queryKey: ["admin-subjects"],
    queryFn: async () => {
      const response = await api.get("/subjects");
      return normalizeList<Subject>(response.data, "subjects");
    },
  });

  const { data: faculty = [], isPending: facultyLoading } = useQuery({
    queryKey: ["admin-faculty"],
    queryFn: async () => {
      const response = await api.get("/admin/users");
      console.log("ADMIN USERS RESPONSE:", response.data);
      return normalizeFaculty(response.data);
    },
  });



  const availableSubjects = useMemo(
    () =>
      subjects.filter((subject) => {
        console.log("SUBJECT CHECK:", {
          name: subject.name,
          departmentId: subject.departmentId,
          selectedDepartmentId: form.departmentId,
          semester: subject.semester,
          selectedSemester: form.semester,
          isActive: subject.isActive,
        });

        return (
          subject.isActive === true &&
          Number(subject.departmentId) === Number(form.departmentId) &&
          Number(subject.semester) === Number(form.semester)
        );
      }),
    [subjects, form.departmentId, form.semester],
  );

  const activeFaculty = useMemo(
    () =>
      faculty.filter(
        (member) =>
          member.isActive &&
          (!member.departmentId || member.departmentId === form.departmentId),
      ),
    [faculty, form.departmentId],
  );

  // -------------------- DETAIL QUERY --------------------

  const {
    data: timetableDetails,
    isPending: detailsLoading,
    isError: detailsError,
  } = useQuery({
    queryKey: ["admin-timetable", selectedTimetable?.id],
    queryFn: async () => {
      const response = await api.get(
        `/admin/timetables/${selectedTimetable!.id}`,
      );
      return response.data?.timetable ?? response.data?.data?.timetable;
    },
    enabled: dialog === "view" && !!selectedTimetable?.id,
  });

  // -------------------- CACHE INVALIDATION --------------------

  async function invalidateTimetables() {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: ["admin-timetables"],
      }),
      queryClient.invalidateQueries({
        queryKey: ["admin-timetable"],
      }),
      queryClient.invalidateQueries({
        queryKey: ["admin-dashboard"],
      }),
    ]);
  }

  // -------------------- MUTATIONS --------------------

  const createMutation = useMutation({
    mutationFn: async (payload: TimetableForm) =>
      api.post("/admin/timetables", payload),
    onSuccess: async () => {
      await invalidateTimetables();
      closeDialog();
    },
    onError: (error) => {
      setFormError(getErrorMessage(error, "Failed to create timetable."));
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: number;
      payload: TimetableForm;
    }) => api.put(`/admin/timetables/${id}`, payload),
    onSuccess: async () => {
      await invalidateTimetables();
      closeDialog();
    },
    onError: (error) => {
      setFormError(getErrorMessage(error, "Failed to update timetable."));
    },
  });

  const statusMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: number; isActive: boolean }) =>
      api.patch(`/admin/timetables/${id}/status`, {
        isActive,
      }),
    onSuccess: invalidateTimetables,
  });

  // -------------------- DIALOG HANDLERS --------------------

  function closeDialog() {
    setDialog(null);
    setSelectedTimetable(null);
    setForm(initialForm);
    setFormError("");
  }

  function openAddDialog() {
    setSelectedTimetable(null);
    setForm(initialForm);
    setFormError("");
    setDialog("add");
  }

  function openEditDialog(item: Timetable) {
    setSelectedTimetable(item);

    setForm({
      departmentId: item.departmentId,
      semester: item.semester,
      subjectId: item.subjectId,
      facultyId: item.facultyId,
      dayOfWeek: item.dayOfWeek,
      startTime: item.startTime?.slice(0, 5) || "09:00",
      endTime: item.endTime?.slice(0, 5) || "10:00",
      roomNumber: item.roomNumber || "",
    });

    setFormError("");
    setDialog("edit");
  }

  function openViewDialog(item: Timetable) {
    setSelectedTimetable(item);
    setFormError("");
    setDialog("view");
  }

  function updateField<K extends keyof TimetableForm>(
    field: K,
    value: TimetableForm[K],
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
      ...(field === "departmentId" ? { subjectId: 0, facultyId: 0 } : {}),
      ...(field === "semester" ? { subjectId: 0 } : {}),
    }));
  }

  // -------------------- FORM VALIDATION --------------------

  function validateForm() {
    if (!form.departmentId) {
      setFormError("Please select a department.");
      return false;
    }

    if (!form.subjectId) {
      setFormError("Please select a subject.");
      return false;
    }

    if (!form.facultyId) {
      setFormError("Please select a faculty member.");
      return false;
    }

    if (!form.dayOfWeek) {
      setFormError("Please select a day.");
      return false;
    }

    if (!form.startTime || !form.endTime) {
      setFormError("Start time and end time are required.");
      return false;
    }

    if (form.startTime >= form.endTime) {
      setFormError("End time must be later than start time.");
      return false;
    }

    if (!form.roomNumber.trim()) {
      setFormError("Room number is required.");
      return false;
    }

    if (form.semester < 1 || form.semester > 8) {
      setFormError("Semester must be between 1 and 8.");
      return false;
    }

    return true;
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    if (!validateForm()) return;

    const payload: TimetableForm = {
      departmentId: Number(form.departmentId),
      semester: Number(form.semester),
      subjectId: Number(form.subjectId),
      facultyId: Number(form.facultyId),
      dayOfWeek: form.dayOfWeek,
      startTime: form.startTime,
      endTime: form.endTime,
      roomNumber: form.roomNumber.trim(),
    };

    if (dialog === "add") {
      createMutation.mutate(payload);
    } else if (dialog === "edit" && selectedTimetable) {
      updateMutation.mutate({
        id: selectedTimetable.id,
        payload,
      });
    }
  }

  function handleLogout() {
    logout();
    navigate("/login");
  }

  // -------------------- FILTERING --------------------

  const filteredTimetables = useMemo(() => {
    const query = search.trim().toLowerCase();

    return timetables.filter((item) => {
      const matchesSearch =
        !query ||
        item.subjectName?.toLowerCase().includes(query) ||
        item.subjectCode?.toLowerCase().includes(query) ||
        item.facultyName?.toLowerCase().includes(query) ||
        item.roomNumber?.toLowerCase().includes(query) ||
        item.departmentName?.toLowerCase().includes(query);

      const matchesDepartment =
        departmentFilter === "ALL" ||
        item.departmentId === Number(departmentFilter);

      const matchesSemester =
        semesterFilter === "ALL" || item.semester === Number(semesterFilter);

      const matchesDay = dayFilter === "ALL" || item.dayOfWeek === dayFilter;

      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && item.isActive) ||
        (statusFilter === "INACTIVE" && !item.isActive);

      return (
        matchesSearch &&
        matchesDepartment &&
        matchesSemester &&
        matchesDay &&
        matchesStatus
      );
    });
  }, [
    timetables,
    search,
    departmentFilter,
    semesterFilter,
    dayFilter,
    statusFilter,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredTimetables.length / ITEMS_PER_PAGE),
  );

  const paginatedTimetables = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredTimetables.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredTimetables, currentPage]);

  const activeCount = timetables.filter((item) => item.isActive).length;
  const inactiveCount = timetables.length - activeCount;

  const isSaving = createMutation.isPending || updateMutation.isPending;

  function changeFilter(setter: (value: string) => void, value: string) {
    setter(value);
    setCurrentPage(1);
  }

  const lookupLoading = departmentsLoading || subjectsLoading || facultyLoading;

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
              const active = path === "/admin/timetable";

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
        <header className="sticky top-0 z-10 flex h-20 items-center justify-between border-b border-slate-800 bg-[#080E1B]/90 px-5 backdrop-blur-xl sm:px-8">
          <div>
            <p className="text-xs text-slate-500">
              Administration / Academic
            </p>
            <h2 className="text-sm font-semibold sm:text-base">
              Timetable Management
            </h2>
          </div>

          <div className="flex items-center gap-3 sm:gap-5">
            <button
              type="button"
              onClick={() => refetchTimetables()}
              className="rounded-xl border border-slate-700 p-2.5 text-slate-400 transition hover:text-cyan-300"
              aria-label="Refresh timetable"
            >
            </button>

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

            {/* PAGE HEADING */}
            <section className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="mb-2 flex items-center gap-2 text-xs font-medium text-cyan-400">
                  <CalendarDays size={14} />
                  ACADEMIC MANAGEMENT
                </div>
                <h1 className="text-2xl font-bold tracking-tight text-white md:text-3xl">
                  Timetable
                </h1>
                <p className="mt-2 text-sm text-slate-400">
                  Schedule lectures, assign faculty and manage classroom
                  timings.
                </p>
              </div>

              <Button
                onClick={openAddDialog}
                className="rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-3 text-white hover:from-cyan-400 hover:to-blue-500"
              >
                <Plus size={18} className="mr-2" />
                Add Timetable
              </Button>
            </section>

            {/* STATS */}
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <StatCard
                title="Total Lectures"
                value={timetables.length}
                subtitle="All scheduled lectures"
                icon={CalendarDays}
                iconClass="bg-cyan-400/10 text-cyan-400"
              />
              <StatCard
                title="Active Lectures"
                value={activeCount}
                subtitle="Currently scheduled"
                icon={CalendarClock}
                iconClass="bg-emerald-400/10 text-emerald-400"
              />
              <StatCard
                title="Inactive Lectures"
                value={inactiveCount}
                subtitle="Disabled schedules"
                icon={Clock}
                iconClass="bg-amber-400/10 text-amber-400"
              />
            </section>

            {/* FILTERS */}
            <section className="rounded-2xl border border-white/[0.07] bg-[#101b2e] p-4 md:p-5">
              <div className="mb-4 flex items-center gap-2">
                <Filter size={16} className="text-cyan-400" />
                <h3 className="text-sm font-semibold text-white">
                  Search & Filters
                </h3>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
                <div className="relative">
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                  />
                  <input
                    value={search}
                    onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
                      setSearch(event.target.value);
                      setCurrentPage(1);
                    }}
                    placeholder="Search subject, faculty..."
                    className="h-11 w-full rounded-md border border-white/10 bg-[#0b1425] pl-10 pr-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-cyan-400"
                  />
                </div>

                <select
                  value={departmentFilter}
                  onChange={(event: React.ChangeEvent<HTMLSelectElement>) =>
                    changeFilter(setDepartmentFilter, event.target.value)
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
                    changeFilter(setSemesterFilter, event.target.value)
                  }
                  className="h-11 rounded-md border border-white/10 bg-[#0b1425] px-3 text-sm text-slate-300 outline-none focus:border-cyan-400"
                >
                  <option value="ALL">All Semesters</option>
                  {Array.from({ length: 8 }, (_, index) => index + 1).map(
                    (semester) => (
                      <option key={semester} value={semester}>
                        Semester {semester}
                      </option>
                    ),
                  )}
                </select>

                <select
                  value={dayFilter}
                  onChange={(event: React.ChangeEvent<HTMLSelectElement>) =>
                    changeFilter(setDayFilter, event.target.value)
                  }
                  className="h-11 rounded-md border border-white/10 bg-[#0b1425] px-3 text-sm text-slate-300 outline-none focus:border-cyan-400"
                >
                  <option value="ALL">All Days</option>
                  {DAYS.map((day) => (
                    <option key={day} value={day}>
                      {formatDay(day)}
                    </option>
                  ))}
                </select>

                <select
                  value={statusFilter}
                  onChange={(event: React.ChangeEvent<HTMLSelectElement>) =>
                    changeFilter(setStatusFilter, event.target.value)
                  }
                  className="h-11 rounded-md border border-white/10 bg-[#0b1425] px-3 text-sm text-slate-300 outline-none focus:border-cyan-400"
                >
                  <option value="ALL">All Status</option>
                  <option value="ACTIVE">Active</option>
                  <option value="INACTIVE">Inactive</option>
                </select>
              </div>
            </section>

            {/* TABLE */}
            <section className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#101b2e]">
              <div className="flex flex-col justify-between gap-2 border-b border-white/[0.07] px-5 py-5 sm:flex-row sm:items-center">
                <div>
                  <h3 className="font-semibold text-white">
                    Weekly Lecture Schedule
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {filteredTimetables.length} scheduled lectures found
                  </p>
                </div>
                <span className="w-fit rounded-lg border border-white/[0.07] bg-white/[0.03] px-3 py-1.5 text-xs text-slate-400">
                  Academic Records
                </span>
              </div>

              {timetableLoading ? (
                <LoadingState label="Loading timetable..." />
              ) : timetableError ? (
                <ErrorState
                  message={getErrorMessage(
                    timetableErrorObject,
                    "Unable to load timetable.",
                  )}
                  onRetry={() => refetchTimetables()}
                />
              ) : paginatedTimetables.length === 0 ? (
                <EmptyState
                  onAdd={openAddDialog}
                  hasFilters={
                    !!search ||
                    departmentFilter !== "ALL" ||
                    semesterFilter !== "ALL" ||
                    dayFilter !== "ALL" ||
                    statusFilter !== "ALL"
                  }
                  onClear={() => {
                    setSearch("");
                    setDepartmentFilter("ALL");
                    setSemesterFilter("ALL");
                    setDayFilter("ALL");
                    setStatusFilter("ALL");
                    setCurrentPage(1);
                  }}
                />
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[1100px] text-left">
                      <thead>
                        <tr className="border-b border-white/[0.07] bg-white/[0.02]">
                          {[
                            "Subject",
                            "Department",
                            "Semester",
                            "Faculty",
                            "Day",
                            "Time",
                            "Room",
                            "Status",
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
                        {paginatedTimetables.map((item) => (
                          <tr
                            key={item.id}
                            className="transition hover:bg-white/[0.025]"
                          >
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-3">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-400">
                                  <BookOpen size={17} />
                                </div>
                                <div className="min-w-0">
                                  <p className="max-w-[210px] truncate text-sm font-medium text-white">
                                    {item.subjectName || "Subject"}
                                  </p>
                                  <p className="mt-1 font-mono text-[11px] text-cyan-300">
                                    {item.subjectCode ||
                                      `ID: ${item.subjectId}`}
                                  </p>
                                </div>
                              </div>
                            </td>

                            <td className="px-5 py-4 text-sm text-slate-300">
                              {item.departmentName || "—"}
                            </td>

                            <td className="px-5 py-4 text-sm text-slate-300">
                              Sem {item.semester}
                            </td>

                            <td className="px-5 py-4 text-sm text-slate-300">
                              {item.facultyName || `Faculty #${item.facultyId}`}
                            </td>

                            <td className="px-5 py-4">
                              <span className="rounded-lg border border-violet-400/15 bg-violet-400/10 px-2.5 py-1.5 text-xs font-medium text-violet-300">
                                {formatDay(item.dayOfWeek)}
                              </span>
                            </td>

                            <td className="px-5 py-4">
                              <div className="flex items-center gap-2 text-xs text-slate-300">
                                <Clock size={14} className="text-cyan-400" />
                                <span>
                                  {formatTime(item.startTime)} –{" "}
                                  {formatTime(item.endTime)}
                                </span>
                              </div>
                            </td>

                            <td className="px-5 py-4">
                              <div className="flex items-center gap-2 text-sm text-slate-300">
                                <MapPin size={14} className="text-slate-500" />
                                {item.roomNumber}
                              </div>
                            </td>

                            <td className="px-5 py-4">
                              <StatusBadge isActive={item.isActive} />
                            </td>

                            <td className="px-5 py-4">
                              <div className="flex items-center gap-1">
                                <ActionButton
                                  title="View"
                                  onClick={() => openViewDialog(item)}
                                >
                                  <Eye size={16} />
                                </ActionButton>

                                <ActionButton
                                  title="Edit"
                                  onClick={() => openEditDialog(item)}
                                >
                                  <Pencil size={15} />
                                </ActionButton>

                                <ActionButton
                                  title={
                                    item.isActive ? "Deactivate" : "Activate"
                                  }
                                  disabled={statusMutation.isPending}
                                  onClick={() =>
                                    statusMutation.mutate({
                                      id: item.id,
                                      isActive: !item.isActive,
                                    })
                                  }
                                >
                                  <Power
                                    size={15}
                                    className={
                                      item.isActive
                                        ? "text-amber-400"
                                        : "text-emerald-400"
                                    }
                                  />
                                </ActionButton>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* PAGINATION */}
                  <div className="flex flex-col justify-between gap-3 border-t border-white/[0.07] px-5 py-4 sm:flex-row sm:items-center">
                    <p className="text-xs text-slate-500">
                      Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1}–
                      {Math.min(
                        currentPage * ITEMS_PER_PAGE,
                        filteredTimetables.length,
                      )}{" "}
                      of {filteredTimetables.length} lectures
                    </p>

                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={currentPage === 1}
                        onClick={() =>
                          setCurrentPage((page) => Math.max(1, page - 1))
                        }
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
                            Math.min(totalPages, page + 1),
                          )
                        }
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
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-white/10 bg-[#101b2e] shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/[0.07] px-6 py-5">
              <div>
                <h3 className="text-lg font-bold text-white">
                  {dialog === "add"
                    ? "Create Timetable Entry"
                    : "Edit Timetable Entry"}
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  Assign subject, faculty and lecture timing.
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
                <FormField label="Department" required>
                  
                  <select
                    value={form.departmentId || ""}
                    onChange={(event: React.ChangeEvent<HTMLSelectElement>) =>
                      updateField("departmentId", Number(event.target.value))
                    }
                    className="form-select"
                  >
                    <option value="">Select department</option>
                    {departments
                      .filter((department) => department.isActive)
                      .map((department) => (
                        <option key={department.id} value={department.id}>
                          {department.name}
                        </option>
                      ))}
                  </select>
                </FormField>

                <FormField label="Semester" required>
                  <select
                    value={form.semester}
                    onChange={(event: React.ChangeEvent<HTMLSelectElement>) =>
                      updateField("semester", Number(event.target.value))
                    }
                    className="form-select"
                  >
                    {Array.from({ length: 8 }, (_, index) => index + 1).map(
                      (semester) => (
                        <option key={semester} value={semester}>
                          Semester {semester}
                        </option>
                      ),
                    )}
                  </select>
                </FormField>

                <FormField label="Subject" required>
                  <select
                    value={form.subjectId || ""}
                    disabled={!form.departmentId || subjectsLoading}
                    onChange={(event: React.ChangeEvent<HTMLSelectElement>) =>
                      updateField("subjectId", Number(event.target.value))
                    }
                    className="form-select"
                  >
                    <option value="">Select subject</option>
                    {availableSubjects.map((subject) => (
                      <option key={subject.id} value={subject.id}>
                        {subject.name} ({subject.code})
                      </option>
                    ))}
                  </select>
                  {form.departmentId &&
                    !subjectsLoading &&
                    availableSubjects.length === 0 && (
                      <p className="mt-1 text-xs text-amber-400">
                        No active subjects found for this department and
                        semester.
                      </p>
                    )}
                </FormField>

                <FormField label="Faculty" required>
                  <select
                    value={form.facultyId || ""}
                    disabled={!form.departmentId || facultyLoading}
                    onChange={(event: React.ChangeEvent<HTMLSelectElement>) =>
                      updateField("facultyId", Number(event.target.value))
                    }
                    className="form-select"
                  >
                    <option value="">Select faculty</option>
                    {activeFaculty.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.name}
                      </option>
                    ))}
                  </select>
                  {form.departmentId &&
                    !facultyLoading &&
                    activeFaculty.length === 0 && (
                      <p className="mt-1 text-xs text-amber-400">
                        No active faculty found for this department.
                      </p>
                    )}
                </FormField>

                <FormField label="Day of Week" required>
                  <select
                    value={form.dayOfWeek}
                    onChange={(event: React.ChangeEvent<HTMLSelectElement>) =>
                      updateField("dayOfWeek", event.target.value)
                    }
                    className="form-select"
                  >
                    {DAYS.map((day) => (
                      <option key={day} value={day}>
                        {formatDay(day)}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField label="Room Number" required>
                  <input
                    value={form.roomNumber}
                    onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                      updateField("roomNumber", event.target.value)
                    }
                    placeholder="e.g. A-101"
                    maxLength={30}
                    className="form-input"
                  />
                </FormField>

                <FormField label="Start Time" required>
                  <input
                    type="time"
                    value={form.startTime}
                    onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                      updateField("startTime", event.target.value)
                    }
                    className="form-input"
                  />
                </FormField>

                <FormField label="End Time" required>
                  <input
                    type="time"
                    value={form.endTime}
                    onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                      updateField("endTime", event.target.value)
                    }
                    className="form-input"
                  />
                </FormField>

                {form.startTime &&
                  form.endTime &&
                  form.startTime < form.endTime && (
                    <div className="flex items-center gap-2 rounded-xl border border-cyan-400/15 bg-cyan-400/[0.06] p-3 text-sm text-cyan-300 sm:col-span-2">
                      <Clock size={17} />
                      Lecture duration:{" "}
                      {formatDuration(form.startTime, form.endTime)}
                    </div>
                  )}

                {lookupLoading && (
                  <div className="flex items-center gap-2 text-xs text-slate-400 sm:col-span-2">
                    <Loader2 size={15} className="animate-spin" />
                    Loading departments, subjects and faculty...
                  </div>
                )}

                {formError && (
                  <div className="flex items-start gap-2 rounded-lg border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-300 sm:col-span-2">
                    <AlertCircle size={17} className="mt-0.5 shrink-0" />
                    {formError}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 border-t border-white/[0.07] px-6 py-4">
                <Button type="button" variant="outline" onClick={closeDialog}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSaving || lookupLoading}>
                  {isSaving ? (
                    <>
                      <Loader2 size={16} className="mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : dialog === "add" ? (
                    "Create Timetable"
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
      {dialog === "view" && selectedTimetable && (
        <DialogOverlay onClose={closeDialog}>
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-white/10 bg-[#101b2e] shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/[0.07] px-6 py-5">
              <div>
                <h3 className="text-lg font-bold text-white">
                  Lecture Details
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  Complete timetable information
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
              ) : detailsError || !timetableDetails ? (
                <div className="rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-300">
                  Unable to load lecture details. Please close and try again.
                </div>
              ) : (
                <>
                  <div className="mb-6 flex items-center gap-4">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-400/10 text-cyan-400">
                      <CalendarDays size={27} />
                    </div>
                    <div>
                      <h4 className="text-lg font-bold text-white">
                        {timetableDetails.subjectName || "Lecture"}
                      </h4>
                      <p className="mt-1 font-mono text-sm text-cyan-300">
                        {timetableDetails.subjectCode || "Timetable Entry"}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <DetailItem
                      label="Department"
                      value={timetableDetails.departmentName || "—"}
                    />
                    <DetailItem
                      label="Semester"
                      value={`Semester ${timetableDetails.semester}`}
                    />
                    <DetailItem
                      label="Faculty"
                      value={
                        timetableDetails.facultyName ||
                        `Faculty #${timetableDetails.facultyId}`
                      }
                    />
                    <DetailItem
                      label="Day"
                      value={formatDay(timetableDetails.dayOfWeek)}
                    />
                    <DetailItem
                      label="Start Time"
                      value={formatTime(timetableDetails.startTime)}
                    />
                    <DetailItem
                      label="End Time"
                      value={formatTime(timetableDetails.endTime)}
                    />
                    <DetailItem
                      label="Duration"
                      value={formatDuration(
                        timetableDetails.startTime,
                        timetableDetails.endTime,
                      )}
                    />
                    <DetailItem
                      label="Room"
                      value={timetableDetails.roomNumber || "—"}
                    />
                    <div className="col-span-2">
                      <DetailItem
                        label="Status"
                        value={
                          timetableDetails.isActive ? "Active" : "Inactive"
                        }
                      />
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="flex justify-end border-t border-white/[0.07] px-6 py-4">
              <Button variant="outline" onClick={closeDialog}>
                Close
              </Button>
            </div>
          </div>
        </DialogOverlay>
      )}
    </div>
  );
}

// -------------------- REUSABLE COMPONENTS --------------------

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
          ? "border border-white/10 bg-transparent text-slate-300 hover:bg-white/5"
          : "bg-cyan-400 text-slate-950 hover:bg-cyan-300"
      } ${className}`}
    >
      {children}
    </button>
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
        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl ${iconClass}`}
        >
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

function FormField({
  label,
  required = false,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <label className="text-xs font-medium text-slate-300">
        {label} {required && <span className="text-red-400">*</span>}
      </label>
      {children}
    </div>
  );
}

function DetailItem({ label, value }: { label: string; value: string }) {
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

function LoadingState({ label }: { label: string }) {
  return (
    <div className="flex min-h-64 flex-col items-center justify-center gap-3">
      <Loader2 className="animate-spin text-cyan-400" size={30} />
      <p className="text-sm text-slate-400">{label}</p>
    </div>
  );
}

function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="flex min-h-64 flex-col items-center justify-center gap-3 px-5 text-center">
      <AlertCircle size={32} className="text-red-400" />
      <p className="font-medium text-white">Unable to load timetable</p>
      <p className="text-sm text-slate-400">{message}</p>
      <Button variant="outline" onClick={onRetry}>
        Try Again
      </Button>
    </div>
  );
}

function EmptyState({
  onAdd,
  hasFilters,
  onClear,
}: {
  onAdd: () => void;
  hasFilters: boolean;
  onClear: () => void;
}) {
  return (
    <div className="flex min-h-64 flex-col items-center justify-center px-5 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-400/10 text-cyan-400">
        <CalendarDays size={26} />
      </div>
      <h3 className="font-semibold text-white">No timetable entries found</h3>
      <p className="mt-2 max-w-sm text-sm text-slate-500">
        {hasFilters
          ? "Try changing your search or filters."
          : "Start by creating your first lecture schedule."}
      </p>

      {hasFilters ? (
        <div className="mt-4">
          <Button variant="outline" onClick={onClear}>
            Clear Filters
          </Button>
        </div>
      ) : (
        <div className="mt-4">
          <Button onClick={onAdd}>
            <Plus className="mr-2 h-4 w-4" />
            Add Timetable
          </Button>
        </div>
      )}
    </div>
  );
}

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
      <div className="my-auto flex w-full justify-center">{children}</div>
    </div>
  );
}
