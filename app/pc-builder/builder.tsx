"use client";
import { useState, useMemo, useRef, useEffect } from "react";
import {
  Cpu,
  CircuitBoard,
  MemoryStick,
  HardDrive,
  Zap,
  PcCase,
  Gpu,
  Fan,
  Monitor,
  Keyboard,
  Mouse,
  Plus,
  X,
  Link2,
  Printer,
  ArrowRight,
  ShoppingCart,
  ShieldCheck,
  Check,
  Trash2,
  RotateCcw,
  Search,
} from "lucide-react";
import {
  money,
  image,
  illustration,
  productUrl,
  type Product,
  type Line,
} from "../../lib/catalog";
import {
  catalog,
  slots,
  restore,
  conflict,
  type Part,
  type Slot,
  type Build,
} from "./parts";
import "./builder.css";

function Photo({ p, Icon }: { p: Product; Icon: typeof Cpu }) {
  const [broken, fail] = useState(false);
  return broken || illustration(p) ? (
    <Icon />
  ) : (
    <img loading="lazy" src={image(p.img)} alt="" onError={() => fail(true)} />
  );
}
const key = "gitz.pc.v1";
const icons = [
  Cpu,
  CircuitBoard,
  MemoryStick,
  HardDrive,
  Zap,
  PcCase,
  Gpu,
  Fan,
  Fan,
  HardDrive,
  Monitor,
  Keyboard,
  Mouse,
];
type Props = {
  all: Product[];
  tr: (a: string, b: string, c: string) => string;
  quote: (l: Line[], note: string) => void;
  cart: (l: Line[]) => void;
};
export default function Builder({ all, tr: t, quote, cart }: Props) {
  const labels = [
    t("Processor", "Pemproses", "处理器"),
    t("Motherboard", "Papan induk", "主板"),
    t("Memory", "Memori", "内存"),
    t("Storage", "Storan", "存储"),
    t("Power supply", "Bekalan kuasa", "电源"),
    t("PC case", "Casis PC", "机箱"),
    t("Graphics card", "Kad grafik", "显卡"),
    t("CPU cooler", "Penyejuk CPU", "CPU 散热器"),
    t("Case fans", "Kipas casis", "机箱风扇"),
    t("Extra storage", "Storan tambahan", "额外存储"),
    t("Monitor", "Monitor", "显示器"),
    t("Keyboard", "Papan kekunci", "键盘"),
    t("Mouse", "Tetikus", "鼠标"),
  ];
  const label = (s: Slot) => labels[slots.indexOf(s)];
  const groups = useMemo(() => catalog(all), [all]);
  const [build, set] = useState<Build>({}),
    [active, focus] = useState<Slot>("cpu"),
    [query, search] = useState(""),
    [sort, order] = useState(""),
    [budget, limit] = useState(""),
    [notice, say] = useState(""),
    [link, show] = useState(""),
    [shared, preview] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const invalid = t(
    "Some parts are unavailable. Start a new build.",
    "Sesetengah komponen tidak tersedia. Mulakan semula.",
    "部分配件不可用，请重新开始。",
  );
  useEffect(() => {
    const data = new URLSearchParams(location.search).get("build");
    preview(data !== null);
    try {
      set(restore(data ?? localStorage.getItem(key) ?? "{}", groups));
    } catch {
      say(invalid);
    }
  }, [groups]);
  function update(b: Build) {
    set(b);
    show("");
    say("");
    if (!shared)
      try {
        localStorage.setItem(key, JSON.stringify(b));
      } catch {
        say(
          t(
            "Storage unavailable. Copy a link to save.",
            "Storan tidak tersedia. Salin pautan.",
            "无法保存，请复制链接。",
          ),
        );
      }
  }
  const chosen: Partial<Record<Slot, Part>> = {};
  let total = 0,
    pending = 0,
    core = 0;
  const lines: Line[] = [],
    requests: string[] = [];
  for (const [i, s] of slots.entries()) {
    const l = build[s],
      x = l && groups.get(s)!.find((x) => x.id === l.id);
    if (!x) continue;
    chosen[s] = x;
    if (i < 6) core++;
    if (x.p) {
      const existing = lines.find(
        (a) => a.id === l.id && a.option === l.option,
      );
      if (existing) existing.qty += l.qty;
      else lines.push({ ...l });
    } else requests.push(label(s) + ": " + x.name);
    if (x.p?.price && x.p.price > 0) total += x.p.price * l.qty;
    else pending++;
  }
  const count = Object.keys(chosen).length;
  const canBuy =
    count > 0 &&
    !pending &&
    lines.every((l) =>
      all.some(
        (p) =>
          p.id === l.id &&
          p.stock >=
            lines.filter((y) => y.id === p.id).reduce((n, y) => n + y.qty, 0),
      ),
    );
  const ask = t("Price on request", "Harga atas permintaan", "请询价");
  const review = t(
    "Confirm BIOS, cooling, power, graphics and physical fit with GITZ before ordering.",
    "Sahkan BIOS, penyejukan, kuasa, grafik dan saiz dengan GITZ sebelum memesan.",
    "下单前请向 GITZ 确认 BIOS、散热、供电、显卡及尺寸。",
  );
  const quoteText = t("Request a quote", "Minta sebut harga", "索取报价");
  const cost = (x: Part, n = 1) =>
    x.p && x.p.price > 0 ? money(x.p.price * n) : ask;
  const summary = t("Build summary", "Ringkasan binaan", "配置摘要");
  const note = [
    t(
      "Custom PC • Please check compatibility and availability.",
      "PC khas • Sila semak keserasian dan ketersediaan.",
      "定制电脑 • 请确认兼容性和库存。",
    ),
    ...requests,
    ...(+budget > 0
      ? [t("Budget", "Bajet", "预算") + " " + money(+budget)]
      : []),
  ].join("\n");
  const options = groups
    .get(active)!
    .filter((x) =>
      [x.name, x.p?.specs, x.socket, x.ram]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
    );
  if (sort)
    options.sort((a, b) =>
      !a.p?.price
        ? 1
        : !b.p?.price
          ? -1
          : (a.p.price - b.p.price) * (sort === "asc" ? 1 : -1),
    );
  async function share() {
    const url =
      location.origin +
      "/pc-builder?build=" +
      encodeURIComponent(JSON.stringify(build));
    try {
      await navigator.clipboard.writeText(url);
      say(t("Build link copied", "Pautan disalin", "链接已复制"));
    } catch {
      show(url);
    }
  }
  const Icon = icons[slots.indexOf(active)];
  return (
    <div className="wrap pcb">
      <div className="pcHero">
        <div>
          <span>
            GITZ.my &nbsp; / &nbsp;{" "}
            {t("CUSTOM SYSTEMS", "SISTEM KHAS", "定制系统")}
          </span>
          <h1>
            {t("PC Builder", "Pembina PC", "自选装机")}
            <b>.</b>
          </h1>
          <p>
            {t(
              "Choose your parts and track your budget in ringgit.",
              "Pilih komponen dan pantau bajet dalam ringgit.",
              "自由选择配件，实时掌握马币预算。",
            )}
          </p>
        </div>
        <div className="pcChip" aria-hidden>
          <Cpu />
        </div>
      </div>
      {shared && (
        <p className="pcShare">
          {t(
            "Shared build • Your saved build is unchanged.",
            "Binaan dikongsi • Binaan asal tidak berubah.",
            "分享配置 • 本地配置保持不变。",
          )}{" "}
          <a href="/pc-builder">{t("My build", "Binaan saya", "我的配置")} →</a>
        </p>
      )}
      <div className="pcGrid">
        <div>
          {[0, 6, 10].map((start, g) => (
            <section className="pcBox" key={start}>
              <h2>
                <span>0{g + 1}</span>
                {
                  [
                    t("Core components", "Komponen utama", "核心组件"),
                    t(
                      "Graphics & expansion",
                      "Grafik & tambahan",
                      "显卡与扩展",
                    ),
                    t("Peripherals", "Peranti tambahan", "外设"),
                  ][g]
                }
              </h2>
              {slots.slice(start, [6, 10, 13][g]).map((s) => {
                const x = chosen[s],
                  I = icons[slots.indexOf(s)],
                  l = build[s];
                return (
                  <div className={"pcRow " + (x ? "filled" : "")} key={s}>
                    <div className="pcIcon">
                      {x?.p ? <Photo key={x.id} p={x.p} Icon={I} /> : <I />}
                    </div>
                    <div className="pcInfo">
                      <strong>{label(s)}</strong>
                      {x ? (
                        <>
                          {x.p ? (
                            <a href={productUrl(x.p)}>{x.name}</a>
                          ) : (
                            <div>{x.name}</div>
                          )}
                          <small>
                            {[
                              x.socket,
                              x.ram,
                              l.option,
                              x.p && !x.p.stock
                                ? t(
                                    "Enquiry only",
                                    "Pertanyaan sahaja",
                                    "仅供询价",
                                  )
                                : "",
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </small>
                          {(s === "fan" || s === "screen") && (
                            <select
                              aria-label={label(s) + " ×"}
                              value={l.qty}
                              onChange={(e) =>
                                update({
                                  ...build,
                                  [s]: { ...l, qty: +e.target.value },
                                })
                              }
                            >
                              {Array.from({ length: 8 }, (_, i) => (
                                <option key={i} value={i + 1}>
                                  × {i + 1}
                                </option>
                              ))}
                            </select>
                          )}
                          <b>{cost(x, l.qty)}</b>
                        </>
                      ) : (
                        <small>
                          {groups.get(s)!.some((v) => v.p)
                            ? groups.get(s)!.length +
                              " " +
                              t("choices", "pilihan", "个选项")
                            : t("By quotation", "Sebut harga", "询价选配")}
                        </small>
                      )}
                    </div>
                    <div className="pcButtons">
                      <button
                        className="pcPick"
                        aria-label={label(s)}
                        onClick={() => {
                          focus(s);
                          search("");
                          order("");
                          dialog.current?.showModal();
                          dialog.current?.querySelector("input")?.focus();
                        }}
                      >
                        {x ? (
                          t("Change", "Tukar", "更换")
                        ) : (
                          <>
                            <Plus />
                            {t("Choose", "Pilih", "选择")}
                          </>
                        )}
                      </button>
                      {x && (
                        <button
                          aria-label={
                            t("Remove", "Buang", "删除") + " " + label(s)
                          }
                          onClick={() => {
                            const b = { ...build };
                            delete b[s];
                            update(b);
                          }}
                        >
                          <Trash2 />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </section>
          ))}
          <button
            className="pcFloat"
            onClick={() =>
              document.getElementById("pcSummary")?.scrollIntoView()
            }
          >
            {summary} · {money(total)} <ArrowRight />
          </button>
        </div>
        <aside className="pcBox" id="pcSummary">
          <h2>
            {summary}
            <span>{count}</span>
          </h2>
          <div className="pcBody">
            <div className="pcFlex">
              {t("Core parts", "Komponen utama", "核心配件")}
              <b>{core} / 6</b>
            </div>
            <div className="pcProgress">
              {slots.slice(0, 6).map((s) => (
                <i key={s} className={chosen[s] ? "ok" : ""} />
              ))}
            </div>
            {slots.map(
              (s) =>
                chosen[s] && (
                  <div key={s} className="pcFlex">
                    <span>{label(s)}</span>
                    <b>{cost(chosen[s]!, build[s].qty)}</b>
                  </div>
                ),
            )}
            <div className="pcPrice" aria-live="polite">
              {t("Estimated subtotal", "Anggaran jumlah", "预估小计")}
              <strong>{money(total)}</strong>
              {!!pending && (
                <small>
                  {t(
                    "Unpriced parts excluded",
                    "Tidak termasuk komponen tanpa harga",
                    "未含待报价配件",
                  )}{" "}
                  · {pending}
                </small>
              )}
            </div>
            <label className="pcFlex pcLimit">
              {t("Budget (RM)", "Bajet (RM)", "预算 (RM)")}
              <input
                type="number"
                inputMode="numeric"
                min="0"
                placeholder="—"
                value={budget}
                onChange={(e) => limit(e.target.value)}
              />
            </label>
            {+budget > 0 && (
              <p className={total > +budget ? "over" : ""}>
                {money(Math.abs(+budget - total))}{" "}
                {total > +budget
                  ? t("over budget", "melebihi bajet", "超出预算")
                  : t(
                      "remaining before extras",
                      "baki sebelum tambahan",
                      "剩余预算（未含额外费用）",
                    )}
              </p>
            )}
            <div className="pcHint">
              <strong>
                <ShieldCheck />
                {t(
                  "Socket & DDR checks",
                  "Semakan soket & DDR",
                  "插槽与 DDR 检查",
                )}
              </strong>
              {t(
                "Known mismatches are blocked. ",
                "Pilihan yang diketahui tidak serasi disekat. ",
                "已拦截已知冲突。",
              )}
              {review}
            </div>
            <button
              className="pcAction"
              disabled={!count}
              onClick={() => quote(lines, note)}
            >
              {quoteText}
              <ArrowRight />
            </button>
            {canBuy && (
              <button className="pcAction buyParts" onClick={() => cart(lines)}>
                <ShoppingCart />
                {t("Add parts to cart", "Tambah ke troli", "将配件加入购物车")}
              </button>
            )}
            <div className="pcTools">
              <button disabled={!count} onClick={share}>
                <Link2 />
                {t("Share", "Kongsi", "分享")}
              </button>
              <button disabled={!count} onClick={() => window.print()}>
                <Printer />
                PDF
              </button>
              <button
                disabled={!count}
                onClick={() => {
                  if (
                    confirm(
                      t(
                        "Clear all parts?",
                        "Kosongkan semua?",
                        "清空所有配件？",
                      ),
                    )
                  )
                    update({});
                }}
              >
                <RotateCcw />
                {t("Reset", "Set semula", "重置")}
              </button>
            </div>
            {link && (
              <input
                readOnly
                value={link}
                onFocus={(e) => e.target.select()}
                aria-label="URL"
              />
            )}
            <p role="status">{notice}</p>
          </div>
        </aside>
      </div>
      <dialog className="pcDialog" aria-labelledby="pcTitle" ref={dialog}>
        <div className="pcHead">
          <h2 id="pcTitle">
            <Icon />
            {label(active)}
            <button
              aria-label={t("Close", "Tutup", "关闭")}
              onClick={() => dialog.current?.close()}
            >
              <X />
            </button>
          </h2>
          <div className="pcSearch">
            <Search />
            <input
              aria-label={t("Search", "Cari", "搜索")}
              placeholder={t(
                "Search models or specs",
                "Cari model atau spesifikasi",
                "搜索型号或规格",
              )}
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            <select
              aria-label={t("Sort", "Susun", "排序")}
              value={sort}
              onChange={(e) => order(e.target.value)}
            >
              <option value="">{t("Sort", "Susun", "排序")}</option>
              <option value="asc">RM ↑</option>
              <option value="desc">RM ↓</option>
            </select>
          </div>
        </div>
        <div className="pcResults" key={active + query + sort}>
          {!options.length && (
            <p>
              {t(
                "No matches. Try another search.",
                "Tiada padanan. Cuba lagi.",
                "没有匹配项，请重新搜索。",
              )}
            </p>
          )}
          {options.map((x) => {
            const mismatch = conflict(active, x, chosen);
            return (x.p?.options || "").split("|").map((option) => (
              <button
                className="pcOption"
                key={x.id + ":" + option}
                disabled={!!mismatch}
                onClick={() => {
                  update({
                    ...build,
                    [active]: {
                      id: x.id,
                      option,
                      qty: build[active]?.qty || 1,
                    },
                  });
                  dialog.current?.close();
                }}
              >
                {x.p ? <Photo p={x.p} Icon={Icon} /> : <Icon />}
                <span>
                  <strong>
                    {x.name} {option}
                  </strong>
                  <small>
                    {[
                      x.socket,
                      x.ram,
                      x.p?.specs.split("|").slice(0, 3).join(" · "),
                      x.p && !x.p.stock
                        ? t("Enquiry only", "Pertanyaan sahaja", "仅供询价")
                        : "",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </small>
                  <b>{mismatch || cost(x)}</b>
                </span>
                {build[active]?.id === x.id &&
                build[active].option === option ? (
                  <Check />
                ) : (
                  <Plus />
                )}
              </button>
            ));
          })}
        </div>
      </dialog>
    </div>
  );
}
