import { get } from "@vercel/blob";
import { identity } from "@/lib/account";
import { validOrigin } from "@/lib/origin";
export const runtime = "nodejs";
const reply = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
export async function POST(req: Request) {
  if (
    !validOrigin(req) ||
    !req.headers.get("origin") ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return reply({}, 403);
  try {
    const { user } = await identity();
    if (!user) return reply({}, 401);
    if (
      !process.env.BLOB_STORE_ID ||
      (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production")
    )
      return reply({}, 503);
    const { id } = await req.json();
    if (typeof id !== "string" || !/^GQ-\d{13}-[A-F0-9]{12}$/.test(id))
      return reply({}, 400);
    const blob = await get("quotes/inbox/" + id + ".json", {
      access: "private",
      useCache: false,
    });
    if (!blob || blob.statusCode !== 200) return reply({}, 404);
    const q = await new Response(blob.stream).json();
    if (q.requestedBy !== user.userId) return reply({}, 404);
    return reply({
      status: q.status,
      items: q.items.map(
        ({ id, qty, option }: { id: string; qty: number; option: string }) => ({
          id,
          qty,
          option,
        }),
      ),
    });
  } catch {
    return reply({}, 503);
  }
}
