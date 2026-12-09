
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  GraduationCap,
  LayoutDashboard,
  UserRound,
  CalendarDays,
  BookOpen,
  ClipboardCheck,
  ChartNoAxesCombined,
  Settings,
  LogOut,
  Bell,
  ChevronDown,
  Search,
  Clock3,
  MapPin,
  Users,
  CheckCircle2,
  XCircle,
  Save,
  Loader2,
  AlertCircle,
  CalendarCheck,
} from "lucide-react";

import api from "@/api/axios";
import { useAuthStore } from "@/stores/authStore";

type AttendanceStatus = "PRESENT" | "ABSENT" | "";

interface Timetable {
  id: number;
  departmentId: number;
  departmentName: string;
  semester: number;
  subjectId: number;
  subjectName: string;
  subjectCode: string;
  facultyId: number;
  facultyName: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  roomNumber: string;
  isActive: boolean;
  createdAt: string;
}

interface Student {
  id: number;
  fullName: string;
  email: string;
}

interface LectureDetails {
  id: number;
  subjectName: string;
  subjectCode: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  roomNumber: string;
  semester: number;
}

const navigation = [
  { label: "Dashboard", icon: LayoutDashboard, path: "/faculty" },
  { label: "My Profile", icon: UserRound, path: "/faculty/profile" },
  { label: "My Timetable", icon: CalendarDays, path: "/faculty/timetable" },
  { label: "My Subjects", icon: BookOpen, path: "/faculty/subjects" },
  { label: "Student Attendance", icon: ClipboardCheck, path: "/faculty/attendance" },
  { label: "Marks Management", icon: ChartNoAxesCombined, path: "/faculty/marks" },
];

const getIndiaDate = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

const getIndiaDay = () =>
  new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    weekday: "long",
  })
    .format(new Date())
    .toUpperCase();

