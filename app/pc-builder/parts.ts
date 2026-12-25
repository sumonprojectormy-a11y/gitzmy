import type { Product } from "../../lib/catalog";
export type Part = {
  id: string;
  name: string;
  socket?: string;
  ram?: string;
  p?: Product;
};
export type Picked = { id: string; qty: number; option: string };
export type Build = Record<string, Picked>;
export const slots = [
  "cpu",
  "board",
  "ram",
  "disk",
  "power",
  "case",
  "gpu",
  "cool",
  "fan",
  "second",
  "screen",
  "keys",
  "mouse",
] as const;
export type Slot = (typeof slots)[number];
function classify(p: Product): Slot | undefined {
  const n = p.name + " " + p.specs;
  if (p.cat === 3) return "screen";
  if (p.cat === 15 || p.id === "keyboard") return "keys";
  if (p.cat === 16 || p.id === "mouse") return "mouse";
  if (p.cat === 23 && !/accent|lighting panel|accessor/i.test(n)) return "case";
  if (p.cat === 17 && /power supply|\bPSU\b/i.test(n)) return "power";
  if (p.cat === 22 && /case fan/i.test(n)) return "fan";
  if (p.cat === 22 && /cpu cool|liquid cool|\bAIO\b/i.test(n)) return "cool";
  if (p.cat !== 2 || /notebook|laptop|SO[- ]?DIMM|portable|external/i.test(n))
    return;
  if (/motherboard|mainboard/i.test(n)) return "board";
  if (/graphics? card|geforce|radeon RX/i.test(n)) return "gpu";
  if (/\b(SSD|HDD|NVMe)\b/i.test(n)) return "disk";
  if (/\b(RAM|UDIMM)\b|Type:Memory/i.test(n)) return "ram";
  if (/Type:(processor|CPU)\b|Ryzen [3579]|Intel Core/i.test(n)) return "cpu";
}
export function catalog(all: Product[]) {
  const groups = new Map<Slot, Part[]>(slots.map((s) => [s, []]));
  for (const p of all) {
    const s = classify(p);
    if (!s) continue;
    const n = (p.name + " " + p.specs).toUpperCase();
    let socket = n
      .match(/\b(AM[45]|LGA\s?(?:1200|1700|1851))\b/)?.[1]
      .replace(" ", "");
    let ram = n.match(/\bDDR[45]\b/)?.[0];
    if (s === "board") {
      if (/\bB550/.test(n)) socket = "AM4";
      if (/\bB650/.test(n)) socket = "AM5";
      if (/\bB760/.test(n)) socket = "LGA1700";
      if (/\bB860/.test(n)) socket = "LGA1851";
      if (/\bD4\b/.test(n)) ram = "DDR4";
      if (/B760-F GAMING/.test(n)) ram = "DDR5";
    }
    if (s === "board" || s === "cpu") {
      if (socket === "AM4" || socket === "LGA1200") ram = "DDR4";
      if (socket === "AM5" || socket === "LGA1851") ram = "DDR5";
    }
    groups.get(s)!.push({ id: p.id, name: p.name, p, socket, ram });
  }
  for (const [socket, model, ram] of [
    ["AM5", "AMD Ryzen 5 7600", "DDR5"],
    ["AM5", "AMD Ryzen 7 9700X", "DDR5"],
    ["AM4", "AMD Ryzen 5 5600", "DDR4"],
    ["LGA1700", "Intel Core i5-12400", ""],
    ["LGA1851", "Intel Core Ultra 5 245K", "DDR5"],
    ["LGA1200", "Intel Core i5-10400", "DDR4"],
  ]) {
    groups.get("cpu")!.push({ id: "ask-" + model, socket, name: model, ram });
  }
  for (const ram of ["DDR4", "DDR5"])
    for (const size of [
      "16 GB (2 × 8 GB)",
      "32 GB (2 × 16 GB)",
      "64 GB (2 × 32 GB)",
    ]) {
      const name = ram + " " + size + " UDIMM";
      groups.get("ram")!.push({ id: "ask-" + name, name, ram });
    }
  for (const name of [
    "512 GB NVMe M.2 SSD",
    "1 TB NVMe M.2 SSD",
    "2 TB NVMe M.2 SSD",
    "4 TB SATA HDD",
  ])
    groups.get("disk")!.push({ id: "ask-" + name, name });
  groups.set("second", groups.get("disk")!);
  return groups;
}
export function conflict(
  s: Slot,
  x: Part,
  current: Partial<Record<Slot, Part>>,
) {
  const b = { ...current, [s]: x };
  const clash = (a?: string, c?: string) =>
    a && c && a !== c ? a + " ≠ " + c : "";
  return (
    clash(b.cpu?.socket, b.board?.socket) ||
    clash(b.board?.ram, b.ram?.ram) ||
    clash(b.cpu?.ram, b.ram?.ram) ||
    clash(b.cpu?.ram, b.board?.ram)
  );
}
export function restore(raw: string, groups: ReturnType<typeof catalog>) {
  const data = JSON.parse(raw),
    build: Build = {},
    selected: Partial<Record<Slot, Part>> = {};
  for (const s of slots) {
    const item = data[s];
    if (!item) continue;
    const x = groups.get(s)!.find((x) => x.id === item.id);
    if (
      !x ||
      conflict(s, x, selected) ||
      !(x.p?.options || "").split("|").includes(item.option) ||
      !Number.isInteger(item.qty) ||
      item.qty < 1 ||
      item.qty > (["fan", "screen"].includes(s) ? 8 : 1)
    )
      throw Error();
    build[s] = { id: x.id, qty: item.qty, option: item.option };
    selected[s] = x;
  }
  return build;
}
