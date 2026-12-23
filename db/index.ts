import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { drizzle } from "drizzle-orm/sqlite-proxy";
import { dataDirectory } from "@/lib/storage";
import * as schema from "./schema";

function transaction<T>(db: DatabaseSync, work: () => T): T {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = work();
    db.exec("COMMIT");
    return result;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}

function migrate(db: DatabaseSync) {
  const folder = join(process.cwd(), "drizzle");
  const files = readdirSync(folder)
    .filter((file) => /^\d{4}_[a-z0-9_-]+\.sql$/.test(file))
    .sort();
  if (!files.length)
    throw new Error("Database migrations are missing from the deployment.");
  transaction(db, () => {
    db.exec(
      "CREATE TABLE IF NOT EXISTS gitz_migrations (file TEXT PRIMARY KEY, applied_at INTEGER NOT NULL)",
    );
    const check = db.prepare("SELECT file FROM gitz_migrations WHERE file = ?");
    const record = db.prepare(
      "INSERT INTO gitz_migrations(file, applied_at) VALUES (?,?)",
    );
    for (const file of files) {
      if (check.get(file)) continue;
      db.exec(readFileSync(join(folder, file), "utf8"));
      record.run(file, Date.now());
    }
  });
}

function connect() {
  const db = new DatabaseSync(join(dataDirectory(), "gitz.sqlite"));
  try {
    db.exec(
      "PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;",
    );
    migrate(db);
  } catch (e) {
    db.close();
    throw e;
  }
  // Drizzle's proxy expects positional columns, including for joined selects.
  // Each batch runs synchronously inside one SQLite transaction.
  function execute(
    sql: string,
    params: SQLInputValue[],
    method: "run" | "all" | "values" | "get",
  ) {
    const statement = db.prepare(sql);
    if (method === "run") {
      statement.run(...params);
      return { rows: [] };
    }
    statement.setReturnArrays(true);
    if (method === "get")
      return { rows: statement.get(...params) as unknown as unknown[] };
    return { rows: statement.all(...params) as unknown as unknown[][] };
  }
  return drizzle(
    async (sql, params, method) => execute(sql, params, method),
    async (batch) =>
      transaction(db, () =>
        batch.map((q) => execute(q.sql, q.params, q.method)),
      ),
    { schema },
  );
}
const globalStore = globalThis as typeof globalThis & {
  gitzDb?: ReturnType<typeof connect>;
};
export function getDb() {
  return (globalStore.gitzDb ??= connect());
}
