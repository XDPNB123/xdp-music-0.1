import { db } from "@/lib/db";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const file = await db.upload.findUnique({
    where: { id },
    select: { size: true, mime: true },
  });
  if (!file) return new Response(null, { status: 404 });
  const range = request.headers.get("range");
  let start = 0,
    end = file.size - 1;
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (match && (match[1] || match[2])) {
      start = match[1]
        ? Number(match[1])
        : Math.max(0, file.size - Number(match[2]));
      end = match[1] && match[2] ? Math.min(end, Number(match[2])) : end;
    } else start = file.size;
    if (start > end || start >= file.size)
      return new Response(null, {
        status: 416,
        headers: { "Content-Range": `bytes */${file.size}` },
      });
  }
  const length = end - start + 1;
  const [row] = await db.$queryRaw<
    { chunk: Uint8Array }[]
  >`SELECT substring("audio" from ${start + 1}::integer for ${length}::integer) as chunk FROM "Upload" WHERE "id" = ${id}`;
  if (!row) return new Response(null, { status: 404 });
  const headers = new Headers({
    "Content-Type": file.mime,
    "Content-Length": String(length),
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, max-age=86400",
  });
  if (range) headers.set("Content-Range", `bytes ${start}-${end}/${file.size}`);
  return new Response(new Uint8Array(row.chunk), {
    status: range ? 206 : 200,
    headers,
  });
}
