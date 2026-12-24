import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";

// Keep the source packs out of the client bundle. Only the individual
// content-addressed WebP images are served by the storefront.
for (const pack of readdirSync("vendor/av").filter(name => name.endsWith(".json"))) {
  const images = JSON.parse(readFileSync("vendor/av/" + pack, "utf8"));
  for (const [key, encoded] of Object.entries(images)) {
    const image = Buffer.from(encoded, "base64");
    const hash = createHash("sha256").update(image).digest("hex").slice(0, 16);
    if (key !== "av-" + hash || image.toString("ascii", 8, 12) !== "WEBP")
      throw new Error("Invalid catalogue image in " + pack);
    writeFileSync("public/img/" + key + ".webp", image);
  }
}
