import { db } from "@/lib/db";
import { uploadFields, uploadedTrack } from "@/lib/tracks";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const rows = await db.upload.findMany({
      select: uploadFields,
      orderBy: { createdAt: "desc" },
    });
    return Response.json(rows.map(uploadedTrack));
  } catch {
    return Response.json(
      { error: "暂时无法读取本地曲库，请检查 PostgreSQL 连接。" },
      { status: 503 },
    );
  }
}
