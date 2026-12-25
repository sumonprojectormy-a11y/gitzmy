import { validOrigin } from "@/lib/origin";
import { getDb } from "@/db";
import { catalog, tickets, history, profiles } from "@/db/schema";
import { products, identity, permittedImages, wholeRinggitPrices } from "@/lib/data";
import { items, states, cats, shipping } from "@/lib/catalog";
import { z } from "zod";
import { and, desc, eq } from "drizzle-orm";
const json = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store, private" },
  });
const err = (error: string, status = 400) => json({ error }, status);
const field = z.string().trim().max(1500),
  short = z.string().trim().max(150),
  key = z.string().regex(/^[a-z0-9-]{1,60}$/);
const input = z.object({
  name: short.min(2),
  email: z.string().trim().email().max(180),
  phone: short.optional(),
  company: short.optional(),
  po: short.optional(),
  address: field.optional(),
  city: short.optional(),
  code: short.optional(),
  pickup: z.boolean().optional(),
  message: field.optional(),
  product: short.optional(),
  stars: z.number().int().min(1).max(5).optional(),
  lines: z
    .array(
      z.object({
        id: key,
        qty: z.number().int().min(1).max(999),
        option: short,
      }),
    )
    .max(100)
    .optional(),
});
const amount = z.number().int().min(0).max(9999999);
const ringgit = z.number().min(0).max(9999999).refine(n => Number(n.toFixed(2)) === n);
const media = (s: string) =>
  permittedImages.has(s) || /^media-[a-f0-9-]{36}$/.test(s);
