
import { useMemo, useState } from "react";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  GraduationCap,
  Users,
  Building2,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  FileText,
  Search,
  RefreshCw,
  Bell,
  LogOut,
  CheckCircle2,
  XCircle,
  Clock3,
  Eye,
  X,
  ShieldCheck,
  Settings,
  ChevronDown,
} from "lucide-react";

import api from "@/api/axios";
import { useAuthStore } from "@/stores/authStore";

type MarksStatus = "DRAFT" | "SUBMITTED" | "APPROVED" | "REJECTED";

interface MarkRecord {
  id: number;
  studentId: number;
  subjectId: number;
  facultyId: number;
  assessmentName: string;
  assessmentType: string;
  maxMarks: number | string;
  obtainedMarks: number | string;
  status: MarksStatus;
  submittedAt: string | null;
  student?: {
    id: number;
    fullName?: string;
    name?: string;
    rollNumber?: string;
    email?: string;
  };
  subject?: {
    id: number;
    name?: string;
    subjectName?: string;
    code?: string;
  };
  faculty?: {
    id: number;
    fullName?: string;
    name?: string;
  };
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

interface AssessmentGroup {
  key: string;
  subjectId: number;
  subjectName: string;
  subjectCode: string;
  assessmentName: string;
  assessmentType: string;
  facultyName: string;
  submittedAt: string | null;
  marks: MarkRecord[];
}

const navItems = [
  { label: "Overview", icon: LayoutDashboard, path: "/admin" },
  { label: "Students", icon: GraduationCap, path: "/admin/students" },
  { label: "Faculty", icon: Users, path: "/admin/faculty" },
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

const getStudentName = (mark: MarkRecord) =>
  mark.student?.fullName ||
  mark.student?.name ||
  `Student #${mark.studentId}`;

const getSubjectName = (mark: MarkRecord) =>
  mark.subject?.name ||
  mark.subject?.subjectName ||
  `Subject #${mark.subjectId}`;

const getFacultyName = (mark: MarkRecord) =>
  mark.faculty?.fullName ||
  mark.faculty?.name ||
  `Faculty #${mark.facultyId}`;

const formatDate = (date: string | null) => {
  if (!date) return "—";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const groupAssessments = (records: MarkRecord[]): AssessmentGroup[] => {
  const groups = new Map<string, AssessmentGroup>();

  records.forEach((mark) => {
    const key = `${mark.subjectId}-${mark.assessmentName}`;

    if (!groups.has(key)) {
      groups.set(key, {
        key,
        subjectId: mark.subjectId,
        subjectName: getSubjectName(mark),
        subjectCode: mark.subject?.code || "",
        assessmentName: mark.assessmentName,
        assessmentType: mark.assessmentType,
        facultyName: getFacultyName(mark),
        submittedAt: mark.submittedAt,
        marks: [],
      });
    }

    groups.get(key)!.marks.push(mark);
  });

  return Array.from(groups.values());
};

export default function AdminMarksPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, logout } = useAuthStore();

  const [search, setSearch] = useState("");
  const [selectedAssessment, setSelectedAssessment] =
    useState<AssessmentGroup | null>(null);
  const [reviewDecision, setReviewDecision] =
    useState<"APPROVED" | "REJECTED" | null>(null);
  const [remarks, setRemarks] = useState("");
  const [reviewError, setReviewError] = useState("");

  const {
    data: pendingMarks = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["admin-pending-marks"],
    queryFn: async () => {
      const response = await api.get<ApiResponse<MarkRecord[]>>(
        "/admin/marks/pending"
      );

      return response.data.data;
    },
  });

  const assessments = useMemo(
    () => groupAssessments(pendingMarks),
    [pendingMarks]
  );

  const filteredAssessments = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return assessments;

