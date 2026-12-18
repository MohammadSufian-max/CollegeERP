
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";
import DashboardSidebar from "@/components/layouts/DashboardSidebar";
import DashboardHeader from "@/components/layouts/DashboardHeader";
import type { DashboardNavItem } from "@/components/layouts/DashboardSidebar";
import {
  GraduationCap,
  LayoutDashboard,
  UserRound,
  CalendarDays,
  ClipboardCheck,
  FileText,
  ClipboardList,
  BookOpen,
  Clock3,
  CalendarCheck,
  MapPin,
  RefreshCw,
  BookMarked,
} from "lucide-react";

import {
  useStudentTimetable,
  type TimetableItem,
} from "./studentApi";

const days = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
];

const getToday = () => {
  const day = new Date().getDay();
  return day === 0 ? "" : days[day - 1] || "";
};

const formatDay = (day: string) =>
  day.charAt(0) + day.slice(1).toLowerCase();

const formatTime = (time: string) => {
  const [hours, minutes] = time.split(":");
  const date = new Date();
  date.setHours(Number(hours), Number(minutes), 0, 0);

  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const MyTimetable = () => {
  const { data, isLoading, isError, refetch, isFetching } =
    useStudentTimetable();

    const user = useAuthStore((state) => state.user);
const logout = useAuthStore((state) => state.logout);
const navigate = useNavigate();
const [mobileOpen, setMobileOpen] = useState(false);

const handleLogout = () => {
  logout();
  navigate("/login");
};



    const navigation: DashboardNavItem[] = [
  { label: "Overview", path: "/student", icon: LayoutDashboard },
  { label: "My Profile", path: "/student/profile", icon: UserRound },
  { label: "My Timetable", path: "/student/timetable", icon: CalendarDays },
  { label: "My Attendance", path: "/student/attendance", icon: ClipboardCheck },
  { label: "Marks & Results", path: "/student/marks", icon: FileText },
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

  const today = getToday();
  const [selectedDay, setSelectedDay] = useState(today || "MONDAY");

  const timetables = (data?.timetables ?? []).filter(
  (item) => item.isActive === true
);

const selectedClasses = timetables
  .filter(
    (item) =>
      String(item.dayOfWeek).trim().toUpperCase() ===
      selectedDay.trim().toUpperCase()
  )
  .sort((a, b) => a.startTime.localeCompare(b.startTime));

  console.log("Timetable API data:", data);
console.log("Selected day:", selectedDay);
console.log("Total records:", data?.timetables?.length);
console.log("Selected classes:", selectedClasses);

const todayClasses = timetables.filter(
  (item) =>
    String(item.dayOfWeek).trim().toUpperCase() ===
    today.trim().toUpperCase()
);

return (
  <div className="min-h-screen bg-[#080E1B] text-slate-100">
    <div className="flex min-h-screen">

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
  pageTitle="My Timetable"
  userName={user?.fullName ?? "Student"}
  roleLabel="Student"
  onMenuClick={() => setMobileOpen(true)}
/>

        {/* Timetable Content */}
        <div className="mx-auto max-w-[1600px] space-y-8 p-5 sm:p-8">

          {/* YAHAN APNA EXISTING TIMETABLE CONTENT RAKHO */}


{/* Page Heading */}
<div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
  <div>
    <h1 className="text-2xl font-bold text-white">
      My Timetable
    </h1>
    <p className="mt-1 text-sm text-slate-400">
      View your weekly class schedule.
    </p>
  </div>

  <button
    onClick={() => refetch()}
    disabled={isFetching}
    className="flex items-center justify-center gap-2 rounded-xl border border-[#26364B] bg-[#101A2B] px-4 py-2.5 text-sm text-slate-300 hover:border-cyan-500/40 hover:text-cyan-400 disabled:opacity-50"
  >
    <RefreshCw
      size={16}
      className={isFetching ? "animate-spin" : ""}
    />
    Refresh
  </button>
</div>

{/* Academic Summary */}
<div className="grid gap-4 sm:grid-cols-3">
  <SummaryCard
    icon={GraduationCap}
    label="Department"
    value={data?.departmentId ? `Department ${data.departmentId}` : "—"}
  />
  <SummaryCard
    icon={BookOpen}
    label="Semester"
    value={data?.semester ? `Semester ${data.semester}` : "—"}
  />
  <SummaryCard
    icon={CalendarDays}
    label="Total Weekly Classes"
    value={data?.count?.toString() ?? "—"}
  />
</div>

{/* Today's Classes */}
<section className="rounded-2xl border border-cyan-500/20 bg-gradient-to-r from-[#12263A] to-[#101A2B] p-5">
  <div className="flex items-center gap-3">
    <div className="rounded-xl bg-cyan-500/10 p-3 text-cyan-400">
      <CalendarCheck size={21} />
    </div>
    <div>
      <h2 className="font-semibold text-white">Today's Classes</h2>
      <p className="text-xs text-slate-400">
        {today ? formatDay(today) : "Sunday"}
      </p>
    </div>
  </div>

  <p className="mt-4 text-3xl font-bold text-white">
    {isLoading ? "—" : todayClasses.length}
    <span className="ml-2 text-sm font-normal text-slate-400">
      classes scheduled
    </span>
  </p>
</section>

{/* Weekly Schedule */}
<section className="rounded-2xl border border-[#26364B] bg-[#101A2B] p-5 sm:p-6">
  <div className="mb-5">
    <h2 className="font-semibold text-white">Weekly Schedule</h2>
    <p className="mt-1 text-xs text-slate-500">
      Select a day to view your classes.
    </p>
  </div>

  {/* Day Selection */}
  <div className="flex gap-2 overflow-x-auto pb-3">
    {days.map((day) => {
      const active = selectedDay === day;

      return (
        <button
          key={day}
          onClick={() => setSelectedDay(day)}
          className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-medium transition ${
            active
              ? "bg-cyan-500 text-[#071321]"
              : "border border-[#26364B] bg-[#0D1829] text-slate-400 hover:text-white"
          }`}
        >
          {formatDay(day)}
        </button>
      );
    })}
  </div>

  {/* Loading */}
  {isLoading ? (
    <div className="py-16 text-center text-sm text-slate-400">
      Loading your timetable...
    </div>
  ) : isError ? (
    <div className="py-12 text-center">
      <p className="text-sm text-red-400">
        Failed to load your timetable.
      </p>
      <button
        onClick={() => refetch()}
        className="mt-3 text-sm text-cyan-400 hover:underline"
      >
        Try again
      </button>
    </div>
  ) : selectedClasses.length === 0 ? (
    <div className="py-16 text-center">
      <CalendarDays
        size={35}
        className="mx-auto mb-3 text-slate-600"
      />
      <p className="font-medium text-slate-300">
        No classes scheduled
      </p>
      <p className="mt-1 text-sm text-slate-500">
        There are no classes for {formatDay(selectedDay)}.
      </p>
    </div>
  ) : (
    <div className="space-y-3 pt-3">
      {selectedClasses.map((item) => (
        <TimetableCard key={item.id} item={item} />
      ))}
    </div>
  )}
</section>


        </div>
      </main>
    </div>
  </div>
);
};

const SummaryCard = ({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
}) => (
  <div className="rounded-2xl border border-[#26364B] bg-[#101A2B] p-5">
    <div className="flex items-center gap-3">
      <div className="rounded-xl bg-cyan-500/10 p-3 text-cyan-400">
        <Icon size={20} />
      </div>
      <div>
        <p className="text-xs text-slate-500">{label}</p>
        <p className="mt-1 font-semibold text-white">{value}</p>
      </div>
    </div>
  </div>
);

const TimetableCard = ({ item }: { item: TimetableItem }) => (
  <div className="rounded-xl border border-[#26364B] bg-[#0D1829] p-4 transition hover:border-cyan-500/30 sm:p-5">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-cyan-500/10 p-3 text-cyan-400">
          <BookOpen size={21} />
        </div>
        <div>
          <h3 className="font-semibold text-white">
            {item.subjectName || "Subject"}
          </h3>
          <p className="mt-1 text-xs text-cyan-400">
            {item.subjectCode || "Code not available"}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-4 text-sm text-slate-400">
        <div className="flex items-center gap-2">
          <Clock3 size={16} className="text-cyan-400" />
          {formatTime(item.startTime)} – {formatTime(item.endTime)}
        </div>
        <div className="flex items-center gap-2">
          <MapPin size={16} className="text-cyan-400" />
          {item.roomNumber || "Room not assigned"}
        </div>
      </div>
    </div>

    <div className="mt-4 flex items-center gap-2 border-t border-[#26364B] pt-3 text-xs text-slate-400">
      <UserRound size={15} className="text-violet-400" />
      {item.facultyName || "Faculty not assigned"}
    </div>
  </div>
);

export default MyTimetable;
