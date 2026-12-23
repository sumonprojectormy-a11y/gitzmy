import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { Buffer } from "node:buffer";
import { lte, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { dealerLimits } from "@/db/schema";
export const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");

const scheme = "scrypt-16384-8-5";
const derive = (password: string, salt: string) =>
  new Promise<Buffer>((resolve, reject) => {
    scrypt(
      password,
      Buffer.from(salt, "hex"),
      32,
      { N: 16384, r: 8, p: 5 },
      (err, key) => (err ? reject(err) : resolve(key)),
    );
  });
export async function passwordRecord(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = await derive(password, salt);
  return [scheme, salt, hash.toString("hex")].join("$");
}

export async function verifyPassword(password: string, record?: string | null) {
  // Unknown email addresses incur the same password hashing cost.
  const [method, salt, expected] = record?.split("$") ?? [];
  const key = await derive(password, salt || randomBytes(16).toString("hex"));
  const valid = timingSafeEqual(
    key,
    expected ? Buffer.from(expected, "hex") : Buffer.alloc(32),
  );
  return valid && method === scheme;
}
async function reserve(key: string, max: number, now: number) {
  const limit = dealerLimits,
    until = now + 15 * 60000;
  const [row] = await getDb()
    .insert(limit)
    .values({ bucket: digest(key), attempts: 1, until })
    .onConflictDoUpdate({
      target: limit.bucket,
      set: {
        attempts: sql`case when ${limit.until}<=${now} then 1 else ${limit.attempts}+1 end`,
        until: sql`case when ${limit.until}<=${now} then ${until} else ${limit.until} end`,
      },
      setWhere: sql`${limit.attempts}<${max} or ${limit.until}<=${now}`,
    })
    .returning({ attempts: limit.attempts });
  return !!row;
}
export async function allowAttempt(
  req: Request,
  action: "register" | "login" | "shop-register" | "shop-login",
  email: string,
) {
  const now = Date.now(),
    ip = req.headers.get("x-real-ip");
  if (
    ip &&
    !(await reserve(
      action + ":network:" + ip,
      action.endsWith("login") ? 65 : 12,
      now,
    ))
  )
    return false;
  if (Math.random() < 0.05)
    await getDb().delete(dealerLimits).where(lte(dealerLimits.until, now));
  return reserve(
    action + ":email:" + email,
    action.endsWith("login") ? 8 : 5,
    now,
  );
}
