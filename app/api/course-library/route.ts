import type { RowDataPacket } from "mysql2/promise";
import { pool } from "../../lib/mysql";
import type { ResultSetHeader } from "mysql2/promise";

interface SortRow extends RowDataPacket {
  sort_order: number;
}

interface CourseRow extends RowDataPacket {
  id: string;
  title: string;
  category: string;
  description: string;
  minutes: number;
  icon?: string;
}

export async function GET() {
  try {
    const [rows] = await pool.execute<CourseRow[]>(
      "SELECT id, title, category, description, minutes, icon FROM courses ORDER BY sort_order",
    );
    return Response.json({
      courses: rows.map(({ id, title, category, description, minutes, icon }) => ({
        id,
        title,
        category,
        description,
        duration: `${minutes} min`,
        accent: icon || "amber",
      })),
    });
  } catch (error) {
    console.error("Could not load the course catalog", error);
    return Response.json({ error: "Could not load courses." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const title = String(body.title || "").trim();
    const category = String(body.category || "General").trim();
    const description = String(body.description || "").trim();
    const minutes = Number(body.minutes || 30);
    const lessonTitle = String(body.lessonTitle || title).trim();
    const icon = String(body.icon || "clipboard").trim();
    if (!title) return Response.json({ error: "Course title is required." }, { status: 400 });
    if (!Number.isFinite(minutes) || minutes <= 0) {
      return Response.json({ error: "Duration must be greater than 0 minutes." }, { status: 400 });
    }

    const baseId = title.toLowerCase().replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "course";
    let courseId = baseId;
    let suffix = 2;
    while (true) {
      const [existing] = await pool.execute<CourseRow[]>("SELECT id FROM courses WHERE id = ? LIMIT 1", [courseId]);
      if (existing.length === 0) break;
      courseId = `${baseId}-${suffix++}`;
    }

    const [maxRows] = await pool.execute<SortRow[]>("SELECT COALESCE(MAX(sort_order), 0) AS sort_order FROM courses");
    await pool.execute(
      "INSERT INTO courses (id, title, category, description, minutes, icon, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [courseId, title, category, description, minutes, icon, maxRows[0].sort_order + 1],
    );

    const [lessonResult] = await pool.execute<ResultSetHeader>(
      "INSERT INTO lessons (course_id, title, content, video_id, sort_order) VALUES (?, ?, ?, NULL, 1)",
      [courseId, lessonTitle, ""],
    );

    return Response.json({ courseId, lessonId: lessonResult.insertId, title, category, description, minutes });
  } catch (error) {
    console.error("Could not create course", error);
    return Response.json({ error: "Could not create course." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { id } = await request.json();
    const courseId = String(id || "");
    if (!courseId) return Response.json({ error: "Course ID is required." }, { status: 400 });

    await pool.execute("DELETE FROM lessons WHERE course_id = ?", [courseId]);
    await pool.execute("DELETE FROM courses WHERE id = ?", [courseId]);
    return Response.json({ deleted: courseId });
  } catch (error) {
    console.error("Could not delete course", error);
    return Response.json({ error: "Could not delete course." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const id = String(body.id || "");
    const title = String(body.title || "").trim();
    const category = String(body.category || "General").trim();
    const description = String(body.description || "").trim();
    const minutes = Number(body.minutes || 30);
    const icon = String(body.icon || "clipboard").trim();
    if (!id || !title) return Response.json({ error: "Course ID and title are required." }, { status: 400 });
    if (!Number.isFinite(minutes) || minutes <= 0) {
      return Response.json({ error: "Duration must be greater than 0 minutes." }, { status: 400 });
    }

    await pool.execute(
      "UPDATE courses SET title = ?, category = ?, description = ?, minutes = ?, icon = ? WHERE id = ?",
      [title, category, description, minutes, icon, id],
    );
    return Response.json({ id, title, category, description, minutes });
  } catch (error) {
    console.error("Could not update course", error);
    return Response.json({ error: "Could not update course." }, { status: 500 });
  }
}