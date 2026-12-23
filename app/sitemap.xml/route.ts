import { duvixPath } from "@/lib/duvix";
import { products } from "@/lib/data";
import { productUrl, catUrl, cats } from "@/lib/catalog";
export const dynamic = "force-dynamic";
export async function GET() {
  const links = [
    "/",
    duvixPath,
    ...cats.map((_, i) => catUrl(i)),
    ...(await products()).map(productUrl),
  ];
  return new Response(
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      links
        .map((u) => "<url><loc>https://gitz.my" + u + "</loc></url>")
        .join("") +
      "</urlset>",
    { headers: { "Content-Type": "application/xml" } },
  );
}
