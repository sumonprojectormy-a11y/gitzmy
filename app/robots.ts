import type { MetadataRoute } from "next";
import { origin } from "@/lib/search";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: ["/", "/api/image"], disallow: ["/api/"] },
    sitemap: origin + "/sitemap.xml",
  };
}
