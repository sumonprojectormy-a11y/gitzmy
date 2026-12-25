import { mkdirSync } from "node:fs";
import { join, resolve, sep } from "node:path";

// Keep database files and uploads out of the web root. A deployment may supply
// a persistent private directory shared by builds on the same machine.
export function dataDirectory() {
  const custom = process.env.GITZ_DATA_DIR?.trim() ||
    (process.env.VERCEL_ENV === "preview" ? "/tmp/gitz-preview" : undefined);
  // The runtime directory is user data, never a build input.
  const dir = custom
    ? resolve(/* turbopackIgnore: true */ custom)
    : resolve("data");
  for (const reserved of [
    resolve("public"),
    resolve(".next"),
    resolve("node_modules"),
  ]) {
    if (dir === reserved || dir.startsWith(reserved + sep))
      throw new Error(
        "GITZ_DATA_DIR must be a private, writable data directory.",
      );
  }
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  return dir;
}

export function uploadDirectory() {
  const dir = join(dataDirectory(), "uploads");
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  return dir;
}
