"use client";

import { useState } from "react";
import { Award, BookOpen, Clock3, PlayCircle } from "lucide-react";
import CourseLessons, { CourseLesson } from "./course-lessons";

export default function CourseContent({
  courseId,
  category,
  title,
  description,
  minutes,
  lessons,
}: {
  courseId: string;
  category: string;
  title: string;
  description: string;
  minutes: number;
  lessons: CourseLesson[];
}) {
  const [videoComplete, setVideoComplete] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      const saved = JSON.parse(localStorage.getItem("course-progress") || "{}")[courseId];
      return Boolean(saved?.videoComplete);
    } catch {
      return false;
    }
  });
  const [quizComplete, setQuizComplete] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      const saved = JSON.parse(localStorage.getItem("course-progress") || "{}")[courseId];
      return Boolean(saved?.quizComplete);
    } catch {
      return false;
    }
  });

  function saveProgress(nextVideoComplete: boolean, nextQuizComplete: boolean) {
    try {
      const progressMap = JSON.parse(localStorage.getItem("course-progress") || "{}");
      progressMap[courseId] = {
        videoComplete: nextVideoComplete,
        quizComplete: nextQuizComplete,
      };
      localStorage.setItem("course-progress", JSON.stringify(progressMap));
      window.dispatchEvent(new Event("course-progress-updated"));
    } catch {
      // Progress remains available for the current session if storage is unavailable.
    }
  }

  const progress = quizComplete ? 100 : videoComplete ? 50 : 0;

  return (
    <>
      <div className="course-hero">
        <div>
          <p className="eyebrow">{category.toUpperCase()}</p>
          <h1>{title}</h1>
          <p className="course-description">{description}</p>
          <div className="course-facts">
            <span><Clock3 size={15} /> {minutes} min</span>
            <span><BookOpen size={15} /> {lessons.length} lessons</span>
            <span><Award size={15} /> Certificate</span>
          </div>
        </div>
        <div className="course-progress-panel">
          <span>YOUR PROGRESS</span>
          <strong>{progress}%</strong>
          <div className="progress-track"><span style={{ width: `${progress}%` }} /></div>
          <div className="course-progress-stages">
            <span className={progress >= 50 ? "complete" : ""}>Video</span>
            <span className={progress >= 100 ? "complete" : ""}>Quiz</span>
          </div>
          {progress === 100 ? (
            <span className="primary-button">Course complete <PlayCircle size={17} /></span>
          ) : progress === 50 ? (
            <a className="primary-button" href="#quality-quiz-heading">Take quiz <PlayCircle size={17} /></a>
          ) : lessons.find((lesson) => lesson.video_id) ? (
            <a
              className="primary-button"
              href={`/videos/${encodeURIComponent(lessons.find((lesson) => lesson.video_id)?.video_id || "")}`}
              target="_blank"
              rel="noreferrer"
            >
              Start course <PlayCircle size={17} />
            </a>
          ) : (
            <a className="primary-button" href="#lesson-list">View lessons <PlayCircle size={17} /></a>
          )}
        </div>
      </div>

      <div className="course-detail-grid">
        <CourseLessons
          courseId={courseId}
          lessons={lessons}
          onVideoComplete={() => {
            setVideoComplete(true);
            saveProgress(true, quizComplete);
          }}
          onQuizSubmit={() => {
            setQuizComplete(true);
            saveProgress(videoComplete, true);
          }}
        />
      </div>
    </>
  );
}
