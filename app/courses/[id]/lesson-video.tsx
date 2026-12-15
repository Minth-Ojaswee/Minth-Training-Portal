"use client";

import { PlayCircle } from "lucide-react";

export default function LessonVideo({
  title,
  filename,
}: {
  title: string;
  filename: string;
  onComplete?: () => void;
}) {
  return (
    <a
      className="continue-button"
      href={`/videos/${encodeURIComponent(filename)}`}
      target="_blank"
      rel="noreferrer"
      aria-label={`Play ${title}`}
    >
      <PlayCircle size={17} />
    </a>
  );
}