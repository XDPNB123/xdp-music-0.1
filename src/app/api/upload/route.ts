import { createHash } from "node:crypto";
import { parseBuffer } from "music-metadata";
import { extname, basename } from "node:path";
import { db } from "@/lib/db";
import { uploadFields, uploadedTrack } from "@/lib/tracks";
const limit = 32 * 1024 * 1024;
const formats: Record<string, string> = {
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".wav": "audio/wav",
  ".flac": "audio/flac",
  ".ogg": "audio/ogg",
  ".aac": "audio/aac",
};
const reply = (error: string, status: number) =>
  Response.json({ error }, { status });
export async function POST(request: Request) {
  if (Number(request.headers.get("content-length")) > limit + 65536)
    return reply("文件超过 32 MB。", 413);
  let file;
  try {
    file = (await request.formData()).get("file");
  } catch {
    return reply("无法读取文件。", 400);
  }
  if (!(file instanceof File) || !file.size)
    return reply("请选择音频文件。", 400);
  if (file.size > limit) return reply("文件超过 32 MB。", 413);
  const ext = extname(file.name).toLowerCase();
  const mime = formats[ext];
  if (!mime) return reply("暂不支持该音频格式。", 415);
  const data = new Uint8Array(await file.arrayBuffer());
  let tags;
  try {
    tags = await parseBuffer(
      data,
      { mimeType: mime, size: file.size },
      { duration: true, skipCovers: true },
    );
  } catch {
    return reply("音频文件损坏或格式不正确。", 422);
  }
  const duration = tags.format.duration;
  if (!duration || !Number.isFinite(duration) || duration <= 0)
    return reply("无法识别有效的音频时长。", 422);
  try {
    const digest = createHash("sha256").update(data).digest();
    const { row, created } = await db.$transaction(async (tx) => {
      // Serialize imports of the same bytes, including requests from different tabs.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(${digest.readBigInt64BE(0)}::bigint)`;
      const existing = await tx.upload.findFirst({
        where: { contentHash: digest.toString("hex") },
        select: uploadFields,
      });
      if (existing) return { row: existing, created: false };
      const row = await tx.upload.create({
        data: {
          audio: data,
          size: file.size,
          mime,
          duration,
          title:
            tags.common.title?.trim() ||
            basename(file.name, extname(file.name)),
          artist: tags.common.artist?.trim() || "未知艺人",
          album: tags.common.album?.trim() || "本地音乐",
        },
        select: uploadFields,
      });
      return { row, created: true };
    });
    return Response.json(uploadedTrack(row), { status: created ? 201 : 200 });
  } catch {
    return reply("上传未保存，请检查数据库连接后重试。", 503);
  }
}
