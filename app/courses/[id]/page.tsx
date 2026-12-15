import Link from "next/link";
import { ArrowLeft, Award, BookOpen } from "lucide-react";
import { notFound } from "next/navigation";
import type { RowDataPacket } from "mysql2/promise";
import { pool } from "../../lib/mysql";
import CourseContent from "./course-content";

interface CourseRow extends RowDataPacket {
  id: string;
  title: string;
  category: string;
  description: string;
  minutes: number;
}

export const instant = false;

interface LessonRow extends RowDataPacket {
  id: number;
  title: string;
  content: string | null;
  video_id: string | null;
}

export default async function CoursePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [courseRows] = await pool.execute<CourseRow[]>(
    "SELECT id, title, category, description, minutes FROM courses WHERE id = ?",
    [id],
  );
  const course = courseRows[0];

  if (!course) notFound();

  const [lessonRows] = await pool.execute<LessonRow[]>(
    "SELECT id, title, content, video_id FROM lessons WHERE course_id = ? ORDER BY sort_order, id",
    [id],
  );

  return (
    <main className="portal-shell course-detail-shell">
      <aside className="sidebar">
        <Link className="brand" href="/" aria-label="Minth Training Portal">
          <div className="brand-mark"><span>MINTH</span></div>
          <div className="brand-copy"><strong>TRAINING</strong><span>PORTAL</span></div>
        </Link>
        <nav className="main-nav" aria-label="Main navigation">
          <Link className="nav-item" href="/"><BookOpen size={18} /><span>Dashboard</span></Link>
          <Link className="nav-item" href="/my-learning"><Award size={18} /><span>My Learning</span></Link>
          <Link className="nav-item selected" href="/course-library"><BookOpen size={18} /><span>Course Library</span></Link>
        </nav>
      </aside>

      <section className="workspace">
        <header className="topbar course-detail-topbar">
          <Link className="back-link" href="/course-library"><ArrowLeft size={17} /> Course Library</Link>
        </header>

        <div className="content course-detail-content">
          <CourseContent
            courseId={id}
            category={course.category}
            title={course.title}
            description={course.description}
            minutes={course.minutes}
            lessons={lessonRows}
          />
        </div>
      </section>
    </main>
  );
}
