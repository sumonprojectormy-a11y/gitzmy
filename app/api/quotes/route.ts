import { get, put, list, del } from "@vercel/blob";
import { z } from "zod";
import { validOrigin } from "@/lib/origin";
import { products, identity } from "@/lib/data";

export const runtime = "nodejs";
const headers = { "Cache-Control": "private, no-store" };
const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers });
const problem = (status: number) =>
  json({ error: "Request could not be processed." }, status);
const enabled = () =>
  !!process.env.BLOB_STORE_ID &&
  (!process.env.VERCEL_ENV || process.env.VERCEL_ENV === "production");
const prefix = "quotes/inbox/";
const idPattern = /^GQ-\d{13}-[A-F0-9]{12}$/;
const key = (id: string) => prefix + id + ".json";
const short = z.string().trim().min(1);
const form = z.object({
  first: short.max(70),
  last: short.max(70),
  company: short.max(150),
  email: short.email().max(150),
  phone: short
    .max(28)
    .regex(/^\+?[\d\s().-]+$/)
    .refine((s) => /^\d{7,15}$/.test(s.replace(/\D/g, ""))),
  message: short.max(1500),
  other: z.string().trim().max(250).default(""),
  consent: z.literal("yes"),
  website: z.literal("").optional(),
  lines: z
    .array(
      z.object({
        id: short.max(160),
        qty: z.number().int().min(1).max(999),
        option: z.string().max(500),
      }),
    )
    .max(100),
});
const allowed = ["New", "Reviewing", "Quoted", "Closed"];
const limits = new Map<string, { count: number; until: number }>();
function limited(req: Request) {
  const ip =
    req.headers.get("x-real-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0];
  if (!ip) return false;
  const now = Date.now();
  if (limits.size > 4000)
    for (const [k, v] of limits) if (v.until <= now) limits.delete(k);
  const entry = limits.get(ip);
  if (entry && entry.until > now) return ++entry.count > 6;
  if (limits.size >= 8000) return true;
  limits.set(ip, { count: 1, until: now + 600000 });
  return false;
}
export async function POST(req: Request) {
  if (!validOrigin(req) || !req.headers.get("origin")) return problem(403);
  if (!enabled()) return problem(503);
  if (!req.headers.get("content-type")?.startsWith("multipart/form-data"))
    return problem(400);
  if (Number(req.headers.get("content-length")) > 3500000) return problem(413);
  if (limited(req)) return problem(429);
  let data: FormData;
  try {
    data = await req.formData();
  } catch {
    return problem(400);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(String(data.get("lines")));
  } catch {
    return problem(400);
  }
  const check = form.safeParse({ ...Object.fromEntries(data), lines: parsed });
  if (!check.success) return problem(400);
  const { lines, first, last, company, email, phone, message, other } =
    check.data;
  const upload = data.get("attachment");
  let bytes: Buffer | undefined,
    ext = "";
  if (upload !== null) {
    if (typeof upload === "string" || !upload.size || upload.size > 3145728)
      return problem(400);
    bytes = Buffer.from(await upload.arrayBuffer());
    const magic = bytes.subarray(0, 8).toString("hex");
    if (magic.startsWith("255044462d") && upload.type === "application/pdf")
      ext = "pdf";
    else if (magic.startsWith("ffd8ff") && upload.type === "image/jpeg")
      ext = "jpg";
    else if (magic === "89504e470d0a1a0a" && upload.type === "image/png")
      ext = "png";
    else return problem(400);
  }
  const created = Date.now();
  const id =
    "GQ-" +
    (9999999999999 - created) +
    "-" +
    crypto.randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase();
  let attachment = "";
  try {
    const catalogue = new Map((await products()).map((p) => [p.id, p]));
    const items = [];
    for (const line of lines) {
      const p = catalogue.get(line.id);
      if (!p || !p.options.split("|").includes(line.option))
        return problem(400);
      items.push({ ...line, name: p.name });
    }
    if (bytes) {
      const saved = await put("quotes/files/" + id + "." + ext, bytes, {
        access: "private",
        addRandomSuffix: false,
        contentType: "application/octet-stream",
      });
      attachment = saved.url;
    }
    const ticket = {
      requestedBy: (await identity()).user?.userId ?? null,
      id,
      created,
      status: "New",
      note: "",
      first,
      last,
      company,
      email,
      phone,
      message,
      other,
      items,
      ext,
      consent: true,
    };
    await put(key(id), JSON.stringify(ticket), {
      access: "private",
      addRandomSuffix: false,
      contentType: "application/json",
    });
    return json({ id }, 201);
  } catch {
    if (attachment) await del(attachment).catch(() => {});
    return problem(503);
  }
}
async function read(path: string) {
  const blob = await get(path, { access: "private", useCache: false });
  if (!blob || blob.statusCode !== 200) throw Error("Missing quote");
  return {
    ticket: await new Response(blob.stream).json(),
    etag: blob.blob.etag,
  };
}
export async function GET(req: Request) {
  if (!validOrigin(req) || !(await identity()).admin) return problem(403);
  if (!enabled()) return problem(503);
  const q = new URL(req.url).searchParams;
  try {
    const id = q.get("file");
    if (id) {
      if (!idPattern.test(id)) return problem(400);
      const { ticket } = await read(key(id));
      if (!["pdf", "jpg", "png"].includes(ticket.ext)) return problem(404);
      const filename = id + "." + ticket.ext;
      const file = await get("quotes/files/" + filename, {
        access: "private",
        useCache: false,
      });
      if (!file || file.statusCode !== 200) return problem(404);
      return new Response(file.stream, {
        headers: {
          ...headers,
          "Content-Type": "application/octet-stream",
          "Content-Disposition": 'attachment; filename="' + filename + '"',
          "X-Content-Type-Options": "nosniff",
          "Content-Security-Policy": "sandbox",
        },
      });
    }
    const page = await list({
      prefix,
      limit: 12,
      cursor: q.get("cursor") || undefined,
    });
    const rows = await Promise.all(page.blobs.map((b) => read(b.pathname)));
    return json({ rows, cursor: page.cursor });
  } catch {
    return problem(503);
  }
}
export async function PATCH(req: Request) {
  if (!validOrigin(req) || !(await identity()).admin) return problem(403);
  if (!enabled()) return problem(503);
  const check = z
    .object({
      id: z.string().regex(idPattern),
      status: z.string().refine((s) => allowed.includes(s)),
      note: z.string().max(1500),
      etag: short.max(150),
    })
    .safeParse(await req.json().catch(() => null));
  if (!check.success) return problem(400);
  const { id, etag, note, status } = check.data;
  try {
    const current = await read(key(id));
    if (current.etag !== etag) return problem(409);
    await put(key(id), JSON.stringify({ ...current.ticket, note, status }), {
      access: "private",
      allowOverwrite: true,
      addRandomSuffix: false,
      ifMatch: etag,
      contentType: "application/json",
    });
    return json({ saved: true });
  } catch {
    return problem(503);
  }
}
