"use client";

import { BookOpen } from "lucide-react";
import LessonVideo from "./lesson-video";
import QualityAwarenessQuiz from "./quality-awareness-quiz";

export type CourseLesson = {
  id: number;
  title: string;
  content: string | null;
  video_id: string | null;
};

export default function CourseLessons({
  courseId,
  lessons,
  onVideoComplete,
  onQuizSubmit,
}: {
  courseId: string;
  lessons: CourseLesson[];
  onVideoComplete: () => void;
  onQuizSubmit: () => void;
}) {
  return (
    <>
      <section className="section-block lessons-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">COURSE CONTENT</p>
            <h2>Lessons</h2>
          </div>
        </div>

        <div className="lesson-list" id="lesson-list">
          {lessons.map((lesson, index) => (
            <article className="lesson-row" key={lesson.id}>
              <div className="lesson-status"><span>{index + 1}</span></div>
              <div className="lesson-info">
                <span>{lesson.video_id ? "Video" : "Reading"}</span>
                <h3>{lesson.title}</h3>
                {lesson.content && <p>{lesson.content}</p>}

                {lesson.video_id && (
                  <LessonVideo
                    title={lesson.title}
                    filename={lesson.video_id}
                    onComplete={onVideoComplete}
                  />
                )}
              </div>
              <span className="lesson-duration">Lesson</span>
            </article>
          ))}
          {lessons.length === 0 && (
            <div className="empty-upload">
              <BookOpen size={20} />
              <span>No lessons added yet</span>
            </div>
          )}
        </div>
      </section>

      {lessons.length > 0 && (
        <QualityAwarenessQuiz
          courseId={courseId}
          lessonId={lessons[0]?.id}
          onSubmit={onQuizSubmit}
        />
      )}
    </>
  );
}
