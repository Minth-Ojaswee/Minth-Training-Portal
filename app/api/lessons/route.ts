import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { pool } from "../../lib/mysql";

interface SortRow extends RowDataPacket {
  sort_order: number;
}

interface LessonRow extends RowDataPacket {
  id: number;
  title: string;
  video_id: string | null;
}

export async function GET(request: Request) {
  const courseId = new URL(request.url).searchParams.get("courseId");
  if (!courseId) {
    return Response.json({ error: "courseId is required." }, { status: 400 });
  }

  try {
    const [lessons] = await pool.execute<LessonRow[]>(
      "SELECT id, title, video_id FROM lessons WHERE course_id = ? ORDER BY sort_order, id",
      [courseId],
    );
    return Response.json({ lessons });
  } catch (error) {
    console.error("Could not load lessons", error);
    return Response.json({ error: "Could not load lessons." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const courseId = String(body.courseId || "");
    const title = String(body.title || "").trim();

    if (!courseId || !title) {
      return Response.json({ error: "Course ID and lesson title are required." }, { status: 400 });
    }

    const [maxRows] = await pool.execute<SortRow[]>(
      "SELECT COALESCE(MAX(sort_order), 0) AS sort_order FROM lessons WHERE course_id = ?",
      [courseId],
    );

    const [result] = await pool.execute<ResultSetHeader>(
      "INSERT INTO lessons (course_id, title, content, video_id, sort_order) VALUES (?, ?, ?, NULL, ?)",
      [courseId, title, "", maxRows[0].sort_order + 1],
    );

    return Response.json({ lessonId: result.insertId, courseId, title });
  } catch (error) {
    console.error("Could not create lesson", error);
    return Response.json({ error: "Could not create lesson." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const body = await request.json();
    const lessonId = Number(body.lessonId || 0);
    const courseId = String(body.courseId || "");
    if (!lessonId || !courseId) {
      return Response.json({ error: "Lesson ID and course ID are required." }, { status: 400 });
    }

    await pool.execute("DELETE FROM lessons WHERE id = ? AND course_id = ?", [lessonId, courseId]);
    return Response.json({ deleted: lessonId, courseId });
  } catch (error) {
    console.error("Could not delete lesson", error);
    return Response.json({ error: "Could not delete lesson." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const lessonId = Number(body.lessonId || 0);
    const courseId = String(body.courseId || "");
    const title = String(body.title || "").trim();
    const videoId = body.videoId === undefined ? undefined : String(body.videoId || "").trim() || null;

    if (!lessonId || !courseId || (!title && videoId === undefined)) {
      return Response.json({ error: "Lesson ID and course ID are required." }, { status: 400 });
    }

    if (title) {
      await pool.execute(
        "UPDATE lessons SET title = ? WHERE id = ? AND course_id = ?",
        [title, lessonId, courseId],
      );
    }

    if (videoId !== undefined) {
      await pool.execute(
        "UPDATE lessons SET video_id = ? WHERE id = ? AND course_id = ?",
        [videoId, lessonId, courseId],
    );
    }

    return Response.json({ lessonId, courseId, title, videoId });
  } catch (error) {
    console.error("Could not update lesson", error);
    return Response.json({ error: "Could not update lesson." }, { status: 500 });
  }
}