    return assessments.filter((assessment) =>
      [
        assessment.subjectName,
        assessment.subjectCode,
        assessment.assessmentName,
        assessment.assessmentType,
        assessment.facultyName,
      ]
        .join(" ")
        .toLowerCase()
        .includes(term)
    );
  }, [assessments, search]);

  const reviewMutation = useMutation({
    mutationFn: async ({
      assessment,
      decision,
      remarks,
    }: {
      assessment: AssessmentGroup;
      decision: "APPROVED" | "REJECTED";
      remarks: string;
    }) => {
      const response = await api.patch(
        `/admin/marks/${assessment.subjectId}/review`,
        {
          assessmentName: assessment.assessmentName,
          decision,
          remarks,
        }
      );

      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["admin-pending-marks"],
      });

      setSelectedAssessment(null);
      setReviewDecision(null);
      setRemarks("");
      setReviewError("");
    },
    onError: (err: any) => {
      setReviewError(
        err?.response?.data?.message ||
          "Unable to review marks. Please try again."
      );
    },
  });

  const totalStudents = pendingMarks.length;
  const totalAssessments = assessments.length;

  const handleReview = () => {
    if (!selectedAssessment || !reviewDecision) return;

    if (remarks.length > 500) {
      setReviewError("Remarks cannot exceed 500 characters.");
      return;
    }

    setReviewError("");

    reviewMutation.mutate({
      assessment: selectedAssessment,
      decision: reviewDecision,
      remarks,
    });
  };

  const closeModal = () => {
    if (reviewMutation.isPending) return;

    setSelectedAssessment(null);
    setReviewDecision(null);
    setRemarks("");
    setReviewError("");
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
              <p className="text-xs text-slate-500">Administration</p>
            </div>
          </div>

          <div className="px-4 pt-7">
            <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
              Main Menu
            </p>

            <nav className="space-y-1">
              {navItems.map(({ label, icon: Icon, path }) => {
                const active = label === "Marks & Results";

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

        {/* Main */}
        <main className="min-w-0 flex-1">
          {/* Header */}
          <header className="sticky top-0 z-10 flex h-20 items-center justify-between border-b border-slate-800 bg-[#080E1B]/90 px-5 backdrop-blur-xl sm:px-8">
            <div>
              <p className="text-xs text-slate-500">
                Administration / Marks & Results
              </p>
              <h2 className="text-sm font-semibold sm:text-base">
                Marks & Results Management
              </h2>
            </div>

            <div className="flex items-center gap-3 sm:gap-5">
              <button
                type="button"
                onClick={() => refetch()}
                disabled={isFetching}
                className="rounded-xl border border-slate-700 p-2.5 text-slate-400 transition hover:border-cyan-400/40 hover:text-cyan-300 disabled:opacity-50"
                aria-label="Refresh"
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
                  {user?.fullName?.charAt(0)?.toUpperCase() || "A"}
                </div>

                <div className="hidden sm:block">
                  <p className="max-w-32 truncate text-sm font-medium">
                    {user?.fullName || "Administrator"}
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
            {/* Page Heading */}
            <section className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="mb-2 text-sm text-cyan-300">
                  Academic monitoring
                </p>
                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  Marks & Results
                </h1>
                <p className="mt-2 text-sm text-slate-400">
                  Review and manage faculty-submitted assessment marks.
                </p>
              </div>
            </section>

          {/* SUMMARY CARDS */}
          <section className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <div className="rounded-2xl border border-cyan-400/10 bg-[#101D30] p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-400">
                  Pending Assessments
                </p>
                <div className="rounded-xl bg-cyan-400/10 p-2.5 text-cyan-300">
                  <Clock3 size={20} />
                </div>
              </div>
              <p className="mt-4 text-3xl font-semibold tabular-nums">
                {isLoading ? "—" : totalAssessments}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Awaiting admin review
              </p>
            </div>

            <div className="rounded-2xl border border-blue-400/10 bg-[#101D30] p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-400">
                  Student Mark Entries
                </p>
                <div className="rounded-xl bg-blue-400/10 p-2.5 text-blue-300">
                  <GraduationCap size={20} />
                </div>
              </div>
              <p className="mt-4 text-3xl font-semibold tabular-nums">
                {isLoading ? "—" : totalStudents}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Entries submitted by faculty
              </p>
            </div>

            <div className="rounded-2xl border border-violet-400/10 bg-[#101D30] p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-400">
                  Assessment Types
                </p>
                <div className="rounded-xl bg-violet-400/10 p-2.5 text-violet-300">
                  <FileText size={20} />
                </div>
              </div>
              <p className="mt-4 text-3xl font-semibold tabular-nums">
                {isLoading
                  ? "—"
                  : new Set(
                      pendingMarks.map((mark) => mark.assessmentType)
                    ).size}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Types awaiting review
              </p>
            </div>
          </section>

          {/* ASSESSMENTS */}
          <section className="overflow-hidden rounded-2xl border border-white/5 bg-[#0D1728]">
            <div className="flex flex-col justify-between gap-4 border-b border-white/5 p-5 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-semibold">Submitted Assessments</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Review marks submitted by faculty members.
                </p>
              </div>

              <div className="relative w-full sm:max-w-xs">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search subject, faculty..."
                  className="w-full rounded-xl border border-white/10 bg-[#080E1B] py-2.5 pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-400/40"
                />
              </div>
            </div>

            {isLoading ? (
              <div className="flex items-center justify-center gap-3 py-20 text-sm text-slate-400">
                Loading submitted marks...
              </div>
            ) : isError ? (
              <div className="px-5 py-16 text-center">
                <XCircle className="mx-auto mb-3 text-rose-400" size={30} />
                <p className="font-medium text-white">
                  Unable to load submitted marks
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  {(error as any)?.response?.data?.message ||
                    (error as Error)?.message ||
                    "Something went wrong."}
                </p>
                <button
                  onClick={() => refetch()}
                  className="mt-4 rounded-lg bg-cyan-400/10 px-4 py-2 text-sm font-medium text-cyan-300 hover:bg-cyan-400/20"
                >
                  Try Again
                </button>
              </div>
            ) : filteredAssessments.length === 0 ? (
              <div className="px-5 py-16 text-center">
                <ShieldCheck
                  className="mx-auto mb-3 text-slate-600"
                  size={34}
                />
                <p className="font-medium text-white">
                  {search
                    ? "No matching assessments found"
                    : "No pending assessments"}
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  {search
                    ? "Try a different search term."
                    : "Submitted assessments will appear here for review."}
                </p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[850px] text-left">
                    <thead>
                      <tr className="border-b border-white/5 bg-white/[0.02] text-[11px] uppercase tracking-wider text-slate-500">
                        <th className="px-5 py-4 font-medium">Subject</th>
                        <th className="px-5 py-4 font-medium">Assessment</th>
                        <th className="px-5 py-4 font-medium">Faculty</th>
                        <th className="px-5 py-4 font-medium">Students</th>
                        <th className="px-5 py-4 font-medium">Submitted</th>
                        <th className="px-5 py-4 text-right font-medium">
                          Action
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-white/5">
                      {filteredAssessments.map((assessment) => (
                        <tr
                          key={assessment.key}
                          className="transition hover:bg-white/[0.02]"
                        >
                          <td className="px-5 py-4">
                            <p className="text-sm font-medium text-white">
                              {assessment.subjectName}
                            </p>
                            {assessment.subjectCode && (
                              <p className="mt-1 text-xs text-slate-500">
                                {assessment.subjectCode}
                              </p>
                            )}
                          </td>

                          <td className="px-5 py-4">
                            <p className="text-sm text-slate-200">
                              {assessment.assessmentName}
                            </p>
                            <span className="mt-1 inline-block rounded-md bg-violet-400/10 px-2 py-1 text-[10px] font-medium text-violet-300">
                              {assessment.assessmentType.replaceAll("_", " ")}
                            </span>
                          </td>

                          <td className="px-5 py-4 text-sm text-slate-300">
                            {assessment.facultyName}
                          </td>

                          <td className="px-5 py-4">
                            <span className="rounded-lg bg-blue-400/10 px-2.5 py-1.5 text-sm font-medium text-blue-300">
                              {assessment.marks.length}
                            </span>
                          </td>

                          <td className="px-5 py-4 text-sm text-slate-400">
                            {formatDate(assessment.submittedAt)}
                          </td>

                          <td className="px-5 py-4 text-right">
                            <button
                              onClick={() => {
                                setSelectedAssessment(assessment);
                                setReviewDecision(null);
                                setRemarks("");
                                setReviewError("");
                              }}
                              className="inline-flex items-center gap-2 rounded-lg border border-cyan-400/20 bg-cyan-400/10 px-3 py-2 text-xs font-medium text-cyan-300 transition hover:bg-cyan-400/20"
                            >
                              <Eye size={15} />
                              Review
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="border-t border-white/5 px-5 py-4 text-xs text-slate-500">
                  Showing {filteredAssessments.length} of {assessments.length}{" "}
                  pending assessments
                </div>
              </>
            )}
          </section>

         
        </div>
      </main>

      {/* REVIEW MODAL */}
      {selectedAssessment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm">
          <div className="my-auto max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-white/10 bg-[#101B2D] shadow-2xl">
            <div className="sticky top-0 z-10 flex items-start justify-between border-b border-white/5 bg-[#101B2D] p-5">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-cyan-300">
                  Assessment Review
                </p>
                <h2 className="mt-1 text-xl font-semibold">
                  {selectedAssessment.assessmentName}
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  {selectedAssessment.subjectName} ·{" "}
                  {selectedAssessment.assessmentType.replaceAll("_", " ")}
                </p>
              </div>

              <button
                onClick={closeModal}
                disabled={reviewMutation.isPending}
                className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-5">
              <div className="mb-5 grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-white/5 bg-[#080E1B] p-4">
                  <p className="text-xs text-slate-500">Faculty</p>
                  <p className="mt-1 text-sm font-medium">
                    {selectedAssessment.facultyName}
                  </p>
                </div>

                <div className="rounded-xl border border-white/5 bg-[#080E1B] p-4">
                  <p className="text-xs text-slate-500">Students</p>
                  <p className="mt-1 text-sm font-medium">
                    {selectedAssessment.marks.length}
                  </p>
                </div>

                <div className="rounded-xl border border-white/5 bg-[#080E1B] p-4">
                  <p className="text-xs text-slate-500">Submitted On</p>
                  <p className="mt-1 text-sm font-medium">
                    {formatDate(selectedAssessment.submittedAt)}
                  </p>
                </div>
              </div>

              <h3 className="mb-3 text-sm font-semibold">
                Student Marks
              </h3>

              <div className="overflow-x-auto rounded-xl border border-white/5">
                <table className="w-full min-w-[550px] text-left">
                  <thead className="bg-white/[0.03]">
                    <tr className="text-xs text-slate-500">
                      <th className="px-4 py-3 font-medium">Student</th>
                      <th className="px-4 py-3 font-medium">Student ID</th>
                      <th className="px-4 py-3 font-medium">Obtained</th>
                      <th className="px-4 py-3 font-medium">Maximum</th>
                      <th className="px-4 py-3 font-medium">Percentage</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-white/5">
                    {selectedAssessment.marks.map((mark) => {
                      const obtained = Number(mark.obtainedMarks);
                      const maximum = Number(mark.maxMarks);
                      const percentage =
                        maximum > 0
                          ? ((obtained / maximum) * 100).toFixed(1)
                          : "0.0";

                      return (
                        <tr key={mark.id}>
                          <td className="px-4 py-3 text-sm text-slate-200">
                            {getStudentName(mark)}
                          </td>
                          <td className="px-4 py-3 text-sm text-slate-400">
                            {mark.student?.rollNumber || mark.studentId}
                          </td>
                          <td className="px-4 py-3 text-sm font-medium text-white">
                            {obtained}
                          </td>
                          <td className="px-4 py-3 text-sm text-slate-400">
                            {maximum}
                          </td>
                          <td className="px-4 py-3 text-sm text-cyan-300">
                            {percentage}%
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="mt-6">
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Review Remarks
                  <span className="ml-1 font-normal text-slate-500">
                    (Optional)
                  </span>
                </label>

                <textarea
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  maxLength={500}
                  rows={3}
                  placeholder="Enter review remarks..."
                  className="w-full resize-none rounded-xl border border-white/10 bg-[#080E1B] p-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-400/40"
                />
                <p className="mt-1 text-right text-xs text-slate-600">
                  {remarks.length}/500
                </p>
              </div>

              {reviewError && (
                <div className="mt-4 rounded-lg border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-300">
                  {reviewError}
                </div>
              )}

              {reviewDecision && (
                <div className="mt-4 rounded-xl border border-white/10 bg-[#080E1B] p-4">
                  <p className="text-sm text-slate-300">
                    Confirm{" "}
                    <span
                      className={
                        reviewDecision === "APPROVED"
                          ? "font-semibold text-emerald-300"
                          : "font-semibold text-rose-300"
                      }
                    >
                      {reviewDecision.toLowerCase()}
                    </span>{" "}
                    for all {selectedAssessment.marks.length} student entries
                    in this assessment?
                  </p>
                </div>
              )}

              <div className="mt-6 flex flex-wrap justify-end gap-3">
                <button
                  onClick={closeModal}
                  disabled={reviewMutation.isPending}
                  className="rounded-xl border border-white/10 px-4 py-2.5 text-sm text-slate-300 transition hover:bg-white/5 disabled:opacity-50"
                >
                  Cancel
                </button>

                {!reviewDecision ? (
                  <>
                    <button
                      onClick={() => setReviewDecision("REJECTED")}
                      className="inline-flex items-center gap-2 rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-2.5 text-sm font-medium text-rose-300 transition hover:bg-rose-400/20"
                    >
                      <XCircle size={16} />
                      Reject
                    </button>

                    <button
                      onClick={() => setReviewDecision("APPROVED")}
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-400"
                    >
                      <CheckCircle2 size={16} />
                      Approve
                    </button>
                  </>
                ) : (
                  <button
                    onClick={handleReview}
                    disabled={reviewMutation.isPending}
                    className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${
                      reviewDecision === "APPROVED"
                        ? "bg-emerald-600 hover:bg-emerald-500"
                        : "bg-rose-600 hover:bg-rose-500"
                    }`}
                  >
                    {reviewMutation.isPending && (
                      <RefreshCw size={15} className="animate-spin" />
                    )}
                    {reviewMutation.isPending
                      ? "Processing..."
                      : `Confirm ${reviewDecision === "APPROVED" ? "Approval" : "Rejection"}`}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
           )}
      </div>
    </div>
  );
}
