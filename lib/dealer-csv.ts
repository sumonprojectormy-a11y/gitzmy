export type PriceRow = {
  id: string;
  name: string;
  brand: string;
  category: string;
  sen: number | null;
};

const money = new Intl.NumberFormat("en-MY", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const dealerMoney = (sen: number): string =>
  "RM " + money.format(sen / 100);

export function parseMYR(s: string): number {
  const value = s.trim().replace(/^RM\s*/i, "");
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(value))
    throw new Error("Enter a price in MYR with up to two decimal places.");
  const [whole, fraction = ""] = value.replaceAll(",", "").split(".");
  const sen = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (sen < 1 || sen > 999999999)
    throw new Error("Price must be between RM 0.01 and RM 9,999,999.99.");
  return sen;
}

const columns = ["id", "dealer_price_myr", "name", "brand", "category"];
// Quoting alone does not prevent a spreadsheet from interpreting a formula.
const safeText = (s: string) =>
  /^[\t\r\n]|^\s*[=+@\-＝＋＠－]/u.test(s) ? "'" + s : s;
const cell = (s: string) => '"' + safeText(s).replaceAll('"', '""') + '"';

export function priceCSV(rows: PriceRow[], template = false): string {
  const lines = rows.map(({ id, name, brand, category, sen }) => {
    const amount =
      sen === null ? (template ? "" : "On request") : (sen / 100).toFixed(2);
    return [id, amount, name, brand, category].map(cell).join(",");
  });
  return "\uFEFF" + [columns.join(","), ...lines].join("\r\n") + "\r\n";
}

// Accept CRLF, LF and CR files. Track physical line numbers even within a quoted field.
function* records(text: string) {
  let row: string[] = [];
  let value = "";
  let line = 1;
  let start = 1;
  let quoted = false;
  let closed = false;
  for (let i = text.charCodeAt(0) === 0xfeff ? 1 : 0; i < text.length; i++) {
    const c = text[i];
    const end = c === "\n" || c === "\r";
    if (end) {
      if (c === "\r" && text[i + 1] === "\n") i++;
      line++;
    }
    if (quoted) {
      if (c !== '"') value += end ? "\n" : c;
      else if (text[i + 1] === '"') {
        value += '"';
        i++;
      } else {
        quoted = false;
        closed = true;
      }
    } else if (end || c === ",") {
      row.push(value.trim());
      if (row.length > columns.length)
        throw new Error("Line " + start + " has too many columns.");
      if (end) {
        if (row.length !== 1 || row[0] || closed) yield { line: start, row };
        row = [];
        start = line;
      }
      value = "";
      closed = false;
    } else if (closed || (c === '"' && value.length)) {
      throw new Error("Line " + start + " has an invalid quoted field.");
    } else if (c === '"') quoted = true;
    else value += c;
  }
  if (quoted) throw new Error("Line " + start + " has an unclosed quote.");
  if (row.length || value.trim() || closed)
    yield { line: start, row: [...row, value.trim()] };
}

export function readPriceCSV(
  text: string,
  rows: PriceRow[],
): { id: string; sen: number }[] {
  const products = new Map(rows.map(({ id }) => [safeText(id), id]));
  const seen = new Set<string>();
  const updates: { id: string; sen: number }[] = [];
  let width = 0;
  for (const { line, row } of records(text)) {
    if (!width) {
      if (
        ![2, columns.length].includes(row.length) ||
        !row.every((s, i) => s.toLowerCase() === columns[i])
      )
        throw new Error(
          "Line " +
            line +
            " must use the template header or id,dealer_price_myr.",
        );
      width = row.length;
      continue;
    }
    if (row.length !== width)
      throw new Error("Line " + line + " must have " + width + " columns.");
    const id = products.get(row[0]);
    if (!id)
      throw new Error("Line " + line + " has a missing or unknown product ID.");
    if (seen.has(id))
      throw new Error("Line " + line + " repeats product ID " + id + ".");
    seen.add(id);
    if (!row[1]) continue;
    try {
      updates.push({ id, sen: parseMYR(row[1]) });
    } catch (err) {
      throw new Error(
        "Line " + line + " (" + id + "). " + (err as Error).message,
      );
    }
  }
  if (!width)
    throw new Error("The CSV is empty. Use the dealer price template.");
  return updates;
}
