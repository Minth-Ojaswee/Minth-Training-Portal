"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Award, BookOpen, ChevronRight, LayoutDashboard, Library } from "lucide-react";

type Course = {
  id: string;
  title: string;
  category: string;
  description: string;
  duration: string;
  accent: string;
};

type CourseProgress = Record<string, { videoComplete: boolean; quizComplete: boolean }>;

export default function MyLearningPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [courseProgress, setCourseProgress] = useState<CourseProgress>({});
  const [loadError, setLoadError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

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

  useEffect(() => {
    const controller = new AbortController();

    async function loadCourses() {
      try {
        const response = await fetch("/api/course-library", { signal: controller.signal });
        if (!response.ok) throw new Error("Could not load courses");
        const data: { courses: Course[] } = await response.json();
        setCourses(data.courses);
      } catch {
        if (!controller.signal.aborted) setLoadError("Could not load courses.");
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }

    void loadCourses();
    return () => controller.abort();
  }, []);

  const getProgress = (courseId: string) => {
    const progress = courseProgress[courseId];
    if (progress?.quizComplete) return 100;
    if (progress?.videoComplete) return 50;
    return 0;
  };

  const inProgress = courses.filter((course) => {
    const progress = getProgress(course.id);
    return progress > 0 && progress < 100;
  }).length;
  const completed = courses.filter((course) => getProgress(course.id) === 100).length;

  return (
    <main className="portal-shell">
      <aside className="sidebar">
        <Link className="brand" href="/" aria-label="Minth Training Portal">
          <div className="brand-mark"><span>MINTH</span></div>
          <div className="brand-copy"><strong>TRAINING</strong><span>PORTAL</span></div>
        </Link>
        <nav className="main-nav" aria-label="Main navigation">
          <Link className="nav-item" href="/"><LayoutDashboard size={18} /><span>Dashboard</span></Link>
          <Link className="nav-item selected" href="/my-learning"><BookOpen size={18} /><span>My Learning</span></Link>
          <Link className="nav-item" href="/course-library"><Library size={18} /><span>Course Library</span></Link>
        </nav>
      </aside>

      <section className="workspace">
        <header className="topbar"><div className="mobile-brand">MINTH <span>TRAINING</span></div></header>
        <div className="content">
          <div className="welcome-row">
            <div><p className="eyebrow">EMPLOYEE ASSIGNMENTS</p><h1>My Learning</h1><p className="subtitle">Stay on top of required training and upcoming deadlines.</p></div>
            <Link className="primary-button" href="/course-library">Browse library <ChevronRight size={17} /></Link>
          </div>

          <section className="metrics-grid" aria-label="Learning summary">
            <article className="metric-card"><div className="metric-icon red"><BookOpen size={20} /></div><div><span>Assigned</span><strong>{courses.length}</strong></div></article>
            <article className="metric-card"><div className="metric-icon amber"><BookOpen size={20} /></div><div><span>In progress</span><strong>{inProgress}</strong></div></article>
            <article className="metric-card"><div className="metric-icon charcoal"><Award size={20} /></div><div><span>Completed</span><strong>{completed}</strong></div></article>
          </section>

          <section className="section-block learning-section">
            <div className="section-heading"><div><p className="eyebrow">REQUIRED TRAINING</p><h2>Current assignments</h2></div></div>
            <div className="assignment-list">
              {courses.map((course) => {
                const progress = getProgress(course.id);
                const status = progress === 100 ? "Completed" : progress === 50 ? "In progress" : "Not started";

                return (
                  <article className="assignment-row" key={course.id}>
                    <div className={`course-thumbnail ${course.accent}`}><BookOpen size={24} /></div>
                    <div className="assignment-info">
                      <div className="course-meta"><span>{course.category}</span><span>{course.duration}</span></div>
                      <h3>{course.title}</h3>
                      <div className="progress-line"><div className="progress-track"><span style={{ width: `${progress}%` }} /></div><strong>{progress}%</strong></div>
                    </div>
                    <Link className="primary-button assignment-button" href={`/courses/${course.id}`}>
                      {status === "Completed" ? "Review" : status === "In progress" ? "Continue" : "Start"} <ChevronRight size={16} />
                    </Link>
                  </article>
                );
              })}
              {isLoading && courses.length === 0 && !loadError && <p>Loading assignments...</p>}
              {loadError && <p>{loadError}</p>}
            </div>
          </section>
        </div>
      </section>
    </main>
  );
}
