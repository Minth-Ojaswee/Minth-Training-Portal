"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import MicrosoftProfile from "./components/microsoft-profile";

import {
  Award,
  Bell,
  BookOpen,
  CalendarDays,
  ChevronRight,
  Clock3,
  LayoutDashboard,
  Library,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  Upload,
  UsersRound,
  Video,
} from "lucide-react";

const navItems = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard },
  { label: "My Learning", href: "/my-learning", icon: BookOpen },
  { label: "Course Library", href: "/course-library", icon: Library },
  { label: "Team", href: "/team", icon: UsersRound },
  { label: "Certificates", href: "/certificates", icon: Award },
];

type Course = {
  id: string;
  title: string;
  category: string;
  description: string;
  duration: string;
  accent: string;
};

type UploadedVideo = {
  name: string;
  size: number;
  courseId?: string;
  lessonId?: number;
};

type Lesson = {
  id: number;
  title: string;
  video_id: string | null;
};

type ExamQuestion = {
  question: string;
  options: string[];
  answer: number;
};

export default function TrainingDashboard() {
  const activeNav = "Dashboard";
  const [videoFiles, setVideoFiles] = useState<File[]>([]);
  const [uploadedVideos, setUploadedVideos] = useState<UploadedVideo[]>([]);
  const [uploadStatus, setUploadStatus] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [courses, setCourses] = useState<Course[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [targetCourseId, setTargetCourseId] = useState("__new__");
  const [targetLessonId, setTargetLessonId] = useState("");
  const [courseTitle, setCourseTitle] = useState("");
  const [courseCategory, setCourseCategory] = useState("General");
  const [courseDescription, setCourseDescription] = useState("");
  const [courseMinutes, setCourseMinutes] = useState("");
  const [lessonTitle, setLessonTitle] = useState("");
  const [examQuestion, setExamQuestion] = useState("");
  const [examOptions, setExamOptions] = useState(["", "", ""]);
  const [examAnswer, setExamAnswer] = useState(0);
  const [examStatus, setExamStatus] = useState("");
  const [editingQuestionIndex, setEditingQuestionIndex] = useState<number | null>(null);
  const [courseProgress, setCourseProgress] = useState<Record<string, { videoComplete: boolean; quizComplete: boolean }>>({});
  const [courseError, setCourseError] = useState("");
  const [isLoadingCourses, setIsLoadingCourses] = useState(true);

useEffect(() => {
  const controller = new AbortController();

  async function loadCourses() {
    try {
      const response = await fetch("/api/course-library", {
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error("Could not load courses");
      }

      const data: { courses: Course[] } = await response.json();
      setCourses(data.courses);
    } catch {
      if (!controller.signal.aborted) {
        setCourseError("Could not load courses. Refresh to try again.");
      }
    } finally {
      if (!controller.signal.aborted) setIsLoadingCourses(false);
    }
  }

  void loadCourses();
  return () => controller.abort();
}, []);

useEffect(() => {
  if (!targetCourseId || targetCourseId === "__new__") return;

  async function loadLessons() {
    try {
      const response = await fetch(`/api/lessons?courseId=${encodeURIComponent(targetCourseId)}`);
      if (!response.ok) throw new Error("Could not list lessons");
      const data: { lessons: Lesson[] } = await response.json();
      setLessons(data.lessons);
      setTargetLessonId((current) =>
        data.lessons.some((lesson) => String(lesson.id) === current)
          ? current
          : data.lessons.length > 0
            ? String(data.lessons[0].id)
            : ""
      );
      if (data.lessons.length > 0) {
        const selected = data.lessons.find((lesson: Lesson) => String(lesson.id) === targetLessonId);
        setLessonTitle(selected?.title || data.lessons[0].title);
      } else {
        setLessonTitle("");
      }
    } catch {
      setLessons([]);
      setTargetLessonId("");
      setUploadStatus("Could not load course lessons.");
    }
  }

  void loadLessons();
}, [targetCourseId, targetLessonId]);

useEffect(() => {
  async function loadUploadedVideos() {
    try {
      const response = await fetch("/api/videos");
      if (!response.ok) throw new Error("Could not list videos");
      const data: { videos: UploadedVideo[] } = await response.json();
      setUploadedVideos(data.videos);
    } catch {
      setUploadStatus("Could not load uploaded videos.");
    }
  }

  void loadUploadedVideos();
}, []);

useEffect(() => {
  const loadProgress = () => {
    try {
      setCourseProgress(JSON.parse(localStorage.getItem("course-progress") || "{}"));
    } catch {
      setCourseProgress({});
    }
  };

  loadProgress();
  window.addEventListener("course-progress-updated", loadProgress);
  window.addEventListener("storage", loadProgress);

  return () => {
    window.removeEventListener("course-progress-updated", loadProgress);
    window.removeEventListener("storage", loadProgress);
  };
}, []);

  const startedCourses = courses.filter((course) => {
    const progress = courseProgress[course.id];
    return progress?.videoComplete || progress?.quizComplete;
  });
  const completedCourses = courses.filter((course) => courseProgress[course.id]?.quizComplete);
  const inProgressCourses = startedCourses.filter((course) => !courseProgress[course.id]?.quizComplete);

  const learningMinutes = startedCourses.reduce((total, course) => {
    const minutes = Number(course.duration.match(/\d+/)?.[0] || 0);
    const progress = courseProgress[course.id];
    const percentage = progress?.quizComplete ? 1 : progress?.videoComplete ? 0.5 : 0;
    return total + minutes * percentage;
  }, 0);

  const learningTime = learningMinutes >= 60
    ? `${(learningMinutes / 60).toFixed(1)}h`
    : `${learningMinutes}m`;
  const completionPercentage = courses.length
    ? Math.round((completedCourses.length / courses.length) * 100)
    : 0;
  const nextCourse = courses.find((course) => !courseProgress[course.id]?.quizComplete);
  const remainingCourses = courses.filter((course) => !courseProgress[course.id]?.quizComplete).length;
  const visibleUploadedVideos = targetCourseId === "__new__"
    ? []
    : uploadedVideos.filter((video) =>
        video.courseId === targetCourseId
        && (!targetLessonId || video.lessonId === Number(targetLessonId))
      );

  const saveLessonChanges = async () => {
    if (targetCourseId === "__new__" || !targetLessonId || targetLessonId === "__new_lesson__") return;
    if (!lessonTitle.trim()) {
      setUploadStatus("Enter a lesson title.");
      return;
    }

    try {
      const response = await fetch("/api/lessons", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId: targetCourseId, lessonId: Number(targetLessonId), title: lessonTitle.trim() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not update lesson");

      setLessons((current) => current.map((lesson) =>
        String(lesson.id) === targetLessonId ? { ...lesson, title: data.title } : lesson
      ));
      setUploadStatus("Lesson updated.");
    } catch (error) {
      setUploadStatus(error instanceof Error ? error.message : "Could not update lesson.");
    }
  };

  const saveNewCourse = async () => {
    if (!courseTitle.trim()) {
      setUploadStatus("Enter a course title.");
      return;
    }
    if (!lessonTitle.trim()) {
      setUploadStatus("Enter a lesson title.");
      return;
    }
    if (!Number.isFinite(Number(courseMinutes)) || Number(courseMinutes) <= 0) {
      setUploadStatus("Duration must be greater than 0 minutes.");
      return;
    }

    try {
      const response = await fetch("/api/course-library", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: courseTitle.trim(),
          category: courseCategory.trim(),
          description: courseDescription.trim(),
          minutes: Number(courseMinutes || 30),
          lessonTitle: lessonTitle.trim(),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not create course");

      setCourses((current) => [
        ...current,
        {
          id: data.courseId,
          title: data.title,
          category: data.category,
          description: data.description,
          duration: `${data.minutes} min`,
          accent: "amber",
        },
      ]);
      setTargetCourseId(data.courseId);
      setTargetLessonId(String(data.lessonId));
      setLessons([{ id: data.lessonId, title: lessonTitle.trim(), video_id: null }]);
      setUploadStatus("Course and lesson saved.");
    } catch (error) {
      setUploadStatus(error instanceof Error ? error.message : "Could not save course.");
    }
  };

  const deleteCourse = async () => {
    if (!targetCourseId || targetCourseId === "__new__") return;
    const course = courses.find((item) => item.id === targetCourseId);
    if (!window.confirm(`Delete "${course?.title || targetCourseId}" and all of its lessons?`)) return;

    try {
      const response = await fetch("/api/course-library", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: targetCourseId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not delete course");

      setCourses((current) => current.filter((item) => item.id !== targetCourseId));
      setTargetCourseId("__new__");
      setTargetLessonId("");
      setLessons([]);
      setCourseTitle("");
      setLessonTitle("");
      setUploadStatus("Course deleted.");
    } catch (error) {
      setUploadStatus(error instanceof Error ? error.message : "Could not delete course.");
    }
  };

  const deleteLesson = async () => {
    if (!targetCourseId || targetCourseId === "__new__" || !targetLessonId || targetLessonId === "__new_lesson__") return;
    if (!window.confirm(`Delete lesson "${lessonTitle}"?`)) return;

    try {
      const response = await fetch("/api/lessons", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId: targetCourseId, lessonId: Number(targetLessonId) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not delete lesson");

      setLessons((current) => current.filter((lesson) => String(lesson.id) !== targetLessonId));
      setTargetLessonId("");
      setLessonTitle("");
      setUploadStatus("Lesson deleted.");
    } catch (error) {
      setUploadStatus(error instanceof Error ? error.message : "Could not delete lesson.");
    }
  };

  const saveCourseChanges = async () => {
    if (!targetCourseId || targetCourseId === "__new__") return;
    if (!courseTitle.trim()) {
      setUploadStatus("Enter a course title.");
      return;
    }
    if (!Number.isFinite(Number(courseMinutes)) || Number(courseMinutes) <= 0) {
      setUploadStatus("Duration must be greater than 0 minutes.");
      return;
    }

    try {
      const response = await fetch("/api/course-library", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: targetCourseId,
          title: courseTitle.trim(),
          category: courseCategory.trim(),
          description: courseDescription.trim(),
          minutes: Number(courseMinutes || 30),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not update course");

      setCourses((current) => current.map((course) =>
        course.id === targetCourseId
          ? { ...course, title: data.title, category: data.category, description: data.description, duration: `${data.minutes} min` }
          : course
      ).sort((a, b) => a.title.localeCompare(b.title)));
      setUploadStatus("Course updated.");
    } catch (error) {
      setUploadStatus(error instanceof Error ? error.message : "Could not update course.");
    }
  };

  const addVideoFiles = async (files: FileList | File[]) => {
    const selectedVideos = Array.from(files).filter((file) => file.type.startsWith("video/"));
    if (selectedVideos.length === 0) {
      setUploadStatus("Please select valid video files.");
      return;
    }
    if (targetCourseId === "__new__") {
      if (!courseTitle.trim()) {
        setUploadStatus("Enter a course title before uploading.");
        return;
      }
      if (!lessonTitle.trim()) {
        setUploadStatus("Enter a lesson title before uploading.");
        return;
      }
    } else if (!targetCourseId) {
      setUploadStatus("Choose a course before uploading.");
      return;
    } else if (targetLessonId === "__new_lesson__") {
      if (!lessonTitle.trim()) {
        setUploadStatus("Enter a lesson title before uploading.");
        return;
      }
    } else if (!targetLessonId) {
      setUploadStatus("Choose a lesson before uploading.");
      return;
    }

    setVideoFiles(selectedVideos);
    setUploadStatus("Uploading...");
    setIsUploading(true);

    try {
      let courseId = targetCourseId;
      let lessonId = targetLessonId;

      if (targetCourseId === "__new__") {
        const courseResponse = await fetch("/api/course-library", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: courseTitle.trim(),
            category: courseCategory.trim(),
            description: courseDescription.trim(),
            minutes: Number(courseMinutes || 0),
            lessonTitle: lessonTitle.trim(),
          }),
        });
        const courseData = await courseResponse.json();
        if (!courseResponse.ok) throw new Error(courseData.error || "Could not create course");

        courseId = courseData.courseId;
        lessonId = String(courseData.lessonId);
        setTargetCourseId(courseId);
        setTargetLessonId(lessonId);

        setCourses((current) => [
          ...current,
          { id: courseId, title: courseData.title, category: courseData.category, description: courseData.description, duration: `${courseData.minutes} min`, accent: "amber" },
        ]);
      } else if (lessonId === "__new_lesson__") {
        const lessonResponse = await fetch("/api/lessons", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ courseId, title: lessonTitle.trim() }),
        });
        const lessonData = await lessonResponse.json();
        if (!lessonResponse.ok) throw new Error(lessonData.error || "Could not create lesson");

        lessonId = String(lessonData.lessonId);
        setTargetLessonId(lessonId);
        setLessons((current) => [...current, { id: lessonData.lessonId, title: lessonData.title, video_id: null }]);
      }

      const formData = new FormData();
      selectedVideos.forEach((file) => formData.append("files", file));
      formData.append("courseId", courseId);
      formData.append("lessonId", lessonId);

      const response = await fetch("/api/videos", { method: "POST", body: formData });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not upload videos");

      setUploadedVideos((current) => {
        const uploadedNames = new Set(data.uploaded as string[]);
        const merged = [
          ...current.filter((video) => !uploadedNames.has(video.name)),
          ...selectedVideos
            .filter((file) => uploadedNames.has(file.name))
            .map((file) => ({
              name: file.name,
              size: file.size,
              courseId,
              lessonId: Number(lessonId),
            })), 
        ];
        return merged;
      });
      setVideoFiles([]);
      setUploadStatus(`${data.uploaded.length} video(s) uploaded and attached to the selected lesson.`);
    } catch (error) {
      setUploadStatus(error instanceof Error ? error.message : "Could not upload videos.");
    } finally {
      setIsUploading(false);
    }
  };

  const getExamQuestions = () => {
    try {
      const bank = JSON.parse(localStorage.getItem("exam-questions") || "{}");
      const saved = (bank[targetCourseId]?.[targetLessonId] as ExamQuestion[] | undefined) || [];
      if (saved.length > 0) return saved;

      if (targetCourseId === "lpa") {
        return [
          { question: "What is the primary purpose of a layered process audit?", options: ["Verify that critical process steps are being performed consistently", "Replace the production schedule", "Complete employee performance reviews"], answer: 0 },
          { question: "What should an auditor review before beginning an audit?", options: ["The approved checklist and the process to be observed", "Only the final product inspection record", "The previous shift's employee attendance"], answer: 0 },
          { question: "How should audit findings be documented?", options: ["By recording only findings that are already corrected", "By recording the actual observation, location, and required follow-up", "By discussing them verbally without a written record"], answer: 1 },
          { question: "What should happen after a process deviation is identified?", options: ["Ignore it until the next scheduled audit", "Assign containment and corrective follow-up", "Change the checklist to remove the requirement"], answer: 1 },
          { question: "Who should conduct follow-up on audit findings?", options: ["The assigned responsible owner with management verification", "Only the original auditor", "No one unless the defect occurs twice"], answer: 0 },
        ];
      }

      return [];
    } catch {
      return [];
    }
  };

  const saveExamQuestion = () => {
    if (!targetCourseId || !targetLessonId) {
      setExamStatus("Choose a course and lesson first.");
      return;
    }

    const cleanOptions = examOptions.map((option) => option.trim());
    if (!examQuestion.trim() || cleanOptions.some((option) => !option)) {
      setExamStatus("Enter a question and all three answers.");
      return;
    }

    try {
      const bank = JSON.parse(localStorage.getItem("exam-questions") || "{}");
      const courseQuestions = bank[targetCourseId] || {};
      const lessonQuestions = (courseQuestions[targetLessonId] as ExamQuestion[] | undefined)
        || (targetCourseId === "lpa" ? getExamQuestions() : []);

      if (editingQuestionIndex !== null) {
        courseQuestions[targetLessonId] = lessonQuestions.map((question: ExamQuestion, index: number) =>
          index === editingQuestionIndex
            ? { question: examQuestion.trim(), options: cleanOptions, answer: examAnswer }
            : question
        );
      } else {
        courseQuestions[targetLessonId] = [
          ...lessonQuestions,
          { question: examQuestion.trim(), options: cleanOptions, answer: examAnswer },
        ];
      }
      bank[targetCourseId] = courseQuestions;
      localStorage.setItem("exam-questions", JSON.stringify(bank));
      window.dispatchEvent(new Event("exam-questions-updated"));

      setExamQuestion("");
      setExamOptions(["", "", ""]);
      setExamAnswer(0);
      setEditingQuestionIndex(null);
      setExamStatus(editingQuestionIndex !== null ? "Exam question updated." : "Exam question saved.");
    } catch {
      setExamStatus("Could not save the exam question.");
    }
  };

  const cancelExamEdit = () => {
    setEditingQuestionIndex(null);
    setExamQuestion("");
    setExamOptions(["", "", ""]);
    setExamAnswer(0);
    setExamStatus("Editing canceled.");
  };

  const editExamQuestion = (index: number) => {
    const question = getExamQuestions()[index];
    if (!question) return;
    setEditingQuestionIndex(index);
    setExamQuestion(question.question);
    setExamOptions(question.options);
    setExamAnswer(question.answer);
    setExamStatus(`Editing question ${index + 1}.`);
  };

  const deleteExamQuestion = (index: number) => {
    if (!window.confirm("Delete this exam question?")) return;

    try {
      const bank = JSON.parse(localStorage.getItem("exam-questions") || "{}");
      const courseQuestions = bank[targetCourseId] || {};
      const lessonQuestions = (courseQuestions[targetLessonId] as ExamQuestion[] | undefined)
        || (targetCourseId === "lpa" ? getExamQuestions() : []);
      courseQuestions[targetLessonId] = lessonQuestions.filter((_: ExamQuestion, questionIndex: number) => questionIndex !== index);
      bank[targetCourseId] = courseQuestions;
      localStorage.setItem("exam-questions", JSON.stringify(bank));
      window.dispatchEvent(new Event("exam-questions-updated"));

      if (editingQuestionIndex === index) {
        setEditingQuestionIndex(null);
        setExamQuestion("");
        setExamOptions(["", "", ""]);
        setExamAnswer(0);
      }
      setExamStatus("Exam question deleted.");
    } catch {
      setExamStatus("Could not delete exam question.");
    }
  };

  const removeUploadedVideo = async (name: string) => {
    if (!window.confirm(`Remove ${name}? This will detach it from MySQL lessons.`)) return;

    setUploadStatus("Removing...");
    setIsUploading(true);
    try {
      const response = await fetch("/api/videos", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (!response.ok) throw new Error("Could not remove video");

      setUploadedVideos((current) => current.filter((video) => video.name !== name));
      setUploadStatus("Video removed.");
    } catch {
      setUploadStatus("Could not remove video.");
    } finally {
      setIsUploading(false);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <main className="portal-shell">
      <aside className="sidebar">
        <div className="brand" aria-label="Minth Training Portal">
          <div className="brand-mark"><span>MINTH</span></div>
          <div className="brand-copy">
            <strong>TRAINING</strong>
            <span>PORTAL</span>
          </div>
        </div>

        <nav className="main-nav" aria-label="Main navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const selected = activeNav === item.label;
            return (
              <Link
                key={item.label}
                className={`nav-item ${selected ? "selected" : ""}`}
                href={item.href}
              >
                <Icon size={18} strokeWidth={1.8} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <button className="nav-item" type="button">
            <Settings size={18} strokeWidth={1.8} />
            <span>Settings</span>
          </button>
          <MicrosoftProfile variant="sidebar" />
        </div>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div className="mobile-brand">MINTH <span>TRAINING</span></div>
          <label className="search-box">
            <Search size={17} />
            <input aria-label="Search training" placeholder="Search training" />
          </label>
          <div className="topbar-actions">
            <button className="icon-button" aria-label="Notifications" type="button">
              <Bell size={19} />
              <span className="notification-dot" />
            </button>
            <MicrosoftProfile variant="topbar" />
          </div>
        </header>

        <div className="content">
          <div className="welcome-row">
            <div>
              <p className="eyebrow">FRIDAY, DECEMBER 11</p>
              <h1>Good morning, Jordan</h1>
              <p className="subtitle">Keep your skills sharp and your training on track.</p>
            </div>
            <Link className="primary-button" href="/course-library">
              Browse courses <ChevronRight size={17} />
            </Link>
          </div>

          <section className="metrics-grid" aria-label="Training summary">
            <article className="metric-card">
              <div className="metric-icon red"><BookOpen size={20} /></div>
              <div>
                <span>In progress</span>
                <strong>{inProgressCourses.length}</strong>
              </div>
            </article>
            <article className="metric-card">
              <div className="metric-icon amber"><Clock3 size={20} /></div>
              <div>
                <span>Learning time</span>
                <strong>{learningTime}</strong>
              </div>
            </article>
            <article className="metric-card">
              <div className="metric-icon charcoal"><Award size={20} /></div>
              <div>
                <span>Certificates</span>
                <strong>{completedCourses.length}</strong>
              </div>
            </article>
            <article className="metric-card">
              <div className="metric-icon green"><ShieldCheck size={20} /></div>
              <div>
                <span>Completion</span>
                <strong>{completionPercentage}%</strong>
              </div>
            </article>
          </section>

          <section className="section-block upload-section" aria-labelledby="upload-heading">
            <div className="section-heading">
              <div>
                <p className="eyebrow">TRAINING CONTENT</p>
                <h2 id="upload-heading">Upload videos</h2>
              </div>
              {(visibleUploadedVideos.length > 0 || videoFiles.length > 0) && (
                <span className="file-count">
                  {videoFiles.length > 0 ? `${videoFiles.length} uploading` : `${visibleUploadedVideos.length} file(s)`}
                </span>
              )}
            </div>

            <div className="upload-content">
              <div className="video-upload-left">
                <div className="video-upload-targets">
                <label>
                  <span>Course</span>
                  <select
                    value={targetCourseId}
                    onChange={(event) => {
                      const value = event.target.value;
                      setTargetCourseId(value);
                      if (value === "__new__") {
                        setCourseTitle("");
                        setCourseCategory("General");
                        setCourseDescription("");
                        setCourseMinutes("30");
                        setLessonTitle("");
                        setTargetLessonId("");
                        setLessons([]);
                      } else {
                        const selected = courses.find((course) => course.id === value);
                        if (selected) {
                          setCourseTitle(selected.title);
                          setCourseCategory(selected.category);
                          setCourseDescription(selected.description);
                          setCourseMinutes(String(Number(selected.duration.match(/\d+/)?.[0] || 0)));
                        }
                      }
                    }}
                  >
                    <option value="__new__">Create new course</option>
                    {courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
                  </select>
                </label>
                <label>
                  <span>Lesson</span>
                  <select
                    value={targetLessonId}
                    onChange={(event) => {
                      const value = event.target.value;
                      setTargetLessonId(value);
                      if (value === "__new_lesson__") {
                        setLessonTitle("");
                      } else {
                        const selected = lessons.find((lesson) => String(lesson.id) === value);
                        setLessonTitle(selected?.title || "");
                      }
                    }}
                    disabled={targetCourseId === "__new__"}
                  >
                    {targetCourseId !== "__new__" && <option value="__new_lesson__">Create new lesson</option>}
                    {lessons.map((lesson) => <option key={lesson.id} value={lesson.id}>{lesson.title}</option>)}
                  </select>
                </label>
                </div>

                {(targetCourseId === "__new__" || targetCourseId) && (
                  <div className="course-upload-fields">
                    <label>
                      <span>Course title</span>
                      <input value={courseTitle} onChange={(event) => setCourseTitle(event.target.value)} placeholder="Course title" />
                    </label>
                    <label>
                      <span>Category</span>
                      <input value={courseCategory} onChange={(event) => setCourseCategory(event.target.value)} placeholder="Category" />
                    </label>
                    <label>
                      <span>Duration (minutes)</span>
                      <input type="number" min="0" value={courseMinutes} onChange={(event) => setCourseMinutes(event.target.value)} placeholder="Minutes" />
                    </label>
                    {targetCourseId === "__new__" ? (
                      <label>
                        <span>Lesson title</span>
                        <input value={lessonTitle} onChange={(event) => setLessonTitle(event.target.value)} placeholder="Lesson title" />
                      </label>
                    ) : (
                      <div className="lesson-edit-actions">
                        <label>
                          <span>Lesson title</span>
                          <input value={lessonTitle} onChange={(event) => setLessonTitle(event.target.value)} placeholder="Lesson title" />
                        </label>
                        {targetLessonId !== "__new_lesson__" && (
                          <button type="button" className="primary-button course-save-button" onClick={saveLessonChanges}>Save lesson</button>
                        )}
                        <button type="button" className="primary-button course-save-button" onClick={saveCourseChanges}>Save course</button>
                        {targetLessonId !== "__new_lesson__" && (
                          <button type="button" className="danger-button" onClick={deleteLesson}>Delete lesson</button>
                        )}
                        <button type="button" className="danger-button" onClick={deleteCourse}>Delete course</button>
                      </div>
                    )}
                    <label className="course-description-field">
                      <span>Description</span>
                      <textarea value={courseDescription} onChange={(event) => setCourseDescription(event.target.value)} placeholder="Course description" />
                    </label>
                    {targetCourseId === "__new__" && (
                      <button type="button" className="primary-button course-save-button new-course-save-button" onClick={saveNewCourse}>
                        Save new course & lesson
                      </button>
                    )}
                  </div>
                )}

                <label
                  className="upload-dropzone"
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  addVideoFiles(event.dataTransfer.files);
                }}
              >
                <input
                  type="file"
                  accept="video/*"
                  multiple
                  onChange={(event) => {
                    if (event.target.files) addVideoFiles(event.target.files);
                    event.target.value = "";
                  }}
                />
                <div className="upload-icon"><Upload size={21} /></div>
                <div>
                  <strong>Drop training videos here</strong>
                  <span>or click to browse</span>
                </div>
                </label>
              </div>

              <div className="upload-list">
                {uploadStatus && <p className="upload-status">{uploadStatus}</p>}
                {visibleUploadedVideos.length === 0 && videoFiles.length === 0 ? (
                  <div className="empty-upload">
                    <Video size={20} />
                    <span>No videos uploaded</span>
                  </div>
                ) : (
                  (videoFiles.length > 0
                    ? videoFiles.map((file) => ({ name: file.name, size: file.size }))
                    : visibleUploadedVideos
                  ).map((video) => (
                    <div className="upload-file" key={`${video.name}-${video.size}`}>
                      <div className="file-icon"><Video size={18} /></div>
                      <div className="file-details">
                        <strong>{video.name}</strong>
                        <span>{formatFileSize(video.size)}</span>
                      </div>
                      {videoFiles.length === 0 && (
                        <button
                          type="button"
                          className="remove-file"
                          aria-label={`Remove ${video.name}`}
                          disabled={isUploading}
                          onClick={() => removeUploadedVideo(video.name)}
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            {targetLessonId && (
              <div className="exam-builder">
                <div className="exam-builder-heading">
                  <div>
                    <p className="eyebrow">LESSON ASSESSMENT</p>
                    <h3>{editingQuestionIndex !== null ? `Edit question ${editingQuestionIndex + 1}` : "Add exam question"}</h3>
                  </div>
                  <span>{getExamQuestions().length} saved</span>
                </div>
                <div className="exam-builder-fields">
                  <label>
                    <span>Question</span>
                    <input
                      value={examQuestion}
                      onChange={(event) => setExamQuestion(event.target.value)}
                      placeholder="Enter the exam question"
                    />
                  </label>
                  {examOptions.map((option, index) => (
                    <label key={index}>
                      <span>Answer {index + 1}</span>
                      <input
                        value={option}
                        onChange={(event) => setExamOptions((current) =>
                          current.map((value, optionIndex) => optionIndex === index ? event.target.value : value)
                        )}
                        placeholder={`Enter answer ${index + 1}`}
                      />
                    </label>
                  ))}
                  <fieldset className="exam-correct-answer">
                    <legend>Correct answer</legend>
                    <div>
                      {examOptions.map((option, index) => (
                        <label key={index}>
                          <input
                            type="radio"
                            name="exam-correct-answer"
                            checked={examAnswer === index}
                            onChange={() => setExamAnswer(index)}
                          />
                          <span>Answer {index + 1}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <div className="exam-builder-actions">
                    <button type="button" className="primary-button exam-save-button" onClick={saveExamQuestion}>
                      {editingQuestionIndex !== null ? "Update question" : "Save question"}
                    </button>
                    {editingQuestionIndex !== null && (
                      <button type="button" className="danger-button" onClick={cancelExamEdit}>Cancel edit</button>
                    )}
                  </div>
                </div>

                {getExamQuestions().length > 0 && (
                  <div className="saved-questions">
                    {getExamQuestions().map((question, index) => (
                      <div className={`saved-question-row${editingQuestionIndex === index ? " active" : ""}`} key={`${question.question}-${index}`}>
                        <div className="saved-question-copy">
                          <strong>{index + 1}. {question.question}</strong>
                          <span>Correct: {question.options[question.answer]}</span>
                        </div>
                        <div>
                          <button type="button" onClick={() => editExamQuestion(index)}>Edit</button>
                          <button type="button" onClick={() => deleteExamQuestion(index)}>Delete</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {examStatus && <p className="exam-status">{examStatus}</p>}
              </div>
            )}
          </section>

          <div className="dashboard-grid">
            <section className="section-block courses-section">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">CONTINUE LEARNING</p>
                  <h2>Your courses</h2>
                </div>
                <Link className="text-button" href="/my-learning">View all <ChevronRight size={15} /></Link>
              </div>

              <div className="course-list">
                {isLoadingCourses && <p className="course-error">Loading courses...</p>}
                {courses.map((course) => (
                  <article className="course-row" key={course.id}>
                    <div className={`course-thumbnail ${course.accent}`}>
                      {course.accent === "red" ? <ShieldCheck size={24} /> : course.accent === "amber" ? <Award size={24} /> : <BookOpen size={24} />}
                    </div>
                    <div className="course-info">
                      <div className="course-meta">
                        <span>{course.category}</span>
                        <span>{course.duration}</span>
                      </div>
                      <h3>{course.title}</h3>
                      <p className="course-card-description">{course.description}</p>
                    </div>
                    <Link className="continue-button" href={`/courses/${course.id}`} aria-label={`Continue ${course.title}`}>
                      <ChevronRight size={18} />
                    </Link>
                  </article>
                ))}
                {courseError && <p className="course-error">{courseError}</p>}
              </div>
            </section>

            <aside className="section-block schedule-section">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">NEXT UP</p>
                  <h2>Schedule</h2>
                </div>
                <CalendarDays size={19} className="muted-icon" />
              </div>

              {nextCourse ? (
                <div className="schedule-card">
                  <div className="date-block">
                    <span>{nextCourse.category}</span>
                    <strong>{nextCourse.duration.replace(" min", "")}</strong>
                  </div>
                  <div className="event-info">
                    <span className="live-label">NEXT COURSE</span>
                    <h3>{nextCourse.title}</h3>
                    <p>{nextCourse.duration}</p>
                    <p>{courseProgress[nextCourse.id]?.videoComplete ? "Quiz stage" : "Video stage"}</p>
                  </div>
                </div>
              ) : (
                <div className="schedule-card">
                  <div className="event-info">
                    <span className="live-label">{isLoadingCourses ? "LOADING" : courses.length === 0 ? "COURSE CATALOG" : "ALL COMPLETE"}</span>
                    <h3>{isLoadingCourses ? "Loading courses..." : courses.length === 0 ? "No courses available" : "No upcoming courses"}</h3>
                  </div>
                </div>
              )}

              <button className="calendar-button" type="button">
                <CalendarDays size={16} /> Course schedule
              </button>

              <div className="deadline-note">
                <div className="deadline-icon"><Clock3 size={17} /></div>
                <div>
                  <strong>{remainingCourses} {remainingCourses === 1 ? "assignment" : "assignments"}</strong>
                  <span>{completedCourses.length} completed</span>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </main>
  );
}