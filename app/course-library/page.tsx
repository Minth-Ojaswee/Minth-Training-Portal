"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BookOpen, ChevronRight, Clock3, LayoutDashboard, Library, Search } from "lucide-react";

type Course = {
  id: string;
  title: string;
  category: string;
  description: string;
  duration: string;
  accent: string;
};

export default function CourseLibraryPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);

useEffect(() => {
  const controller = new AbortController();

  async function loadCourses() {
    try {
      const response = await fetch("/api/course-library", {
        signal: controller.signal,
      });
      if (!response.ok) throw new Error("Could not load courses");
      const data: { courses: Course[] } = await response.json();
      setCourses(data.courses);
    } catch {
      if (!controller.signal.aborted) setCourses([]);
    } finally {
      if (!controller.signal.aborted) setIsLoading(false);
    }
  }

  void loadCourses();
  return () => controller.abort();
}, []);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const categories = ["All", ...new Set(courses.map((course) => course.category))];
  const filteredCourses = courses.filter((course) => {
    const matchesQuery = `${course.title} ${course.category} ${course.description}`.toLowerCase().includes(query.toLowerCase());
    return matchesQuery && (category === "All" || course.category === category);
  });

  return (
    <main className="portal-shell">
      <aside className="sidebar">
        <Link className="brand" href="/" aria-label="Minth Training Portal">
          <div className="brand-mark"><span>MINTH</span></div>
          <div className="brand-copy"><strong>TRAINING</strong><span>PORTAL</span></div>
        </Link>
        <nav className="main-nav" aria-label="Main navigation">
          <Link className="nav-item" href="/"><LayoutDashboard size={18} /><span>Dashboard</span></Link>
          <Link className="nav-item" href="/my-learning"><BookOpen size={18} /><span>My Learning</span></Link>
          <Link className="nav-item selected" href="/course-library"><Library size={18} /><span>Course Library</span></Link>
        </nav>
      </aside>

      <section className="workspace">
        <header className="topbar"><div className="mobile-brand">MINTH <span>TRAINING</span></div></header>
        <div className="content">
          <div className="welcome-row"><div><p className="eyebrow">OPTIONAL TRAINING</p><h1>Course Library</h1><p className="subtitle">Explore courses to build your skills and earn certificates.</p></div></div>

          <div className="library-toolbar">
            <label className="library-search"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search courses" aria-label="Search courses" /></label>
            <div className="category-filter" aria-label="Filter by category">
              {categories.map((item) => <button type="button" key={item} className={category === item ? "active" : ""} onClick={() => setCategory(item)}>{item}</button>)}
            </div>
          </div>

          <section className="library-grid" aria-label="Available courses">
            {filteredCourses.map((course) => (
              <article className="library-card" key={course.id}>
                <div className={`library-cover ${course.accent}`}><BookOpen size={28} /></div>
                <div className="library-card-body">
                  <div className="course-meta"><span>{course.category}</span><span><Clock3 size={12} /> {course.duration}</span></div>
                  <h2>{course.title}</h2>
                  <p>{course.description}</p>
                  <Link className="library-link" href={`/courses/${course.id}`}>View course <ChevronRight size={16} /></Link>
                </div>
              </article>
            ))}
          </section>
          {isLoading && <div className="no-results"><Search size={20} /><strong>Loading courses...</strong></div>}
          {!isLoading && filteredCourses.length === 0 && <div className="no-results"><Search size={20} /><strong>No courses found</strong><span>Try another search or category.</span></div>}
        </div>
      </section>
    </main>
  );
}
