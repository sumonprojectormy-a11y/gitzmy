import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { customers, dealerLimits } from "@/db/schema";
import {
  allowAttempt,
  verifyPassword,
  passwordRecord,
  digest,
} from "@/lib/credentials";
import {
  clearStoreCookie,
  ownerEmail,
  ownerPasswordMatches,
  openStoreSession,
  closeStoreSession,
} from "@/lib/account";
import { validOrigin } from "@/lib/origin";

export const runtime = "nodejs";
const email = z.string().trim().toLowerCase().max(254).email();
const password = z
  .string()
  .min(12)
  .max(128)
  .refine((s) => s.trim().length > 0);
const form = z.discriminatedUnion("action", [
  z
    .object({
      action: z.literal("register"),
      email,
      password,
      name: z.string().trim().min(2).max(140),
    })
    .strict(),
  z.object({ action: z.literal("login"), email, password }).strict(),
  z.object({ action: z.literal("logout") }).strict(),
]);
const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
  "Cross-Origin-Resource-Policy": "same-origin",
};
const fail = (error: string, status = 400) =>
  Response.json({ error }, { status, headers });
const success = (cookie: string) =>
  Response.json(
    { ok: true },
    { headers: { ...headers, "Set-Cookie": cookie } },
  );
export async function POST(req: Request) {
  if (
    !validOrigin(req) ||
    !/^application\/json(?:;|$)/i.test(req.headers.get("content-type") || "")
  )
    return fail("Invalid request.", 403);
  try {
    if (Number(req.headers.get("content-length")) > 4096)
      return fail("Invalid input.", 413);
    const body = await req.text();
    if (body.length > 4096) return fail("Invalid input.", 413);
    const result = form.safeParse(JSON.parse(body));
    if (!result.success) return fail("Check your details.");
    const data = result.data;
    if (data.action === "logout") {
      await closeStoreSession();
      return success(clearStoreCookie);
    }
    const db = getDb();
    if (
      !(await allowAttempt(
        req,
        data.action === "login" ? "shop-login" : "shop-register",
        data.email,
      ))
    )
      return fail("Please try again in 15 minutes.", 429);
    const isOwner = data.email === ownerEmail();
    if (data.action === "register") {
      const conflict = () => fail("Unable to register. Try signing in.", 409);
      if (isOwner) return conflict();
      const id = crypto.randomUUID();
      const [saved] = await db
        .insert(customers)
        .values({
          id,
          email: data.email,
          name: data.name,
          created: Date.now(),
          passwordHash: await passwordRecord(data.password),
        })
        .onConflictDoNothing()
        .returning({ id: customers.id });
      if (!saved) return conflict();
      return success(await openStoreSession(id));
    }
    const invalid = () => fail("Incorrect email or password.", 401);
    const customer = await db
      .select({ id: customers.id, record: customers.passwordHash })
      .from(customers)
      .where(eq(customers.email, data.email))
      .get();
    const valid = await verifyPassword(
      data.password,
      isOwner ? undefined : customer?.record,
    );
    if (isOwner ? !ownerPasswordMatches(data.password) : !valid || !customer)
      return invalid();
    await db
      .delete(dealerLimits)
      .where(eq(dealerLimits.bucket, digest("shop-login:email:" + data.email)));
    return success(await openStoreSession(isOwner ? "owner" : customer!.id));
  } catch (e) {
    return e instanceof SyntaxError
      ? fail("Invalid input.")
      : fail("Account service unavailable.", 503);
  }
}
