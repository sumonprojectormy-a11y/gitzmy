"use client";
import { useState } from "react";
import {
  Check,
  Plus,
  ChevronRight,
  ClipboardList,
  MessageCircle,
  Copy,
  Laptop,
  Projector,
  Wallet,
  Layers3,
} from "lucide-react";
import { type Product, type Line, image, money, whatsapp } from "@/lib/catalog";
import { sets } from "@/lib/merchandising";
type Translate = (en: string, ms: string, zh: string) => string;
type CatalogLookup = (id: string) => Product | undefined;
export const ranges = [
  { slug: "under500", min: 1, max: 500 },
  { slug: "500-1499", min: 500, max: 1500 },
  { slug: "1500-2999", min: 1500, max: 3000 },
  { slug: "3000plus", min: 3000, max: Infinity },
];
export function budgetLabel(range: (typeof ranges)[number], tr: Translate) {
  switch (range.min) {
    case 1:
      return tr("Under RM500", "Bawah RM500", "低于 RM500");
    case 500:
      return "RM500–1,499";
    case 1500:
      return "RM1,500–2,999";
    default:
      return "RM3,000+";
  }
}

export function Shortcuts({
  titles,
  open,
}: {
  titles: string[];
  open: (panel: string) => void;
}) {
  const jump = (id: string) =>
    document
      .getElementById(id)
      ?.scrollIntoView({
        block: "start",
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
  const actions = [
    () => open("finder"),
    () => open("projectors"),
    () => jump("budget"),
    () => jump("setups"),
  ];
  return (
    <div className="wrap shortcuts">
      {[Laptop, Projector, Wallet, Layers3].map((Icon, i) => (
        <button key={i} onClick={actions[i]}>
          <Icon />
          <span>{titles[i]}</span>
          <ChevronRight className="tiny" />
        </button>
      ))}
    </div>
  );
}

// Pin coordinates are percentages of each uncropped photograph.
const points: Record<string, [string, number, number][]> = {
  play: [
    ["desktop", 82, 40],
    ["ref-b960d2165f21", 32, 32],
    ["keyboard", 42, 84],
    ["mouse", 68, 79],
  ],
  work: [
    ["air", 23, 59],
    ["ref-1f3dbfa02407", 58, 36],
    ["keyboard", 57, 81],
    ["ref-51e9670da6db", 78, 83],
  ],
  cinema: [
    ["laser", 50.27, 64.5],
    ["headphones", 80.34, 56.75],
    ["controller", 22.16, 88.25],
  ],
};
export function SetupShop({
  tr,
  lang,
  title,
  find,
  visit,
  peek,
  addSet,
}: {
  tr: Translate;
  lang: number;
  title: string;
  find: CatalogLookup;
  visit: (url: string) => void;
  peek: (v: Product) => void;
  addSet: (items: Product[]) => void;
}) {
  const [key, change] = useState("play"),
    [omitted, omit] = useState<string[]>([]);
  const set = sets.find((s) => s.slug === key)!;
  const visible = points[key].flatMap(([id, x, y]) => {
    const p = find(id);
    return p ? [{ p, x, y, active: !omitted.includes(id) }] : [];
  });
  const picked = visible.filter((v) => v.active).map((v) => v.p);
  const toggle = (id: string) =>
    omit((list) =>
      list.includes(id) ? list.filter((x) => x !== id) : [...list, id],
    );
  const estimate = picked.every((p) => p.price > 0)
    ? money(picked.reduce((sum, p) => sum + p.price, 0))
    : tr("On request", "Atas permintaan", "询价");
  return (
    <section className="block wrap setupExplorer" id="setups">
      <div className="sectionHead shelfHeading">
        <h2>{title}</h2>
        <div className="tabs">
          {[sets[1], sets[0], sets[2]].map((s) => (
            <button
              key={s.slug}
              aria-pressed={key === s.slug}
              className={key === s.slug ? "chosen" : ""}
              onClick={() => {
                change(s.slug);
                omit([]);
              }}
            >
              {s.title[lang]}
            </button>
          ))}
        </div>
        <button className="textBtn" onClick={() => visit("/?setup=" + key)}>
          {tr("View collection", "Lihat koleksi", "查看系列")}
          <ChevronRight />
        </button>
      </div>
      <div className="sceneBody">
        <div className="sceneFrame">
          <img
            loading="lazy"
            width="1110"
            height="600"
            alt={set.title[lang]}
            src={
              "/setups/" + (key === "cinema" ? "movie" : set.photo) + ".webp"
            }
          />
          {visible.map(({ p, x, y, active }) => (
            <button
              key={p.id}
              className="scenePin"
              style={{ left: x + "%", top: y + "%" }}
              aria-label={p.name}
              aria-pressed={active}
              title={p.name}
              onClick={() => toggle(p.id)}
            >
              {active ? <Check /> : <Plus />}
            </button>
          ))}
        </div>
        <div className="kit">
          {visible.map(({ p, active }) => (
            <div key={p.id} className="kitLine">
              <label>
                <input
                  type="checkbox"
                  checked={active}
                  aria-label={p.name}
                  onChange={() => toggle(p.id)}
                />
              </label>
              <button onClick={() => peek(p)}>
                <img alt="" loading="lazy" src={image(p.img)} />
                <span>{p.name}</span>
                <span>
                  {p.price
                    ? money(p.price)
                    : tr("On request", "Minta harga", "询价")}
                </span>
              </button>
            </div>
          ))}
          <div className="kitTotal" aria-live="polite">
            <span>
              {tr("Estimated total", "Anggaran jumlah", "预计总额")} (
              {picked.length})
            </span>
            <b>{estimate}</b>
          </div>
          <button
            className="btn"
            disabled={!picked.length}
            onClick={() => addSet(picked)}
          >
            <ClipboardList />
            {tr(
              "Add selection to quote",
              "Tambah pilihan ke sebut harga",
              "将所选商品加入报价单",
            )}
          </button>
        </div>
      </div>
      <small className="sceneHint">
        {tr(
          "Select items in the photo or list to build your quote. Images are illustrative.",
          "Pilih item dalam gambar atau senarai untuk sebut harga. Gambar sebagai ilustrasi.",
          "点击图片或列表中的商品来创建报价单。图片仅供参考。",
        )}
      </small>
    </section>
  );
}

export function QuoteTools({
  lines,
  tr,
  find,
}: {
  lines: Line[];
  tr: Translate;
  find: CatalogLookup;
}) {
  const [copied, copy] = useState("");
  const summary = lines.map((l) => ({ ...l, product: find(l.id)! }));
  const total = summary.reduce((sum, l) => sum + l.qty * l.product.price, 0);
  const partial = summary.some((l) => !l.product.price);
  const message = [
    tr(
      "Hello GITZ.my, could you confirm the price, availability and warranty for these items?",
      "Hai GITZ.my, boleh sahkan harga, stok dan waranti untuk item ini?",
      "您好 GITZ.my，请确认下列商品的价格、库存和保修。",
    ),
    ...summary.map(
      (l) =>
        l.qty +
        " × " +
        l.product.name +
        (l.option ? " (" + l.option + ")" : ""),
    ),
  ].join("\n");
  const url = whatsapp(message);
  async function copyText() {
    try {
      await navigator.clipboard.writeText(message);
      copy(message);
    } catch {
      copy("select");
    }
  }
  return (
    <div className="quoteTools">
      <div className="kitTotal" aria-live="polite">
        <span>
          {partial
            ? tr(
                "Priced items only",
                "Item dengan harga sahaja",
                "仅含有标价的商品",
              )
            : tr("Estimated total", "Anggaran jumlah", "预计总额")}
        </span>
        <b>{total ? money(total) : tr("On request", "Minta harga", "询价")}</b>
      </div>
      <div className="quoteActions">
        <a
          className="btn"
          target="_blank"
          rel="noopener noreferrer"
          href={url.length > 7500 ? whatsapp("") : url}
        >
          <MessageCircle />
          {tr("Ask on WhatsApp", "Tanya di WhatsApp", "WhatsApp 询价")}
        </a>
        <button className="btn outline" onClick={copyText}>
          {copied === message ? <Check /> : <Copy />}
          {copied === message
            ? tr("Copied", "Disalin", "已复制")
            : tr("Copy list", "Salin senarai", "复制清单")}
        </button>
      </div>
      {url.length > 7500 && (
        <small>
          {tr(
            "Copy this long list and paste it into WhatsApp.",
            "Salin senarai panjang ini dan tampal di WhatsApp.",
            "请复制较长的清单并粘贴至 WhatsApp。",
          )}
        </small>
      )}
      {copied === "select" && (
        <textarea
          aria-label={tr("Copy list", "Salin senarai", "复制清单")}
          readOnly
          onFocus={(e) => e.currentTarget.select()}
          value={message}
        />
      )}
    </div>
  );
}
