import type { Product } from "./catalog";

// Match catalogue evidence. Purpose groups can overlap and do not promise installation fit.
export function projectorMatches(
  v: Product,
  purpose: string,
  budget: number,
  resolution: string,
  near: boolean,
): boolean {
  if (v.cat !== 4 || (budget > 0 && (!v.price || v.price > budget)))
    return false;
  const specs = v.specs;
  if (
    near &&
    !/(?:^|\|)Throw:\s*(?:ultra[ -])?short[ -]throw\s*(?:\||$)/i.test(specs)
  )
    return false;
  const value = specs.match(/(?:^|\|)Resolution:\s*([^|]+)/i)?.[1].trim() || "";
  if (
    resolution === "hd" &&
    !/^(?:full hd|fhd|1080p|1920\s*[x×]\s*1080)$/i.test(value)
  )
    return false;
  if (
    resolution === "4k" &&
    !/^(?:4k(?: uhd)?|3840\s*[x×]\s*2160)$/i.test(value)
  )
    return false;
  const use = v.description;
  switch (purpose) {
    case "cinema":
      return (
        /\b(?:cinema|films?|movies?|gaming|console|stream|streaming)\b/i.test(
          use,
        ) || /Platform:\s*Google TV/i.test(specs)
      );
    case "meeting":
      return /\b(?:meetings?|present(?:ation|er)?s?|slides|briefings?|business|training|spreadsheets|reports|workshop|conference)\b/i.test(
        use,
      );
    case "portable":
      return /(?:^|\|)(?:Format:\s*portable|Power:\s*built-in battery)\s*(?:\||$)/i.test(
        specs,
      );
    case "classroom":
      return /\b(?:classroom|teaching|lecture|training)\b/i.test(use);
    default:
      return true;
  }
}
