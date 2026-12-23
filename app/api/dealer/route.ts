import {
  authenticate,
  clearCookie,
  dealerAccount,
  endSession,
  guestCookie,
} from "@/lib/dealer-auth";
import { allowAttempt, passwordRecord } from "@/lib/credentials";
import { validOrigin } from "@/lib/origin";
import { z } from "zod";
import { and, eq, desc } from "drizzle-orm";
import { getDb } from "@/db";
import { dealers, dealerBooks, history } from "@/db/schema";
import { identity, products } from "@/lib/data";
import { cats } from "@/lib/catalog";
import { priceCSV, type PriceRow } from "@/lib/dealer-csv";

export const dynamic = "force-dynamic";
const headers = {
  "Cache-Control": "private, no-store, max-age=0",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow",
  "Cross-Origin-Resource-Policy": "same-origin",
  Vary: "Cookie, Authorization, X-Dealer-Session",
};
const json = (data: unknown, status = 200) =>
  Response.json(data, { headers, status });
const err = (error: string, status = 400) => json({ error }, status);
const forbidden = () => err("Dealer approval required.", 403);
const ownerOnly = () => err("Store owner access required.", 403);
const bookId = "myr";
async function readBook() {
  const record = await getDb()
    .select()
    .from(dealerBooks)
    .where(eq(dealerBooks.id, bookId))
    .get();
  return {
    amounts: new Map<string, number>(
      Object.entries(
        JSON.parse(record?.amounts || "{}") as Record<string, number>,
      ),
    ),
    revision: record?.revision ?? 0,
    updated: record?.updated ?? null,
  };
}
async function priceList() {
  const [{ amounts, revision, updated }, all] = await Promise.all([
    readBook(),
    products(),
  ]);
  const prices: PriceRow[] = all.map(({ id, brand, name, cat }) => ({
    id,
    brand,
    name,
    category: cats[cat][0],
    sen: amounts.get(id) ?? null,
  }));
  return { prices, revision, updated };
}
export async function GET(req: Request) {
  try {
    const params = new URL(req.url).searchParams,
      manage = params.has("admin"),
      download = params.has("download");
    if (manage) {
      if (download) return err("Use the dealer portal for downloads.", 403);
      const { admin } = await identity();
      if (!admin) return ownerOnly();
      const db = getDb();
      const [applications, book] = await Promise.all([
        db
          .select({
            id: dealers.id,
            company: dealers.company,
            registration: dealers.registration,
            contact: dealers.contact,
            email: dealers.email,
            phone: dealers.phone,
            status: dealers.status,
            updated: dealers.updated,
          })
          .from(dealers)
          .orderBy(desc(dealers.updated)),
        priceList(),
      ]);
      return json({ applications, ...book });
    }
    const app = await dealerAccount(req);
    if (!app?.email)
      return download
        ? err("Sign in first.", 401)
        : Response.json(
            { state: "guest" },
            { headers: { ...headers, "Set-Cookie": guestCookie } },
          );
    const account = {
      email: app.email,
      company: app.company,
      expires: app.expires,
      state: app.status,
    };
    if (app.status !== "approved")
      return download ? forbidden() : json(account);
    if (params.has("status") && !download) return json(account);
    const book = await priceList();
    if (download) {
      const date = new Date().toLocaleDateString("sv-SE", {
        timeZone: "Asia/Kuala_Lumpur",
      });
      return new Response(priceCSV(book.prices), {
        headers: {
          ...headers,
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition":
            'attachment; filename="GITZ-Dealer-Prices-' + date + '.csv"',
        },
      });
    }
    return json({ ...account, ...book });
  } catch {
    return err("Dealer access could not be checked. Please retry.", 503);
  }
}
const field = z
  .string()
  .trim()
  .min(2)
  .max(140)
  .regex(/^[^\u0000-\u001f\u007f]+$/);
const change = z
  .object({
    id: z.string().regex(/^[a-z0-9-]{1,60}$/),
    sen: z.number().int().min(1).max(999999999).nullable(),
  })
  .strict();
const address = z.string().trim().toLowerCase().max(254).email();
const password = z
  .string()
  .min(12)
  .max(128)
  .refine((s) => s.trim().length > 0);
