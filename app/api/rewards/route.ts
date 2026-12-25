import { get, put } from "@vercel/blob";
import { createHash } from "node:crypto";
import { identity } from "@/lib/account";
import { validOrigin } from "@/lib/origin";
export const runtime = "nodejs";
const result = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const fail = (status: number) => result({ error: true }, status);

type Member = { code: string; joined: number };
export async function POST(req: Request) {
  if (
    !validOrigin(req) ||
    !req.headers.get("origin") ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return fail(403);
  try {
    const { user, admin } = await identity();
    if (!user || admin) return fail(401);
    if (
      !process.env.BLOB_STORE_ID ||
      (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production")
    )
      return fail(503);
    const text = await req.text();
    if (text.length > 1000) return fail(400);
    const body = JSON.parse(text);
    const code =
      "GM-" +
      createHash("sha256")
        .update("gitz-member-" + user.userId)
        .digest("hex")
        .slice(0, 20)
        .toUpperCase();
    if (typeof code !== "string" || !/^GM-[A-F0-9]{20}$/.test(code))
      return fail(400);
    const path = "members/v1/" + code + ".json";
    const blob = await get(path, { access: "private", useCache: false });
    if (blob && blob.statusCode !== 200) return fail(503);
    const member: Member | null = blob
      ? await new Response(blob.stream).json()
      : null;
    if (body.action === "read") return result({ member });
    let next: Member;
    if (body.action === "join" && !member && body.consent === true && !blob) {
      next = { code, joined: Date.now() };
    } else return fail(403);
    await put(path, JSON.stringify(next), {
      access: "private",
      contentType: "application/json",
      addRandomSuffix: false,
      allowOverwrite: false,
    });
    return result({ member: next });
  } catch {
    return fail(503);
  }
}
