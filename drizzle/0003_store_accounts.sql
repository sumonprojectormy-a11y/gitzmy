CREATE TABLE customers (
 id TEXT PRIMARY KEY NOT NULL,
 name TEXT NOT NULL,
 email TEXT UNIQUE NOT NULL,
 password_hash TEXT NOT NULL,
 created INTEGER NOT NULL
);
CREATE TABLE shop_sessions (
 digest TEXT PRIMARY KEY NOT NULL,
 account TEXT NOT NULL,
 expires INTEGER NOT NULL
);
CREATE INDEX shop_sessions_expiry ON shop_sessions(expires);
