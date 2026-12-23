import { getDb } from "@/db";
import { catalog } from "@/db/schema";
export { identity } from "@/lib/account";
import { items, type Product } from "./catalog";
import assortment from "./assortment.json";
import { duvixPanels } from "./duvix";
export const referenceItems: Product[] = [...duvixPanels, ...assortment].map(
  (item) => ({
    ...item,
    was: 0,
    stock: 0,
    warranty: "On request",
    gallery: "",
    options: "",
  }),
);
export const permittedImages = new Set(
  [...items, ...referenceItems].map((p) => p.img),
);
export async function products(admin = false) {
  const data = await getDb().select().from(catalog);
  const merged = new Map([...items, ...referenceItems].map((x) => [x.id, x]));
  for (const row of data) merged.set(row.id, JSON.parse(row.record) as Product);
  return Array.from(merged.values()).map((p) =>
    admin ? p : { ...p, supplier: "" },
  );
}
