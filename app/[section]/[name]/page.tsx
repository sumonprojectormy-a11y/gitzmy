import { cache } from "react";
import Store from "../../store";
import { products } from "@/lib/data";
import { productUrl, catUrl, cats } from "@/lib/catalog";
import { batch, listUrl, meta } from "@/lib/search";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";
type Props = {
  params: Promise<{ section: string; name: string }>;
  searchParams: Promise<{page?:string|string[]}>;
};
const catalogue = cache(() => products());
async function resolve({ params, searchParams }: Props) {
  const { section, name } = await params;
  const path = "/" + section + "/" + name;
  const category = cats.findIndex((_, i) => catUrl(i) === path);
  if (category < 0 && section !== "product") notFound();
  const all = await catalogue();
  if (category < 0) {
    const p = all.find(v => productUrl(v) === path);
    if (!p) notFound();
    return { p, category, path, all, page:1 };
  }
  const raw = (await searchParams).page ?? "1";
  const page = Number(raw);
  if (typeof raw !== "string" || !/^[1-9]\d*$/.test(raw) ||
    (page - 1) * batch >= all.filter(v => v.cat === category).length) notFound();
  return { p:undefined, category, path:listUrl(category,page), all, page };
}
export async function generateMetadata(props: Props) {
  const { p, category, path, page } = await resolve(props);
  return meta(path,p,category,page);
}
export default async function Detail(props: Props) {
  const { path, all } = await resolve(props);
  return <Store all={all} path={path} />;
}
