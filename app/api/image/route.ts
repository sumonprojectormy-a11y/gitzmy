import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { identity } from "@/lib/data";
import { uploadDirectory } from "@/lib/storage";
import { validOrigin } from "@/lib/origin";
export const runtime = "nodejs";
const valid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
function mime(bytes: Uint8Array) {
  const magic = (start: number, end: number) =>
    String.fromCharCode(...bytes.slice(start, end));
  return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
    ? "image/jpeg"
    : bytes[0] === 137 && magic(1, 4) === "PNG"
      ? "image/png"
      : magic(0, 4) === "RIFF" && magic(8, 12) === "WEBP"
        ? "image/webp"
        : "";
}
export async function GET(req: Request) {
  const key = new URL(req.url).searchParams.get("id") || "";
  if (!valid.test(key)) return new Response(null, { status: 404 });
  try {
    const bytes = new Uint8Array(await readFile(join(uploadDirectory(), key)));
    const type = mime(bytes);
    if (!type) return new Response(null, { status: 404 });
    return new Response(bytes, {
      headers: {
        "Content-Type": type,
        "Cache-Control": "public, max-age=86400",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
export async function POST(req: Request) {
  if (!validOrigin(req) || !(await identity()).admin)
    return new Response(null, { status: 403 });
  if (Number(req.headers.get("content-length")) > 6000000)
    return new Response(null, { status: 413 });
  const bytes = new Uint8Array(await req.arrayBuffer());
  if (!bytes.length || bytes.length > 6000000)
    return new Response(null, { status: 413 });
  if (!mime(bytes)) return new Response(null, { status: 415 });
  const id = crypto.randomUUID();
  await writeFile(join(uploadDirectory(), id), bytes, {
    flag: "wx",
    mode: 0o600,
  });
  return Response.json({ id });
}
