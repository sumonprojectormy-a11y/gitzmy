import { getDb } from "@/db";
import { catalog } from "@/db/schema";
export { identity } from "@/lib/account";
import { items, type Product } from "./catalog";
import assortment from "./assortment.json";
import mobile from "./mobile.json";
import av from "./av.json";
import galleries from "./projector-galleries.json";
import photos from "./matched.json";
import { duvixPanels } from "./duvix";

// Retain existing IDs, URLs and commercial terms when a model already exists.
const modelPhotos = new Map(Object.entries(photos));
const modelGalleries = new Map(Object.entries(galleries));
const withPhoto = (p: Product): Product => ({
  ...p,
  gallery: modelGalleries.get(p.id) ?? p.gallery,
  img: modelPhotos.get(p.id) ?? p.img,
});
// Carry forward established IDs and URLs for matched configurations.
const mobileById = new Map(mobile.map(p => [p.id, p]));
const legacyIds = new Set(assortment.map(p => p.id));
export const referenceItems: Product[] = [
  ...duvixPanels,
  ...assortment.map(p => mobileById.get(p.id) ?? p),
  ...av,
  ...mobile.filter(p => !legacyIds.has(p.id)),
].map(
  (item) => ({
    ...item,
    was: 0,
    stock: 0,
    warranty: "On request",
    gallery: "gallery" in item && typeof item.gallery === "string" ? item.gallery : "",
    options: "options" in item && typeof item.options === "string" ? item.options : "",
  }),
).map(withPhoto);
const initialProducts = [...items.map(withPhoto), ...referenceItems];
export const permittedImages = new Set(
  [
    ...[...items, ...assortment, ...initialProducts].map((p) => p.img),
    ...initialProducts.flatMap(p => p.gallery.split("|").filter(Boolean)),
  ],
);
// Round unit prices before comparison, cart calculations and checkout.
export function wholeRinggitPrices<T extends Pick<Product, "price" | "was">>(p: T) {
  return { ...p, price: Math.round(p.price), was: Math.round(p.was) };
}

export async function products(admin = false) {
  const data = await getDb().select().from(catalog);
  const merged = new Map(initialProducts.map((x) => [x.id, x]));
  for (const row of data) merged.set(row.id, JSON.parse(row.record) as Product);
  return Array.from(merged.values(), (p) => ({
    ...wholeRinggitPrices(p),
    supplier: admin ? p.supplier : "",
  }));
}
