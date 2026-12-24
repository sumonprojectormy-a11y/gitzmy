import { panelAliases } from "./duvix";
import { cats, type Product } from "./catalog";

export const departments = [
  [0, 1, 2, 3, 4, 5, 6, 7],
  [14, 8, 9, 13, 11, 19, 18, 21],
  [15, 16, 12, 20, 10, 17, 22, 23],
  [4, 24, 25, 26, 27, 28, 5, 21],
];
export const sets = [
  {
    slug: "work",
    title: ["Work & study", "Kerja & belajar", "办公与学习"],
    hint: [
      "Laptops, monitors & printing",
      "Komputer riba, monitor & pencetak",
      "笔记本、显示器和打印机",
    ],
    photo: "office",
    match: (v: Product) =>
      [0, 1, 3, 11, 14, 15, 16].includes(v.cat) &&
      !/gaming|RTX|ROG|Legion|TUF|Predator/i.test(v.name + v.specs),
  },
  {
    slug: "play",
    title: ["Gaming room", "Bilik permainan", "电竞空间"],
    hint: [
      "Gaming PCs, displays & gear",
      "PC permainan, monitor & aksesori",
      "游戏电脑、显示器和外设",
    ],
    photo: "gaming",
    match: (v: Product) =>
      v.cat === 6 ||
      ([0, 1, 2, 3, 5, 7, 15, 16, 22, 23].includes(v.cat) &&
        /gaming|RTX|ROG|Legion|TUF|Predator|Razer|GeForce|RGB/i.test(
          v.name + v.specs,
        )),
  },
  {
    slug: "cinema",
    title: ["Home cinema", "Pawagam rumah", "家庭影院"],
    hint: [
      "Projectors, audio & displays",
      "Projektor, audio & paparan",
      "投影机、音响和屏幕",
    ],
    photo: "cinema",
    match: (v: Product) =>
      v.cat === 4 || v.cat === 24 ||
      ([5, 21].includes(v.cat) &&
        !/headset|signage|interactive/i.test(v.specs)),
  },
];
export const wordmarkWidths: Record<string, number> = {
  ASUS: 96,
  DUVIX: 107,
  Apple: 35,
  Epson: 90,
  Sony: 97,
  LG: 62,
  Logitech: 54,
  Xbox: 36,
  SanDisk: 96,
  "TP-Link": 36,
  Acer: 85,
  HP: 42,
  Samsung: 99,
  Dell: 48,
  Lenovo: 94,
  MSI: 47,
  Razer: 47,
  Garmin: 92,
  QNAP: 91,
};
export const priorityBrands = [
  "Acer",
  "Epson",
  "GITZ",
  "DUVIX",
  "ASUS",
  "Apple",
  "Lenovo",
  "HP",
  "Samsung",
  "Dell",
  "Sony",
  "MSI",
  "LG",
  "Logitech",
  "Razer",
  "SanDisk",
  "TP-Link",
  "Garmin",
  "QNAP",
  "Xbox",
];
export function mix(list: Product[], limit: number) {
  const result: Product[] = [];
  const images = new Set<string>();
  for (const p of list) {
    if (images.has(p.img)) continue;
    result.push(p);
    images.add(p.img);
    if (result.length >= limit) return result;
  }
  return [...result, ...list.filter((v) => !result.includes(v))].slice(
    0,
    limit,
  );
}
export const normal = (s: string) =>
  s.toLowerCase().replace(/[^\p{L}\d]+/gu, "");
export const searchIndex = (p: Product) =>
  normal(
    [
      p.name,
      p.brand,
      p.specs,
      p.options,
      p.description,
      ...cats[p.cat].slice(0, 3),
      p.id,
      panelAliases(p),
    ].join(" "),
  );
export function isMatch(v: Product, query: string, index: string) {
  const filter = query.match(
    /(?:under|below|less than|bawah|kurang daripada|<|最多)\s*(?:rm\s*)?([0-9,]+)/i,
  );
  if (filter) {
    if (!v.price || v.price > Number(filter[1].replaceAll(",", "")))
      return false;
    query = query.replace(filter[0], "");
  }
  return query
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .every((word) => {
      let key = normal(word);
      if (
        (key === "pc" && v.cat === 1) ||
        (key === "mouse" && v.cat === 16) ||
        (key === "ssd" && v.cat === 12 && v.img === "ssdnvme") ||
        (key === "gaming" && v.cat === 6)
      )
        return true;
      return index.includes(key);
    });
}
