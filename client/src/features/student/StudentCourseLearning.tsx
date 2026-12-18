
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  ArrowLeft,
  BookMarked,
  CalendarDays,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  ClipboardList,
  Clock3,
  FileText,
  GraduationCap,
  Layers3,
  LayoutDashboard,
  Loader2,
  RefreshCw,
  UserRound,
  Video,
  XCircle,
  BookOpen,
} from "lucide-react";

import DashboardSidebar from "@/components/layouts/DashboardSidebar";
import DashboardHeader from "@/components/layouts/DashboardHeader";
import type { DashboardNavItem } from "@/components/layouts/DashboardSidebar";

import api from "@/api/axios";
import { useAuthStore } from "@/stores/authStore";

// --------------------------------------------------
// TYPES
// --------------------------------------------------

type ApiResponse<T> = {
  success: boolean;
  message?: string;
  data: T;
};

type LessonType = "VIDEO" | "PDF" | "TEXT";

interface Lesson {
  id: number;
  courseId: number;
  moduleId: number;
  title: string;
  lessonType: LessonType;
  contentUrl: string | null;
  textContent: string | null;
  description: string | null;
  duration: number;
  sequenceNumber: number;
  isCompleted: boolean;
}

interface CourseModule {
  id: number;
  courseId: number;
  title: string;
  description: string | null;
  sequenceNumber: number;
  lessons: Lesson[];
}

interface CourseContent {
  id: number;
  title: string;
  courseCode: string;
  description: string | null;
  modules: CourseModule[];
}

interface CourseProgress {
  courseId: number;
  totalLessons: number;
  completedLessons: number;
  pendingLessons: number;
  progressPercentage: number;
  lessons: {
    id: number;
    title: string;
    isCompleted: boolean;
  }[];
}

type LearningNavItem = DashboardNavItem;

// --------------------------------------------------
// NAVIGATION
// --------------------------------------------------

