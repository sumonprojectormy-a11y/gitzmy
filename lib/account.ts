import { cookies } from "next/headers";
import { randomBytes, timingSafeEqual, createHmac } from "node:crypto";
import { eq, and, gt, lte } from "drizzle-orm";
import { getDb } from "@/db";
import { customers, shopSessions } from "@/db/schema";
import { digest } from "./credentials";

const cookieName = "__Host-gitz-store";
const duration = 8 * 3600;
const cookieFlags = "; HttpOnly; Secure; SameSite=Lax; Path=/";
export const clearStoreCookie = cookieName + "=; Max-Age=0" + cookieFlags;
export function ownerEmail() {
  return process.env.GITZ_ADMIN_EMAIL?.trim().toLowerCase() || "";
}
function configured() {
  const secret = process.env.GITZ_ADMIN_PASSWORD || "";
  return !!ownerEmail() && secret.trim().length >= 16 && secret.length <= 128;
}
export function ownerPasswordMatches(password: string) {
  return (
    configured() &&
    timingSafeEqual(
      Buffer.from(digest(password)),
      Buffer.from(digest(process.env.GITZ_ADMIN_PASSWORD!)),
    )
  );
}
// Owner sessions are tied to the configured credentials, so rotating either
// setting invalidates older sessions. A customer registration never grants this role.
function sessionKey(token: string) {
  if (token.startsWith("owner.")) {
    if (!configured()) return null;
    return createHmac("sha256", process.env.GITZ_ADMIN_PASSWORD!)
      .update(ownerEmail() + "\0" + token)
      .digest("hex");
  }
  return digest(token);
}
async function currentSession() {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token || !/^(owner|shop)\.[0-9a-f]{64}$/.test(token)) return null;
  return sessionKey(token);
}
export async function closeStoreSession() {
  const key = await currentSession();
  if (key)
    await getDb().delete(shopSessions).where(eq(shopSessions.digest, key));
}
export async function openStoreSession(account: string) {
  const token =
    (account === "owner" ? "owner." : "shop.") +
    randomBytes(32).toString("hex");
  const key = sessionKey(token);
  if (!key) throw Error("Owner access has not been configured");
  await closeStoreSession();
  const now = Date.now();
  await getDb().delete(shopSessions).where(lte(shopSessions.expires, now));
  await getDb()
    .insert(shopSessions)
    .values({ account, digest: key, expires: now + duration * 1000 });
  return cookieName + "=" + token + "; Max-Age=" + duration + cookieFlags;
}
export async function identity() {
  const guest = { user: null, admin: false };
  const key = await currentSession();
  if (!key) return guest;
  const session = await getDb()
    .select({ account: shopSessions.account })
    .from(shopSessions)
    .where(
      and(eq(shopSessions.digest, key), gt(shopSessions.expires, Date.now())),
    )
    .get();
  if (!session) return guest;
  if (session.account === "owner" && configured())
    return {
      user: {
        userId: "owner",
        email: ownerEmail(),
        fullName: "GITZ Store Owner",
      },
      admin: true,
    };
  const user = await getDb()
    .select({
      userId: customers.id,
      email: customers.email,
      fullName: customers.name,
    })
    .from(customers)
    .where(eq(customers.id, session.account))
    .get();
  if (!user || user.email === ownerEmail()) return guest;
  return { user, admin: false };
}
