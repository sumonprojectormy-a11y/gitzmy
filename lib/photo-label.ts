import type { Product } from "./catalog";

type Translate = (en: string, ms: string, zh: string) => string;

// Portable labels for catalogue views where the full photo note is absent.
export const photoKind = (p: Product) =>
  "photoKind" in p && typeof p.photoKind === "string" ? p.photoKind : "";

export function photoLabelForKind(p: Product, t: Translate = en => en) {
  switch (photoKind(p)) {
    case "packaging": return t("Packaging photo", "Foto bungkusan", "包装实拍");
    case "family": return t("SQ2 series reference", "Foto rujukan siri SQ2", "SQ2 系列参考图");
    case "comparison": return t("X5i for comparison", "X5i untuk perbandingan", "X5i 对比图");
    case "reference": return t("Reference photo only", "Foto rujukan sahaja", "仅为参考图");
    default: return "";
  }
}
