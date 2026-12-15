import { mkdir, stat, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import type { RowDataPacket } from "mysql2/promise";
import { pool } from "../../lib/mysql";

interface AttachedVideoRow extends RowDataPacket {
  id: number;
  course_id: string;
  video_id: string;
}

const videosDirectory = path.join(process.cwd(), "public", "videos");

export async function GET() {
  try {
    await mkdir(videosDirectory, { recursive: true });
    const [rows] = await pool.execute<AttachedVideoRow[]>(
      "SELECT id, course_id, video_id FROM lessons WHERE video_id IS NOT NULL AND video_id <> ''",
    );

    const videos = await Promise.all(
      rows
        .filter((row) => row.video_id)
        .map(async (row) => {
          const name = path.basename(row.video_id);
          try {
            const file = await stat(path.join(videosDirectory, name));
            return {
              name,
              size: file.size,
              courseId: row.course_id,
              lessonId: row.id,
            };
          } catch {
            return null;
          }
        }),
    );

    return Response.json({ videos });
  } catch (error) {
    console.error("Could not list uploaded videos", error);
    return Response.json({ error: "Could not list videos." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const files = formData.getAll("files") as File[];
    const courseId = String(formData.get("courseId") || "");
    const lessonId = Number(formData.get("lessonId") || 0);

    if (!courseId || !lessonId) {
      return Response.json({ error: "Choose a course and lesson before uploading." }, { status: 400 });
    }

    if (files.length === 0) {
      return Response.json({ error: "No video files received." }, { status: 400 });
    }

    await mkdir(videosDirectory, { recursive: true });
    const uploaded: string[] = [];

    for (const file of files) {
      if (!file.type.startsWith("video/")) continue;

      const safeName = path.basename(file.name).replace(/[^a-zA-Z0-9._-]/g, "-");
      const destination = path.join(videosDirectory, safeName);
      await writeFile(destination, Buffer.from(await file.arrayBuffer()));
      uploaded.push(safeName);
    }

    if (uploaded.length === 0) {
      return Response.json({ error: "No valid video files received." }, { status: 400 });
    }

    const [result] = await pool.execute(
      "UPDATE lessons SET video_id = ? WHERE id = ? AND course_id = ?",
      [uploaded[0], lessonId, courseId],
    );

    const affected = (result as { affectedRows?: number }).affectedRows || 0;
    if (affected === 0) {
      return Response.json({ error: "The selected lesson could not be found." }, { status: 404 });
    }

    return Response.json({ uploaded, lessonId, courseId });
  } catch (error) {
    console.error("Could not upload videos", error);
    return Response.json({ error: "Could not upload videos." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { name } = await request.json();
    if (typeof name !== "string") {
      return Response.json({ error: "Video name is required." }, { status: 400 });
    }

    const safeName = path.basename(name);

    try {
      await unlink(path.join(videosDirectory, safeName));
    } catch (error) {
      if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
    }

    await pool.execute("UPDATE lessons SET video_id = NULL WHERE video_id = ?", [safeName]);
    return Response.json({ deleted: safeName });
  } catch (error) {
    console.error("Could not delete video", error);
    return Response.json({ error: "Could not delete video." }, { status: 500 });
  }
}