const formatTime = (time: string) => {
  if (!time) return "—";

  const [hours, minutes] = time.split(":");
  const date = new Date();
  date.setHours(Number(hours), Number(minutes), 0, 0);

  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const formatDate = (date: string) =>
  new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

const getErrorMessage = (error: unknown, fallback: string) => {
  const err = error as {
    response?: { data?: { message?: string } };
    message?: string;
  };

  return err.response?.data?.message || err.message || fallback;
};

export default function StudentAttendance() {
  const navigate = useNavigate();

  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const [timetables, setTimetables] = useState<Timetable[]>([]);
  const [selectedTimetableId, setSelectedTimetableId] = useState("");
  const [lecture, setLecture] = useState<LectureDetails | null>(null);

  const [students, setStudents] = useState<Student[]>([]);
  const [attendance, setAttendance] = useState<
    Record<number, AttendanceStatus>
  >({});

  const [searchTerm, setSearchTerm] = useState("");
  const [loadingTimetable, setLoadingTimetable] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [saving, setSaving] = useState(false);

  const [pageError, setPageError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const today = getIndiaDate();
  const todayDay = getIndiaDay();

  const initials = (user?.fullName ?? "Faculty")
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  // Fetch faculty timetable
  useEffect(() => {
    const fetchTimetable = async () => {
      try {
        setLoadingTimetable(true);
        setPageError("");

        const response = await api.get("/faculty/timetable");
        const data = response.data;

        if (!data.success) {
          throw new Error("Unable to fetch faculty timetable.");
        }

        setTimetables(data.timetables ?? []);
      } catch (error) {
        setPageError(
          getErrorMessage(error, "Failed to fetch your timetable.")
        );
      } finally {
        setLoadingTimetable(false);
      }
    };

    fetchTimetable();
  }, []);

  // Only today's lectures can be marked by the faculty.
  const todaysLectures = useMemo(
    () =>
      timetables
        .filter(
          (item) =>
            item.isActive && item.dayOfWeek === todayDay
        )
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [timetables, todayDay]
  );

  // Fetch students when a lecture is selected.
  useEffect(() => {
    if (!selectedTimetableId) {
      setStudents([]);
      setLecture(null);
      setAttendance({});
      return;
    }

    const fetchLectureStudents = async () => {
      try {
        setLoadingStudents(true);
        setPageError("");
        setSuccessMessage("");
        setStudents([]);
        setLecture(null);
        setAttendance({});

        const response = await api.get(
          `/faculty/attendance/${selectedTimetableId}/students`
        );

        const data = response.data;

        if (!data.success) {
          throw new Error("Unable to fetch lecture students.");
        }

        setLecture(data.timetable);
        setStudents(data.students ?? []);
      } catch (error) {
        setPageError(
          getErrorMessage(error, "Failed to fetch lecture students.")
        );
      } finally {
        setLoadingStudents(false);
      }
    };

    fetchLectureStudents();
  }, [selectedTimetableId]);

  const filteredStudents = useMemo(
    () =>
      students.filter((student) => {
        const search = searchTerm.toLowerCase();

        return (
          student.fullName.toLowerCase().includes(search) ||
          student.email.toLowerCase().includes(search) ||
          String(student.id).includes(search)
        );
      }),
    [students, searchTerm]
  );

  const presentCount = Object.values(attendance).filter(
    (status) => status === "PRESENT"
  ).length;

  const absentCount = Object.values(attendance).filter(
    (status) => status === "ABSENT"
  ).length;

  const markedCount = presentCount + absentCount;
  const unmarkedCount = students.length - markedCount;

  const updateAttendance = (
    studentId: number,
    status: AttendanceStatus
  ) => {
    setAttendance((previous) => ({
      ...previous,
      [studentId]: status,
    }));

    setSuccessMessage("");
  };

  const markAll = (status: "PRESENT" | "ABSENT") => {
    const updated: Record<number, AttendanceStatus> = {};

    students.forEach((student) => {
      updated[student.id] = status;
    });

    setAttendance(updated);
    setSuccessMessage("");
  };

  const handleSaveAttendance = async () => {
    if (!selectedTimetableId || !students.length) return;

    if (unmarkedCount > 0) {
      setPageError(
        `Please mark attendance for all ${unmarkedCount} remaining student(s).`
      );
      return;
    }

    const records = students.map((student) => ({
      studentId: student.id,
      status: attendance[student.id] as "PRESENT" | "ABSENT",
    }));

    try {
      setSaving(true);
      setPageError("");
      setSuccessMessage("");

      const response = await api.post(
        `/faculty/attendance/${selectedTimetableId}`,
        {
          lectureDate: today,
          records,
        }
      );

      if (!response.data.success) {
        throw new Error("Unable to save attendance.");
      }

      setSuccessMessage(
        response.data.message || "Attendance saved successfully."
      );
    } catch (error) {
      setPageError(
        getErrorMessage(error, "Failed to save attendance.")
      );
    } finally {
      setSaving(false);
    }
  };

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
              <p className="text-xs text-slate-500">Faculty Portal</p>
            </div>
          </div>

          <div className="px-4 pt-7">
            <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
              Main Menu
            </p>

            <nav className="space-y-1">
              {navigation.map(({ label, icon: Icon, path }) => {
                const active = path === "/faculty/attendance";

                return (
                  <button
                    key={label}
                    onClick={() => navigate(path)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${
                      active
                        ? "border border-cyan-400/10 bg-cyan-400/10 font-medium text-cyan-300"
                        : "text-slate-500 hover:bg-white/5 hover:text-slate-200"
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
            <button className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-400 hover:bg-white/5">
              <Settings size={18} /> Settings
            </button>

            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-rose-400 hover:bg-rose-400/10"
            >
              <LogOut size={18} /> Sign out
            </button>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          {/* Header */}
          <header className="sticky top-0 z-10 flex h-20 items-center justify-between border-b border-slate-800 bg-[#080E1B]/90 px-5 backdrop-blur-xl sm:px-8">
            <div>
              <p className="text-xs text-slate-500">Faculty Portal</p>
              <h2 className="text-sm font-semibold sm:text-base">
                Student Attendance
              </h2>
            </div>

            <div className="flex items-center gap-3 sm:gap-5">
              <button className="relative rounded-xl border border-slate-700 p-2.5 text-slate-400 hover:text-cyan-300">
                <Bell size={18} />
              </button>

              <div className="flex items-center gap-2 border-l border-slate-800 pl-3 sm:pl-5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 text-sm font-bold text-white">
                  {initials}
                </div>

                <div className="hidden sm:block">
                  <p className="max-w-32 truncate text-sm font-medium">
                    {user?.fullName ?? "Faculty"}
                  </p>
                  <p className="text-xs text-slate-500">Faculty</p>
                </div>

                <ChevronDown
                  size={15}
                  className="hidden text-slate-500 sm:block"
                />
              </div>
            </div>
          </header>

          {/* Page Content */}
          <div className="space-y-6 p-5 sm:p-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h1 className="text-2xl font-bold tracking-tight">
                  Student Attendance
                </h1>
                <p className="mt-1 text-sm text-slate-400">
                  Manage attendance for your scheduled lectures.
                </p>
              </div>

              <div className="flex items-center gap-2 self-start rounded-xl border border-slate-700 bg-[#101A2B] px-4 py-2.5 text-sm text-slate-300">
                <CalendarCheck size={17} className="text-cyan-300" />
                {formatDate(today)}
              </div>
            </div>

            {/* Error */}
            {pageError && (
              <div className="flex items-start gap-3 rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-300">
                <AlertCircle size={19} className="mt-0.5 shrink-0" />
                <p>{pageError}</p>
              </div>
            )}

            {/* Success */}
            {successMessage && (
              <div className="flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-300">
                <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
                <p>{successMessage}</p>
              </div>
            )}

            {/* Summary Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-2xl border border-slate-800 bg-[#101A2B] p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-slate-400">Today's Lectures</p>
                  <CalendarDays size={19} className="text-cyan-300" />
                </div>
                <p className="mt-3 text-3xl font-bold">
                  {loadingTimetable ? "—" : todaysLectures.length}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Scheduled for {todayDay.toLowerCase()}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-[#101A2B] p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-slate-400">Total Students</p>
                  <Users size={19} className="text-blue-300" />
                </div>
                <p className="mt-3 text-3xl font-bold">
                  {students.length}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  In selected lecture
                </p>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-[#101A2B] p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-slate-400">Present</p>
                  <CheckCircle2 size={19} className="text-emerald-400" />
                </div>
                <p className="mt-3 text-3xl font-bold text-emerald-400">
                  {presentCount}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Marked present
                </p>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-[#101A2B] p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-slate-400">Absent</p>
                  <XCircle size={19} className="text-rose-400" />
                </div>
                <p className="mt-3 text-3xl font-bold text-rose-400">
                  {absentCount}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Marked absent
                </p>
              </div>
            </div>

            {/* Lecture Selection */}
            <section className="rounded-2xl border border-slate-800 bg-[#101A2B] p-5 sm:p-6">
              <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div>
                  <h3 className="font-semibold">Select Lecture</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Choose one of your lectures scheduled for today.
                  </p>
                </div>
                <span className="text-xs text-slate-500">
                  {todayDay}
                </span>
              </div>

              {loadingTimetable ? (
                <div className="flex items-center gap-3 py-8 text-sm text-slate-400">
                  <Loader2 size={19} className="animate-spin" />
                  Loading your timetable...
                </div>
              ) : todaysLectures.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-700 py-10 text-center">
                  <CalendarDays
                    size={30}
                    className="mx-auto text-slate-600"
                  />
                  <p className="mt-3 font-medium text-slate-300">
                    No lectures scheduled for today
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    There are no active timetable entries for {todayDay.toLowerCase()}.
                  </p>
                </div>
              ) : (
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {todaysLectures.map((item) => {
                    const selected =
                      selectedTimetableId === String(item.id);

                    return (
                      <button
                        key={item.id}
                        onClick={() =>
                          setSelectedTimetableId(String(item.id))
                        }
                        className={`rounded-xl border p-4 text-left transition ${
                          selected
                            ? "border-cyan-400/50 bg-cyan-400/10"
                            : "border-slate-700 bg-[#0D1626] hover:border-slate-500"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-semibold text-slate-100">
                              {item.subjectName}
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              {item.subjectCode}
                            </p>
                          </div>

                          {selected && (
                            <CheckCircle2
                              size={19}
                              className="shrink-0 text-cyan-300"
                            />
                          )}
                        </div>

                        <div className="mt-4 space-y-2 text-xs text-slate-400">
                          <p className="flex items-center gap-2">
                            <Clock3 size={14} className="text-cyan-300" />
                            {formatTime(item.startTime)} – {formatTime(item.endTime)}
                          </p>
                          <p className="flex items-center gap-2">
                            <MapPin size={14} className="text-cyan-300" />
                            Room {item.roomNumber || "—"}
                          </p>
                          <p className="flex items-center gap-2">
                            <Users size={14} className="text-cyan-300" />
                            Semester {item.semester} · {item.departmentName}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Student List */}
            {selectedTimetableId && (
              <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#101A2B]">
                <div className="border-b border-slate-800 p-5 sm:p-6">
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                    <div>
                      <h3 className="font-semibold">Student List</h3>
                      <p className="mt-1 text-sm text-slate-400">
                        {lecture
                          ? `${lecture.subjectName} · ${lecture.subjectCode}`
                          : "Loading lecture details..."}
                      </p>
                      {lecture && (
                        <p className="mt-1 text-xs text-slate-500">
                          Semester {lecture.semester} · Room {lecture.roomNumber || "—"}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => markAll("PRESENT")}
                        disabled={!students.length || loadingStudents}
                        className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-300 transition hover:bg-emerald-500/20 disabled:opacity-40"
                      >
                        Mark All Present
                      </button>

                      <button
                        onClick={() => markAll("ABSENT")}
                        disabled={!students.length || loadingStudents}
                        className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-40"
                      >
                        Mark All Absent
                      </button>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="relative w-full sm:max-w-xs">
                      <Search
                        size={17}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                      />
                      <input
                        value={searchTerm}
                        onChange={(event) => setSearchTerm(event.target.value)}
                        placeholder="Search student..."
                        className="w-full rounded-xl border border-slate-700 bg-[#0D1626] py-2.5 pl-10 pr-4 text-sm text-slate-200 outline-none transition placeholder:text-slate-600 focus:border-cyan-400/50"
                      />
                    </div>

                    <p className="text-xs text-slate-400">
                      Marked:{" "}
                      <span className="font-semibold text-slate-200">
                        {markedCount}/{students.length}
                      </span>
                      <span className="mx-2 text-slate-700">·</span>
                      Remaining:{" "}
                      <span className="font-semibold text-amber-300">
                        {unmarkedCount}
                      </span>
                    </p>
                  </div>
                </div>

                {loadingStudents ? (
                  <div className="flex items-center justify-center gap-3 py-14 text-sm text-slate-400">
                    <Loader2 size={20} className="animate-spin" />
                    Loading students...
                  </div>
                ) : students.length === 0 ? (
                  <div className="py-14 text-center">
                    <Users
                      size={30}
                      className="mx-auto text-slate-600"
                    />
                    <p className="mt-3 font-medium text-slate-300">
                      No active students found
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      No students are assigned to this department and semester.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[650px] text-left">
                        <thead className="bg-[#0D1626] text-[11px] uppercase tracking-wider text-slate-500">
                          <tr>
                            <th className="px-5 py-4 font-semibold">Student</th>
                            <th className="px-5 py-4 font-semibold">Student ID</th>
                            <th className="px-5 py-4 font-semibold">Attendance Status</th>
                          </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-800/80">
                          {filteredStudents.map((student) => {
                            const status = attendance[student.id] || "";

                            return (
                              <tr
                                key={student.id}
                                className="transition hover:bg-white/[0.02]"
                              >
                                <td className="px-5 py-4">
                                  <p className="text-sm font-medium text-slate-200">
                                    {student.fullName}
                                  </p>
                                  <p className="mt-1 text-xs text-slate-500">
                                    {student.email}
                                  </p>
                                </td>

                                <td className="px-5 py-4 text-sm text-slate-400">
                                  #{student.id}
                                </td>

                                <td className="px-5 py-4">
                                  <div className="flex flex-wrap gap-2">
                                    <button
                                      onClick={() =>
                                        updateAttendance(student.id, "PRESENT")
                                      }
                                      className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                                        status === "PRESENT"
                                          ? "border-emerald-400/40 bg-emerald-400/15 text-emerald-300"
                                          : "border-slate-700 text-slate-400 hover:border-emerald-400/30 hover:text-emerald-300"
                                      }`}
                                    >
                                      <CheckCircle2 size={14} />
                                      Present
                                    </button>

                                    <button
                                      onClick={() =>
                                        updateAttendance(student.id, "ABSENT")
                                      }
                                      className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                                        status === "ABSENT"
                                          ? "border-rose-400/40 bg-rose-400/15 text-rose-300"
                                          : "border-slate-700 text-slate-400 hover:border-rose-400/30 hover:text-rose-300"
                                      }`}
                                    >
                                      <XCircle size={14} />
                                      Absent
                                    </button>

                                    {!status && (
                                      <span className="self-center text-[11px] text-amber-400">
                                        Not marked
                                      </span>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}

                          {filteredStudents.length === 0 && (
                            <tr>
                              <td
                                colSpan={3}
                                className="px-5 py-10 text-center text-sm text-slate-500"
                              >
                                No students match your search.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>

                    <div className="flex flex-col justify-between gap-3 border-t border-slate-800 p-5 sm:flex-row sm:items-center">
                      <p className="text-xs text-slate-500">
                        {students.length} student(s) · {presentCount} present · {absentCount} absent
                      </p>

                      <button
                        onClick={handleSaveAttendance}
                        disabled={
                          saving ||
                          loadingStudents ||
                          students.length === 0 ||
                          unmarkedCount > 0
                        }
                        className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-cyan-900/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {saving ? (
                          <>
                            <Loader2 size={17} className="animate-spin" />
                            Saving Attendance...
                          </>
                        ) : (
                          <>
                            <Save size={17} />
                            Save Attendance
                          </>
                        )}
                      </button>
                    </div>
                  </>
                )}
              </section>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
