import { Navigate, Route, Routes } from "react-router-dom";
import LoginPage from "@/features/auth/LoginPage";
import ProtectedRoute from "@/routes/ProtectedRoute";
import { useAuthStore } from "@/stores/authStore";
import AdminDashboard from "@/features/admin/AdminDashboard";
import StudentsPage from "@/features/admin/StudentsPage";
import FacultyPage from "@/features/admin/FacultyPage";
import DepartmentsPage from "@/features/admin/DepartmentsPage";
import SubjectsPage from "./features/admin/SubjectsPage";
import TimetablePage from "./features/admin/TimetablePage";
import AttendancePage from "./features/admin/AttendancePage";
import AdminMarksPage from "./features/admin/AdminMarksPage";
import StudentDashboard from "./features/student/StudentDashboard";
import MyProfile from "./features/student/MyProfile";
import MyTimetable from "./features/student/MyTimetable";
import MyAttendance from "./features/student/MyAttendance";
import MyMarks from "./features/student/MyMarks";
import FacultyDashboard from "@/features/faculty/FacultyDashboard";
import FacultyMyProfile from "@/features/faculty/MyProfile";
import FacultyMyTimetable from "@/features/faculty/MyTimetable";
import FacultyMySubjects from "@/features/faculty/MySubjects";
import StudentAttendance from "@/features/faculty/StudentAttendance";
import MarksManagement from "@/features/faculty/MarksManagement";
import RBACManagementPage from "@/features/admin/RBACManagementPage";
import StudentDetailsPage from "@/features/admin/StudentDetailsPage";
import FacultyDetailsPage from "@/features/admin/FacultyDetailsPage";


function DashboardPage() {
  const { user, logout } = useAuthStore();

  return (
    <main className="min-h-screen bg-[#080E1B] p-8 text-white">
      <h1 className="text-2xl font-semibold text-cyan-300">
        College ERP Dashboard
      </h1>

      <p className="mt-3 text-slate-300">
        Welcome, {user?.fullName}
      </p>

      <p className="mt-1 text-sm text-slate-400">
        Role: {user?.role}
      </p>

      <button
        onClick={logout}
        className="mt-6 rounded-lg bg-rose-600 px-4 py-2 text-white hover:bg-rose-500"
      >
        Logout
      </button>
    </main>
  );
}

function UnauthorizedPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#080E1B] text-white">
      <p className="text-lg">You are not authorized to access this page.</p>
    </main>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      <Route element={<ProtectedRoute allowedRoles={["ADMIN"]} />}>
  <Route path="/admin" element={<AdminDashboard />} />
  <Route path="/admin/students" element={<StudentsPage />} />
  <Route path="/admin/faculty" element={ <FacultyPage /> }/>
  <Route path="/admin/departments" element={ <DepartmentsPage /> }/>
  <Route path="/admin/subjects" element={<SubjectsPage />} />
  <Route path="/admin/timetable" element={<TimetablePage />} />
  <Route path="/admin/marks" element={<AdminMarksPage />} />
  <Route path="/admin/attendance" element={<AttendancePage />}/>
  <Route
  path="/admin/students/:id"
  element={<StudentDetailsPage />}
/>
   <Route
          path="/admin/access-control"
          element={<RBACManagementPage />}
        />
        <Route
  path="/admin/faculty/:id"
  element={<FacultyDetailsPage />}
/>
</Route>

      <Route element={<ProtectedRoute allowedRoles={["FACULTY"]} />}>
        <Route path="/faculty/*" element={<DashboardPage />} />
        <Route path="/faculty" element={<FacultyDashboard />} />
        <Route path="/faculty/profile" element={<FacultyMyProfile />} />
        <Route path="/faculty/timetable" element={<FacultyMyTimetable />}/>
        <Route path="/faculty/attendance" element={<StudentAttendance />}/>
        <Route path="/faculty/subjects" element={<FacultyMySubjects />}/>
        <Route path="/faculty/marks" element={<MarksManagement />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={["STUDENT"]} />}>
        <Route path="/student/*" element={<StudentDashboard />} />
        <Route path="/student/profile" element={<MyProfile />} />
        <Route path="/student/timetable" element={<MyTimetable />} />
        <Route path="/student/attendance" element={<MyAttendance />} />
        <Route path="/student/marks" element={<MyMarks />} />
      </Route>

      <Route
        path="/dashboard"
        element={<DashboardRedirect />}
      />

      <Route path="/" element={<DashboardRedirect />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function DashboardRedirect() {
  const { isAuthenticated, user } = useAuthStore();

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  const routes = {
    ADMIN: "/admin",
    FACULTY: "/faculty",
    STUDENT: "/student",
  };

  return <Navigate to={routes[user.role]} replace />;
}