const product = z.object({
  id: key,
  name: short.min(2),
  cat: z
    .number()
    .int()
    .min(0)
    .max(cats.length - 1),
  brand: short.min(1),
  price: ringgit,
  stock: amount,
  was: ringgit,
  specs: field,
  options: field,
  description: field,
  warranty: short,
  supplier: short,
  img: short.refine(media),
  gallery: field
    .refine(
      (s) =>
        s === "" || (s.split("|").length <= 8 && s.split("|").every(media)),
    )
    .default(""),
});
const clean = (row: typeof tickets.$inferSelect) => ({
  id: row.id,
  created: row.created,
  status: row.status,
  kind: row.kind,
  reply: row.reply,
  details: JSON.parse(row.details),
});
export async function GET(req: Request) {
  const db = getDb(),
    { user, admin } = await identity();
  const url = new URL(req.url);
  if (url.searchParams.get("admin")) {
    if (!admin) return err("Owner access required", 403);
    return json({
      products: await products(true),
      log: await db
        .select()
        .from(history)
        .orderBy(desc(history.created))
        .limit(100),
      orders: (
        await db
          .select()
          .from(tickets)
          .orderBy(desc(tickets.created))
          .limit(500)
      ).map(clean),
    });
  }
  const pub = (
    await db
      .select()
      .from(tickets)
      .where(eq(tickets.status, "Published"))
      .limit(300)
  )
    .filter((r) => ["Review", "Question"].includes(r.kind))
    .map((r) => {
      const { message, product, stars } = JSON.parse(r.details);
      return { message, product, stars, reply: r.reply, kind: r.kind };
    });
  if (!user) return json({ pub });
  const profile = await db
    .select()
    .from(profiles)
    .where(eq(profiles.owner, user.userId))
    .get();
  const orders = await db
    .select()
    .from(tickets)
    .where(eq(tickets.owner, user.userId))
    .orderBy(desc(tickets.created))
    .limit(200);
  return json({
    pub,
    orders: orders.map(clean),
    profile: profile ? JSON.parse(profile.data) : null,
    admin,
    name: user.fullName || "",
    email: user.email,
  });
}
export async function POST(req: Request) {
  if (
    !req.headers.get("content-type")?.startsWith("application/json") ||
    !validOrigin(req)
  )
    return err("Invalid request", 403);
  const raw = await req.text();
  if (raw.length > 350000) return err("Import is too large");
  try {
    const body = JSON.parse(raw),
      { user, admin } = await identity(),
      db = getDb(),
      owner = user?.userId,
      created = Date.now();
    const event = (title: string) =>
      db.insert(history).values({
        id: crypto.randomUUID(),
        actor: owner!,
        created,
        event: title,
      });
    if (body.action === "profile") {
      if (!owner) return err("Sign in first", 401);
      const ids = z.array(key).max(250);
      const data = JSON.stringify(
        z
          .object({
            wish: ids,
            alerts: z
              .array(z.object({ id: key, price: ringgit, stock: amount }))
              .max(250),
          })
          .parse(body.data),
      );
      await db
        .insert(profiles)
        .values({ owner, data })
        .onConflictDoUpdate({ target: profiles.owner, set: { data } });
      return json({ saved: true });
    }
    if (body.action === "catalog" || body.action === "update") {
      if (!admin) return err("Owner access required", 403);
      if (body.action === "catalog") {
        const rows = z.array(product).min(1).max(80).parse(body.products).map(wholeRinggitPrices);
        if (
          rows.some(
            (p) => !p.price && (p.stock || p.was || !p.id.startsWith("ref-")),
          )
        )
          return err("Enter a price before enabling stock or offers.");
        const queries = rows.map((p) => {
          const record = JSON.stringify(p);
          return db
            .insert(catalog)
            .values({ id: p.id, record })
            .onConflictDoUpdate({ target: catalog.id, set: { record } });
        });
        await db.batch([
          event("Edited catalogue: " + rows.map((r) => r.id).join(", ")),
          ...queries,
        ]);
      } else {
        const id = short.parse(body.id),
          row = await db.select().from(tickets).where(eq(tickets.id, id)).get();
        if (
          !row ||
          ![
            ...states,
            ...(["Review", "Question"].includes(row.kind) ? ["Published"] : []),
          ].includes(body.status)
        )
          return err("Invalid status");
        const reply = field.parse(body.reply);
        await db.batch([
          event(id + " • " + body.status),
          db
            .update(tickets)
            .set({ status: body.status, reply })
            .where(eq(tickets.id, id)),
        ]);
      }
      return json({ saved: true });
    }
    if (body.action === "track") {
      const row = await db
        .select()
        .from(tickets)
        .where(eq(tickets.id, short.parse(body.id).toUpperCase()))
        .get();
      if (
        !row ||
        JSON.parse(row.details).email.toLowerCase() !==
          short.parse(body.email).toLowerCase()
      )
        return err("Check your reference and email address.", 404);
      return json({
        status: row.status,
        kind: row.kind,
        id: row.id,
        created: row.created,
      });
    }
    const kind = z
      .enum([
        "Test order",
        "Quotation",
        "Question",
        "Review",
        "Business account",
      ])
      .parse(body.kind);
    const d = input.parse(body.details),
      catalogue = await products();
    if (
      kind === "Test order" &&
      (!d.lines?.length ||
        !d.phone ||
        (!d.pickup && (!d.address || !d.city || !/^\d{5}$/.test(d.code || ""))))
    )
      return err("Complete delivery and contact details.");
    if (["Question", "Quotation", "Review"].includes(kind) && !d.message)
      return err("Please enter a message.");
    if (kind === "Business account" && !d.company)
      return err("Enter your organisation.");
    if (kind === "Review") {
      if (
        !owner ||
        !d.stars ||
        !(
          await db
            .select()
            .from(tickets)
            .where(
              and(
                eq(tickets.owner, owner),
                eq(tickets.kind, "Test order"),
                eq(tickets.status, "Completed"),
              ),
            )
        ).some((o) =>
          JSON.parse(o.details).lines.some((l: any) => l.id === d.product),
        )
      )
        return err(
          "Reviews are open to customers with a completed order for this item.",
          403,
        );
    }
    const quantities = new Map<string, number>();
    const lines = (d.lines || []).map((l) => {
      const p = catalogue.find((p) => p.id === l.id);
      const qty = (quantities.get(l.id) || 0) + l.qty;
      quantities.set(l.id, qty);
      if (
        !p ||
        !p.options.split("|").includes(l.option) ||
        (kind === "Test order" && (!p.price || qty > p.stock))
      )
        throw Error("stock");
      return { ...l, price: p.price, name: p.name };
    });
    const delivery =
      kind === "Test order" ? shipping(d.code || "", !!d.pickup) : 0;
    const total = lines.reduce((a, l) => a + Math.round(l.price * 100) * l.qty, delivery * 100) / 100;
    if (kind === "Test order" && body.total !== total)
      return err("Prices have changed. Refresh your cart.");
    const id =
      "GZ-" +
      crypto.randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase();
    const row = {
      id,
      kind,
      created,
      status: states[0],
      owner: owner || "guest-" + crypto.randomUUID(),
      details: JSON.stringify({ ...d, lines, total, delivery }),
      reply: "",
    };
    await db.insert(tickets).values(row);
    return json(clean(row), 201);
  } catch (e) {
    if (e instanceof z.ZodError || e instanceof SyntaxError)
      return err("Please check the form fields.");
    if ((e as Error).message === "stock")
      return err("Check stock and selected options.");
    return err("Could not save. Please retry.", 500);
  }
}