const actionSchema = z.discriminatedUnion("action", [
  z
    .object({
      action: z.literal("register"),
      email: address,
      password,
      company: field,
      registration: field.max(64),
      contact: field,
      phone: z
        .string()
        .trim()
        .regex(/^\+?[\d ()-]{7,25}$/)
        .refine((x) => /^\d{7,15}$/.test(x.replace(/\D/g, ""))),
    })
    .strict(),
  z.object({ action: z.literal("login"), email: address, password }).strict(),
  z.object({ action: z.literal("logout") }).strict(),
  z
    .object({
      action: z.literal("review"),
      id: z.string().uuid(),
      status: z.enum(["approved", "declined", "revoked"]),
      updated: z.number().int().positive(),
    })
    .strict(),
  z
    .object({
      action: z.literal("prices"),
      revision: z.number().int().nonnegative(),
      changes: z.array(change).min(1).max(5000),
    })
    .strict(),
]);
export async function POST(req: Request) {
  if (
    !/^application\/json(?:;|$)/i.test(req.headers.get("content-type") || "") ||
    !validOrigin(req)
  )
    return err("Invalid request.", 403);
  try {
    const raw = await req.text();
    if (raw.length > 520000)
      return err("Upload up to 5,000 product prices at a time.", 413);
    const body = JSON.parse(raw);
    if (raw.length > 4096 && body?.action !== "prices")
      return err("Invalid submission.", 413);
    const parsed = actionSchema.safeParse(body);
    if (!parsed.success)
      return err("Check the submitted details and try again.");
    const data = parsed.data,
      db = getDb(),
      now = Date.now();
    if (data.action === "logout") {
      await endSession(req);
      return Response.json(
        { ok: true },
        { headers: { ...headers, "Set-Cookie": clearCookie } },
      );
    }
    if (
      (data.action === "login" || data.action === "register") &&
      !(await allowAttempt(req, data.action, data.email))
    )
      return err("Please wait 15 minutes before trying again.", 429);
    if (data.action === "login") {
      const session = await authenticate(req, data.email, data.password);
      if (!session) return err("Email or password incorrect.", 401);
      return Response.json(session.result, {
        headers: { ...headers, "Set-Cookie": session.cookie },
      });
    }
    const audit = async (actor: string, event: string) => {
      // A failed audit write must not cause a committed price edit to be retried.
      try {
        await db.insert(history).values({
          id: crypto.randomUUID(),
          actor,
          event,
          created: now,
        });
      } catch {
        console.error("Dealer audit entry unavailable");
      }
    };
    if (data.action === "register") {
      const { email, company, registration, contact, phone } = data;
      const id = crypto.randomUUID();
      const passwordHash = await passwordRecord(data.password);
      const [created] = await db
        .insert(dealers)
        .values({
          id,
          owner: "dealer:" + id,
          email,
          loginEmail: email,
          passwordHash,
          company,
          registration,
          contact,
          phone,
          status: "pending",
          created: now,
          updated: now,
        })
        .onConflictDoNothing()
        .returning({ id: dealers.id });
      if (!created)
        return err(
          "We could not register this account. Try signing in or contact dealer support.",
          409,
        );
      await audit("dealer:" + id, "Dealer application received · " + id);
      return json({ ok: true, state: "pending" });
    }
    const { user, admin } = await identity();
    if (!user || !admin) return ownerOnly();
    const log = (event: string) => audit(user.userId, event);
    if (data.action === "review") {
      const previous = await db
        .select({
          id: dealers.id,
          status: dealers.status,
          sessionVersion: dealers.sessionVersion,
          updated: dealers.updated,
          loginEmail: dealers.loginEmail,
        })
        .from(dealers)
        .where(eq(dealers.id, data.id))
        .get();
      if (!previous || previous.updated !== data.updated)
        return err("Application changed. Reload before reviewing.", 409);
      const allowed = {
        pending: ["approved", "declined"],
        approved: ["revoked"],
        declined: ["approved"],
        revoked: ["approved"],
      };
      if (!allowed[previous.status].includes(data.status))
        return err("Invalid status change.", 409);
      if (data.status === "approved" && !previous.loginEmail)
        return err(
          "A dealer must register with email and password before approval.",
        );
      // Reinstating an account must never revive sessions that predate revocation.
      const sessionVersion =
        previous.sessionVersion +
        (previous.status === "pending" && data.status === "approved" ? 0 : 1);
      const [saved] = await db
        .update(dealers)
        .set({
          status: data.status,
          sessionVersion,
          updated: Math.max(now, data.updated + 1),
        })
        .where(and(eq(dealers.id, data.id), eq(dealers.updated, data.updated)))
        .returning({ id: dealers.id });
      if (!saved)
        return err("Application changed. Reload before reviewing.", 409);
      await log("Dealer " + data.status + " · " + data.id);
      return json({ ok: true });
    }
    const stale = () =>
      err(
        "Prices changed since you opened this page. Reload and check the latest prices.",
        409,
      );
    const { amounts, revision } = await readBook();
    if (data.revision !== revision) return stale();
    const valid = new Set((await products()).map((p) => p.id)),
      seen = new Set<string>();
    for (const { id, sen } of data.changes) {
      if (!valid.has(id) || seen.has(id))
        return err("Duplicate or unknown product ID: " + id);
      seen.add(id);
      if (sen === null) amounts.delete(id);
      else amounts.set(id, sen);
    }
    const next = {
      amounts: JSON.stringify(Object.fromEntries(amounts)),
      updated: now,
      revision: revision + 1,
    };
    const [saved] =
      revision === 0
        ? await db
            .insert(dealerBooks)
            .values({ id: bookId, ...next })
            .onConflictDoNothing()
            .returning({ id: dealerBooks.id })
        : await db
            .update(dealerBooks)
            .set(next)
            .where(
              and(
                eq(dealerBooks.id, bookId),
                eq(dealerBooks.revision, revision),
              ),
            )
            .returning({ id: dealerBooks.id });
    if (!saved) return stale();
    await log(
      "Dealer prices · " + seen.size + " products · revision " + next.revision,
    );
    return json({ ok: true, revision: next.revision });
  } catch (e) {
    return e instanceof SyntaxError
      ? err("Invalid data.")
      : err("Could not save the change. Refresh and try again.", 503);
  }
}