const navigation: DashboardNavItem[] = [
  {
    label: "Overview",
    icon: LayoutDashboard,
    path: "/student",
  },
  {
    label: "My Profile",
    icon: UserRound,
    path: "/student/profile",
  },
  {
    label: "My Timetable",
    icon: CalendarDays,
    path: "/student/timetable",
  },
  {
    label: "My Attendance",
    icon: ClipboardCheck,
    path: "/student/attendance",
  },
  {
    label: "Marks & Results",
    icon: FileText,
    path: "/student/marks",
  },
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

// --------------------------------------------------
// COMPONENT
// --------------------------------------------------

const getYouTubeEmbedUrl = (url: string): string | null => {
  try {
    const parsedUrl = new URL(url);
    const hostname = parsedUrl.hostname.replace(/^www\./, "");

    let videoId: string | null = null;

    if (hostname === "youtu.be") {
      videoId = parsedUrl.pathname.split("/").filter(Boolean)[0] ?? null;
    } else if (
      hostname === "youtube.com" ||
      hostname === "m.youtube.com" ||
      hostname === "youtube-nocookie.com"
    ) {
      if (parsedUrl.pathname === "/watch") {
        videoId = parsedUrl.searchParams.get("v");
      } else {
        const match = parsedUrl.pathname.match(
          /^\/(embed|shorts|live)\/([^/?]+)/
        );

        videoId = match?.[2] ?? null;
      }
    }

    if (!videoId) return null;

    return `https://www.youtube-nocookie.com/embed/${videoId}`;
  } catch {
    return null;
  }
};

export default function StudentCourseLearning() {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeLessonId, setActiveLessonId] = useState<number | null>(null);
  const [expandedModules, setExpandedModules] = useState<number[]>([]);

  const parsedCourseId = Number(courseId);
  const validCourseId =
    Number.isInteger(parsedCourseId) && parsedCourseId > 0;

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  // --------------------------------------------------
  // FETCH COURSE CONTENT
  // --------------------------------------------------

  const {
    data: courseResponse,
    isLoading: courseLoading,
    isError: courseError,
    refetch: refetchCourse,
  } = useQuery<ApiResponse<CourseContent>>({
    queryKey: ["student", "course-content", parsedCourseId],
    enabled: validCourseId,
    queryFn: async () => {
      const response = await api.get(
        `/student/learning/courses/${parsedCourseId}/content`
      );

      return response.data;
    },
  });

  // --------------------------------------------------
  // FETCH COURSE PROGRESS
  // --------------------------------------------------

  const {
  data: progressResponse,
} = useQuery<ApiResponse<CourseProgress>>({
    queryKey: ["student", "course-progress", parsedCourseId],
    enabled: validCourseId,
    queryFn: async () => {
      const response = await api.get(
        `/student/learning/courses/${parsedCourseId}/progress`
      );

      return response.data;
    },
  });

  const course = courseResponse?.data;
  const progress = progressResponse?.data;

  const modules = useMemo(
    () =>
      [...(course?.modules ?? [])].sort(
        (a, b) => a.sequenceNumber - b.sequenceNumber
      ),
    [course?.modules]
  );

  const allLessons = useMemo(
    () =>
      modules.flatMap((module) =>
        [...(module.lessons ?? [])].sort(
          (a, b) => a.sequenceNumber - b.sequenceNumber
        )
      ),
    [modules]
  );

  const selectedLesson = allLessons.find(
    (lesson) => lesson.id === activeLessonId
  );

  // --------------------------------------------------
  // INITIAL LESSON SELECTION
  // --------------------------------------------------

  useEffect(() => {
    if (!allLessons.length) return;

    const currentLessonExists = allLessons.some(
      (lesson) => lesson.id === activeLessonId
    );

    if (!currentLessonExists) {
      const firstPendingLesson = allLessons.find(
        (lesson) => !lesson.isCompleted
      );

      const lessonToSelect = firstPendingLesson ?? allLessons[0];

      setActiveLessonId(lessonToSelect.id);
      setExpandedModules((current) =>
        current.includes(lessonToSelect.moduleId)
          ? current
          : [...current, lessonToSelect.moduleId]
      );
    }
  }, [allLessons, activeLessonId]);

  // --------------------------------------------------
  // MARK LESSON COMPLETE
  // --------------------------------------------------

  const completeLessonMutation = useMutation({
    mutationFn: async (lessonId: number) => {
      const response = await api.patch(
        `/student/learning/lessons/${lessonId}/complete`
      );

      return response.data;
    },

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["student", "course-content", parsedCourseId],
        }),
        queryClient.invalidateQueries({
          queryKey: ["student", "course-progress", parsedCourseId],
        }),
        queryClient.invalidateQueries({
          queryKey: ["student", "my-courses"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["student", "my-enrollments"],
        }),
      ]);
    },
  });

  // --------------------------------------------------
  // PROGRESS CALCULATIONS
  // --------------------------------------------------

  const totalLessons =
    progress?.totalLessons ?? allLessons.length;

  const completedLessons =
    progress?.completedLessons ??
    allLessons.filter((lesson) => lesson.isCompleted).length;

  const pendingLessons = Math.max(
    0,
    totalLessons - completedLessons
  );

  const progressPercentage =
    progress?.progressPercentage ??
    (totalLessons > 0
      ? Math.round((completedLessons / totalLessons) * 100)
      : 0);

  // --------------------------------------------------
  // HELPERS
  // --------------------------------------------------

  const toggleModule = (moduleId: number) => {
    setExpandedModules((current) =>
      current.includes(moduleId)
        ? current.filter((id) => id !== moduleId)
        : [...current, moduleId]
    );
  };

  const selectLesson = (lesson: Lesson) => {
    setActiveLessonId(lesson.id);

    setExpandedModules((current) =>
      current.includes(lesson.moduleId)
        ? current
        : [...current, lesson.moduleId]
    );
  };

  const goToPreviousLesson = () => {
    const currentIndex = allLessons.findIndex(
      (lesson) => lesson.id === activeLessonId
    );

    if (currentIndex > 0) {
      selectLesson(allLessons[currentIndex - 1]);
    }
  };

  const goToNextLesson = () => {
    const currentIndex = allLessons.findIndex(
      (lesson) => lesson.id === activeLessonId
    );

    if (currentIndex >= 0 && currentIndex < allLessons.length - 1) {
      selectLesson(allLessons[currentIndex + 1]);
    }
  };

  const getLessonIcon = (type: LessonType) => {
    if (type === "VIDEO") return Video;
    if (type === "PDF") return FileText;
    return BookOpen;
  };

  // --------------------------------------------------
  // LOADING STATE
  // --------------------------------------------------

  if (!validCourseId) {
    return (
      <div className="min-h-screen bg-[#080E1B] p-8 text-slate-100">
        Invalid course ID.
        <button
          onClick={() => navigate("/student/my-courses")}
          className="ml-3 text-cyan-400"
        >
          Back to My Courses
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#080E1B] text-slate-100">
      <div className="flex min-h-screen">
        <DashboardSidebar
          portalLabel="Student"
          navigation={navigation}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
          onLogout={handleLogout}
        />

        <main className="min-w-0 flex-1 lg:ml-64">
          <DashboardHeader
  portalLabel="Student"
  pageTitle="Course Learning"
  userName={user?.fullName ?? "Student"}
  roleLabel="Student"
  onMenuClick={() => setMobileOpen(true)}
/>

          <div className="space-y-6 p-5 md:p-8">
            {/* BACK BUTTON */}
            <button
              onClick={() => navigate("/student/my-courses")}
              className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-[#101A2B] px-4 py-2 text-sm text-slate-300 transition hover:border-cyan-400/40 hover:text-cyan-300"
            >
              <ArrowLeft size={17} />
              Back to My Courses
            </button>

            {/* LOADING */}
            {courseLoading && (
              <div className="flex min-h-[350px] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
                <span className="ml-3 text-slate-400">
                  Loading course content...
                </span>
              </div>
            )}

            {/* ERROR */}
            {courseError && (
              <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-8 text-center">
                <XCircle className="mx-auto mb-3 h-10 w-10 text-red-400" />
                <h3 className="text-lg font-semibold text-red-300">
                  Unable to load course
                </h3>
                <p className="mt-2 text-sm text-slate-400">
                  Please check your enrollment and try again.
                </p>

                <button
                  onClick={() => refetchCourse()}
                  className="mt-5 inline-flex items-center gap-2 rounded-lg bg-cyan-500/10 px-4 py-2 text-cyan-300 hover:bg-cyan-500/20"
                >
                  <RefreshCw size={16} />
                  Try Again
                </button>
              </div>
            )}

            {/* COURSE CONTENT */}
            {!courseLoading && !courseError && course && (
              <>
                {/* COURSE HEADER */}
                <section className="rounded-2xl border border-cyan-400/15 bg-gradient-to-r from-[#12243A] to-[#171B35] p-6">
                  <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
                    <div>
                      <div className="mb-3 flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-cyan-400/10 px-3 py-1 text-xs font-semibold text-cyan-300">
                          {course.courseCode}
                        </span>
                        <span className="rounded-md bg-emerald-400/10 px-3 py-1 text-xs text-emerald-300">
                          Enrolled
                        </span>
                      </div>

                      <h1 className="text-2xl font-bold md:text-3xl">
                        {course.title}
                      </h1>

                      <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">
                        {course.description || "Course learning materials"}
                      </p>
                    </div>

                    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-cyan-400/20 bg-cyan-400/10">
                      <GraduationCap
                        size={38}
                        className="text-cyan-300"
                      />
                    </div>
                  </div>
                </section>

                {/* PROGRESS */}
                <section className="rounded-2xl border border-white/10 bg-[#101A2B] p-5">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-semibold text-white">
                        Your Learning Progress
                      </h2>
                      <p className="mt-1 text-sm text-slate-400">
                        {completedLessons} of {totalLessons} lessons completed
                      </p>
                    </div>

                    <span className="text-2xl font-bold text-cyan-300">
                      {progressPercentage}%
                    </span>
                  </div>

                  <div className="h-2.5 overflow-hidden rounded-full bg-slate-700/60">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-500 transition-all duration-500"
                      style={{
                        width: `${progressPercentage}%`,
                      }}
                    />
                  </div>

                  <div className="mt-4 flex flex-wrap gap-5 text-sm">
                    <span className="flex items-center gap-2 text-emerald-300">
                      <CheckCircle2 size={16} />
                      {completedLessons} Completed
                    </span>

                    <span className="flex items-center gap-2 text-amber-300">
                      <Clock3 size={16} />
                      {pendingLessons} Pending
                    </span>

                    <span className="flex items-center gap-2 text-slate-400">
                      <Layers3 size={16} />
                      {modules.length} Modules
                    </span>
                  </div>
                </section>

                {/* LEARNING LAYOUT */}
                <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
                  {/* LESSON CONTENT */}
                  <section className="min-w-0 space-y-5">
                    {selectedLesson ? (
                      <>
                        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#101A2B]">
                          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
                            <div className="flex items-center gap-2 text-sm text-cyan-300">
                              {selectedLesson.lessonType === "VIDEO" ? (
                                <Video size={17} />
                              ) : selectedLesson.lessonType === "PDF" ? (
                                <FileText size={17} />
                              ) : (
                                <BookOpen size={17} />
                              )}

                              {selectedLesson.lessonType} LESSON
                            </div>

                            <span className="flex items-center gap-1 text-xs text-slate-400">
                              <Clock3 size={14} />
                              {selectedLesson.duration} min
                            </span>
                          </div>

                          <div className="p-5 md:p-6">
                            <h2 className="text-xl font-bold">
                              {selectedLesson.title}
                            </h2>

                            {selectedLesson.description && (
                              <p className="mt-2 text-sm leading-6 text-slate-400">
                                {selectedLesson.description}
                              </p>
                            )}

                            {/* VIDEO */}
                            {/* VIDEO */}
{selectedLesson.lessonType === "VIDEO" && (
  <div className="mt-6 overflow-hidden rounded-xl border border-white/10 bg-black">
    {selectedLesson.contentUrl ? (
      (() => {
        const videoUrl = selectedLesson.contentUrl.trim();
        const youtubeEmbedUrl = getYouTubeEmbedUrl(videoUrl);

        return youtubeEmbedUrl ? (
          <iframe
            key={selectedLesson.id}
            src={youtubeEmbedUrl}
            title={selectedLesson.title}
            className="aspect-video w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        ) : (
          <video
            key={selectedLesson.id}
            controls
            playsInline
            preload="metadata"
            className="aspect-video w-full"
            src={videoUrl}
          >
            Your browser does not support video playback.
          </video>
        );
      })()
    ) : (
      <div className="flex aspect-video items-center justify-center text-slate-400">
        Video URL is not available.
      </div>
    )}
  </div>
)}

                            {/* PDF */}
                            {selectedLesson.lessonType === "PDF" && (
                              <div className="mt-6">
                                {selectedLesson.contentUrl ? (
                                  <>
                                    <div className="overflow-hidden rounded-xl border border-white/10 bg-[#080E1B]">
                                      <iframe
                                        key={selectedLesson.id}
                                        src={selectedLesson.contentUrl}
                                        title={selectedLesson.title}
                                        className="h-[650px] w-full"
                                      />
                                    </div>

                                    <a
                                      href={selectedLesson.contentUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="mt-3 inline-flex items-center gap-2 text-sm text-cyan-300 hover:text-cyan-200"
                                    >
                                      <FileText size={16} />
                                      Open PDF in new tab
                                    </a>
                                  </>
                                ) : (
                                  <p className="text-sm text-slate-400">
                                    PDF URL is not available.
                                  </p>
                                )}
                              </div>
                            )}

                            {/* TEXT */}
                            {selectedLesson.lessonType === "TEXT" && (
                              <div className="mt-6 rounded-xl border border-white/10 bg-[#080E1B] p-6">
                                <div className="mb-4 flex items-center gap-2 text-cyan-300">
                                  <BookOpen size={19} />
                                  <span className="font-semibold">
                                    Lesson Notes
                                  </span>
                                </div>

                                <div className="whitespace-pre-wrap text-sm leading-8 text-slate-300">
                                  {selectedLesson.textContent ||
                                    "No text content available."}
                                </div>
                              </div>
                            )}

                            {/* LESSON ACTIONS */}
                            <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
                              <button
                                onClick={goToPreviousLesson}
                                disabled={
                                  allLessons.findIndex(
                                    (lesson) => lesson.id === activeLessonId
                                  ) <= 0
                                }
                                className="rounded-lg border border-white/10 px-4 py-2.5 text-sm text-slate-300 transition hover:border-cyan-400/30 disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                Previous Lesson
                              </button>

                              {selectedLesson.isCompleted ? (
                                <span className="inline-flex items-center gap-2 rounded-lg bg-emerald-500/10 px-4 py-2.5 text-sm font-medium text-emerald-300">
                                  <CheckCircle2 size={17} />
                                  Completed
                                </span>
                              ) : (
                                <button
                                  onClick={() =>
                                    completeLessonMutation.mutate(
                                      selectedLesson.id
                                    )
                                  }
                                  disabled={completeLessonMutation.isPending}
                                  className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-[#06111F] transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                  {completeLessonMutation.isPending ? (
                                    <Loader2 size={17} className="animate-spin" />
                                  ) : (
                                    <CheckCircle2 size={17} />
                                  )}

                                  Mark as Complete
                                </button>
                              )}

                              <button
                                onClick={goToNextLesson}
                                disabled={
                                  allLessons.findIndex(
                                    (lesson) => lesson.id === activeLessonId
                                  ) >= allLessons.length - 1
                                }
                                className="rounded-lg border border-white/10 px-4 py-2.5 text-sm text-slate-300 transition hover:border-cyan-400/30 disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                Next Lesson
                              </button>
                            </div>

                            {completeLessonMutation.isError && (
                              <p className="mt-3 text-sm text-red-400">
                                Unable to update lesson progress. Please try again.
                              </p>
                            )}

                            {completeLessonMutation.isSuccess && (
                              <p className="mt-3 text-sm text-emerald-400">
                                Lesson progress updated successfully.
                              </p>
                            )}
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="rounded-2xl border border-white/10 bg-[#101A2B] p-10 text-center">
                        <BookOpen className="mx-auto mb-3 text-slate-500" size={36} />
                        <h3 className="font-semibold">No lessons available</h3>
                        <p className="mt-2 text-sm text-slate-400">
                          This course does not have any lessons yet.
                        </p>
                      </div>
                    )}
                  </section>

                  {/* MODULES SIDEBAR */}
                  <aside className="h-fit rounded-2xl border border-white/10 bg-[#101A2B]">
                    <div className="border-b border-white/10 p-5">
                      <h2 className="font-semibold">Course Content</h2>
                      <p className="mt-1 text-xs text-slate-400">
                        {modules.length} modules · {totalLessons} lessons
                      </p>
                    </div>

                    <div className="max-h-[750px] space-y-3 overflow-y-auto p-3">
                      {modules.map((module, moduleIndex) => {
                        const expanded = expandedModules.includes(module.id);

                        const moduleCompleted = module.lessons.filter(
                          (lesson) => lesson.isCompleted
                        ).length;

                        return (
                          <div
                            key={module.id}
                            className="overflow-hidden rounded-xl border border-white/10 bg-[#0B1423]"
                          >
                            <button
                              onClick={() => toggleModule(module.id)}
                              className="flex w-full items-center justify-between gap-3 p-4 text-left hover:bg-white/[0.03]"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-medium text-cyan-300">
                                  MODULE {moduleIndex + 1}
                                </p>

                                <h3 className="mt-1 font-semibold text-slate-100">
                                  {module.title}
                                </h3>

                                <p className="mt-1 text-xs text-slate-500">
                                  {moduleCompleted}/{module.lessons.length} lessons completed
                                </p>
                              </div>

                              <span className="shrink-0 text-slate-400">
                                {expanded ? "−" : "+"}
                              </span>
                            </button>

                            {expanded && (
                              <div className="border-t border-white/10 p-2">
                                {[...module.lessons]
                                  .sort(
                                    (a, b) =>
                                      a.sequenceNumber - b.sequenceNumber
                                  )
                                  .map((lesson) => {
                                    const active =
                                      lesson.id === activeLessonId;

                                    const LessonIcon = getLessonIcon(
                                      lesson.lessonType
                                    );

                                    return (
                                      <button
                                        key={lesson.id}
                                        onClick={() => selectLesson(lesson)}
                                        className={`mb-1 flex w-full items-center gap-3 rounded-lg p-3 text-left transition ${
                                          active
                                            ? "border border-cyan-400/20 bg-cyan-400/10"
                                            : "hover:bg-white/[0.04]"
                                        }`}
                                      >
                                        <span className="shrink-0">
                                          {lesson.isCompleted ? (
                                            <CheckCircle2
                                              size={18}
                                              className="text-emerald-400"
                                            />
                                          ) : (
                                            <Circle
                                              size={18}
                                              className="text-slate-500"
                                            />
                                          )}
                                        </span>

                                        <span className="min-w-0 flex-1">
                                          <span
                                            className={`block truncate text-sm ${
                                              active
                                                ? "font-semibold text-cyan-300"
                                                : "text-slate-300"
                                            }`}
                                          >
                                            {lesson.title}
                                          </span>

                                          <span className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                                            <LessonIcon size={13} />
                                            {lesson.lessonType}
                                            <span>·</span>
                                            {lesson.duration} min
                                          </span>
                                        </span>
                                      </button>
                                    );
                                  })}

                                {module.lessons.length === 0 && (
                                  <p className="p-3 text-xs text-slate-500">
                                    No lessons in this module.
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </aside>
                </div>

                {/* FOOTER */}
                <div className="border-t border-white/10 pt-5 text-xs text-slate-500">
                  College ERP · Student Learning Portal
                </div>
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
