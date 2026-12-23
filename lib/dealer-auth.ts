import { createHash, randomBytes } from "node:crypto";
import { verifyPassword } from "./credentials";
import { and, eq, gt, lte } from "drizzle-orm";
import { getDb } from "@/db";
import { dealers, dealerLimits, dealerSessions } from "@/db/schema";

// Dealer credentials grant no privileges in the admin or customer account system.
const sessionName = "__Host-gitz-dealer";
const probeName = "__Host-gitz-dealer-check";
const duration = 8 * 60 * 60;
const attributes = "; Path=/; Secure; HttpOnly; SameSite=Strict";
const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");
const cookie = (req: Request, name: string) =>
  req.headers
    .get("cookie")
    ?.split(";")
    .map((x) => x.trim())
    .find((x) => x.startsWith(name + "="))
    ?.slice(name.length + 1);
export const guestCookie = probeName + "=1; Max-Age=1800" + attributes;
export const clearCookie = sessionName + "=; Max-Age=0" + attributes;
function tokenHash(req: Request) {
  const value = req.headers.get("x-dealer-session") ?? cookie(req, sessionName);
  return value && /^[a-f0-9]{64}$/.test(value) ? digest(value) : null;
}
export async function dealerAccount(req: Request) {
  const hash = tokenHash(req);
  if (!hash) return undefined;
  return getDb()
    .select({
      id: dealers.id,
      email: dealers.loginEmail,
      company: dealers.company,
      status: dealers.status,
      expires: dealerSessions.expires,
    })
    .from(dealerSessions)
    .innerJoin(dealers, eq(dealers.id, dealerSessions.dealerId))
    .where(
      and(
        eq(dealerSessions.digest, hash),
        gt(dealerSessions.expires, Date.now()),
        eq(dealerSessions.version, dealers.sessionVersion),
      ),
    )
    .get();
}
export async function endSession(req: Request) {
  const hash = tokenHash(req);
  if (hash)
    await getDb().delete(dealerSessions).where(eq(dealerSessions.digest, hash));
}
async function startSession(req: Request, dealerId: string, version: number) {
  const token = randomBytes(32).toString("hex");
  const now = Date.now(),
    expires = now + duration * 1000;
  await endSession(req);
  await getDb().delete(dealerSessions).where(lte(dealerSessions.expires, now));
  await getDb()
    .insert(dealerSessions)
    .values({ digest: digest(token), dealerId, version, expires });
  // Prefer HttpOnly cookies. In embedded browsers that block cookies, keep a
  // one-session bearer in page memory only. Never write a token to web storage.
  const acceptsCookies = cookie(req, probeName) === "1";
  return {
    cookie: sessionName + "=" + token + "; Max-Age=" + duration + attributes,
    result: acceptsCookies ? { ok: true } : { ok: true, token },
  };
}

export async function authenticate(
  req: Request,
  email: string,
  password: string,
) {
  const match = await getDb()
    .select({
      id: dealers.id,
      record: dealers.passwordHash,
      version: dealers.sessionVersion,
    })
    .from(dealers)
    .where(eq(dealers.loginEmail, email))
    .get();
  const valid = await verifyPassword(password, match?.record);
  if (!valid || !match) return null;
  await getDb()
    .delete(dealerLimits)
    .where(eq(dealerLimits.bucket, digest("login:email:" + email)));
  return startSession(req, match.id, match.version);
}
