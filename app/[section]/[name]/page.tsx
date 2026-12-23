import Store from "../../store";
import { products } from "@/lib/data";
import { productUrl, catUrl, cats, image, illustration } from "@/lib/catalog";
import { notFound } from "next/navigation";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ section: string; name: string }> };
async function resolve({ params }: Props) {
  const { section, name } = await params,
    path = "/" + section + "/" + name,
    all = await products();
  const p = all.find((v) => productUrl(v) === path),
    category = cats.findIndex((_, i) => catUrl(i) === path);
  if (!p && category < 0) notFound();
  return { p, category, path, all };
}
export async function generateMetadata(props: Props) {
  const { p, category, path } = await resolve(props);
  return {
    title: (p?.name || cats[category][0]) + " | GITZ.my Malaysia",
    description: p
      ? [
          p.name,
          p.description ||
            "Find specifications and request a quote from GITZ.my Malaysia.",
        ].join(" · ")
      : "Shop " + cats[category][0] + " at GITZ.my Malaysia.",
    alternates: { canonical: "https://gitz.my" + path },
  };
}
export default async function Detail(props: Props) {
  const { p, path, all } = await resolve(props);
  const data = p
    ? {
        "@context": "https://schema.org",
        "@type": "Product",
        name: p.name,
        brand: { "@type": "Brand", name: p.brand },
        description: p.description || undefined,
        sku: p.id,
        image: illustration(p) ? undefined : "https://gitz.my" + image(p.img),
      }
    : null;
  return (
    <>
      {data && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(data).replace(/</g, "\\u003c"),
          }}
        />
      )}
      <Store all={all} path={path} />
    </>
  );
}
