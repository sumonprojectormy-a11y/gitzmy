import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";
export const catalog = sqliteTable("catalog", {
  id: text("id").primaryKey(),
  record: text("record").notNull(),
});
export const tickets = sqliteTable("tickets", {
  id: text("id").primaryKey(),
  owner: text("owner").notNull(),
  kind: text("kind").notNull(),
  created: integer("created").notNull(),
  status: text("status").notNull(),
  details: text("details").notNull(),
  reply: text("reply").notNull().default(""),
});
export const profiles = sqliteTable("profiles", {
  owner: text("owner").primaryKey(),
  data: text("data").notNull(),
});
export const history = sqliteTable("history", {
  id: text("id").primaryKey(),
  actor: text("actor").notNull(),
  event: text("event").notNull(),
  created: integer("created").notNull(),
});

// A dealer identity is independent of public shoppers and store administrators.
// Legacy applications cannot be claimed by registering with their email.
export const dealers = sqliteTable("dealer_applications", {
  id: text("id").primaryKey(),
  owner: text("owner").notNull().unique(),
  email: text("email").notNull(),
  loginEmail: text("login_email").unique(),
  passwordHash: text("password_hash"),
  sessionVersion: integer("session_version").notNull().default(0),
  company: text("company").notNull(),
  registration: text("registration").notNull(),
  contact: text("contact").notNull(),
  phone: text("phone").notNull(),
  status: text("status", {
    enum: ["pending", "approved", "declined", "revoked"],
  }).notNull(),
  created: integer("created").notNull(),
  updated: integer("updated").notNull(),
});

// One versioned price book makes a multi-product CSV update atomic. All
// monetary values in its SKU map are integer sen. Public product rows are separate.
export const dealerBooks = sqliteTable("dealer_price_books", {
  id: text("id").primaryKey(),
  amounts: text("amounts").notNull(),
  revision: integer("revision").notNull(),
  updated: integer("updated").notNull(),
});

export const dealerSessions = sqliteTable(
  "dealer_sessions",
  {
    digest: text("digest").primaryKey(),
    dealerId: text("dealer_id")
      .notNull()
      .references(() => dealers.id, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    expires: integer("expires").notNull(),
  },
  (table) => [index("dealer_sessions_expiry").on(table.expires)],
);

export const dealerLimits = sqliteTable(
  "dealer_limits",
  {
    bucket: text("bucket").primaryKey(),
    attempts: integer("attempts").notNull(),
    until: integer("until").notNull(),
  },
  (table) => [index("dealer_rate_expiry").on(table.until)],
);

export const customers = sqliteTable("customers", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  created: integer("created").notNull(),
});
export const shopSessions = sqliteTable(
  "shop_sessions",
  {
    digest: text("digest").primaryKey(),
    account: text("account").notNull(),
    expires: integer("expires").notNull(),
  },
  (table) => [index("shop_sessions_expiry").on(table.expires)],
);
