"use client";
import { photoLabelForKind } from "@/lib/photo-label";
import { useState, useEffect, useMemo } from "react";
import {
  Sparkles,
  BriefcaseBusiness,
  Gift,
  ArrowRight,
  Plus,
  Trash2,
  Check,
  Printer,
} from "lucide-react";
import {
  image,
  money,
  productUrl,
  type Product,
  type Line,
} from "../lib/catalog";
import { train } from "../lib/advisor";
import "./services.css";
type Tr = (a: string, b: string, c: string) => string;
type Props = {
  route: string;
  all: Product[];
  tr: Tr;
  account: { name?: string; email?: string; admin?: boolean };
  login: () => void;
  quote: (lines: Line[], message: string) => void;
};

type Member = { joined: number; code: string };
async function send(endpoint: string, body: object) {
  const response = await fetch("/api/" + endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw Error(String(response.status));
  return response.json();
}
export default function Services(props: Props) {
  const { route, tr: t } = props;
  const tabs = [
    [
      "/assistant",
      t("AI shopping assistant", "Pembantu beli-belah AI", "AI 购物助手"),
    ],
    ["/business", t("Business purchasing", "Pembelian perniagaan", "企业采购")],
    ["/rewards", t("GITZ Rewards", "Ganjaran GITZ", "GITZ 会员奖励")],
  ];
  const n = tabs.findIndex((x) => x[0] === route),
    Icon = [Sparkles, BriefcaseBusiness, Gift][n];
  return (
    <div className="wrap gz">
      <div className="gzHero">
        <Icon />
        <h1>{tabs[n][1]}</h1>
        <p>
          {
            [
              t(
                "Tell us what you need and your budget in RM.",
                "Nyatakan keperluan dan bajet anda dalam RM.",
                "告诉我们您的需求和马币预算。",
              ),
              t(
                "Build a list for your team and request volume pricing.",
                "Sediakan senarai pasukan dan minta harga pukal.",
                "为团队准备采购清单并索取批量报价。",
              ),
              t(
                "Join for free and access your digital membership card.",
                "Sertai secara percuma dan akses kad ahli digital anda.",
                "免费加入并获取电子会员卡。",
              ),
            ][n]
          }
        </p>
      </div>
      <div className="gzTabs">
        {tabs.map(([url, title]) => (
          <a
            key={url}
            aria-current={url === route ? "page" : undefined}
            href={url}
          >
            {title}
          </a>
        ))}
      </div>
      {n === 2 ? (
        <Rewards {...props} key={props.account.email || "guest"} />
      ) : (
        <Buyer {...props} key={route} />
      )}
    </div>
  );
}
function Buyer({ all, tr: t, route, quote, login, account }: Props) {
  const business = route === "/business";
  const [q, ask] = useState(""),
    [query, setQuery] = useState(""),
    [lines, set] = useState<Line[]>([]),
    [project, name] = useState(""),
    [ref, track] = useState(""),
    [status, show] = useState(""),
    [past, history] = useState<Line[]>([]),
    [msg, say] = useState(""),
    [limit, more] = useState(6),
    [options, choose] = useState<Record<string, string>>({});
  const model = useMemo(() => train(business ? [] : all), [business, all]);
  const products = useMemo(() => new Map(all.map((p) => [p.id, p])), [all]);
  const { results, cap } = useMemo(() => model(query), [query, model]);
  const found = business
    ? all.filter((p) =>
        query
          .toLowerCase()
          .split(/\s+/)
          .every((w) =>
            (p.name + " " + p.brand + " " + p.id).toLowerCase().includes(w),
          ),
      )
    : results.map((r) => r.p);
  const examples = [
    t(
      "Gaming laptop under RM 4,000",
      "Laptop gaming bawah RM 4,000",
      "游戏本 预算 4000",
    ),
    t(
      "Office monitor under RM 700",
      "Monitor pejabat bawah RM 700",
      "办公显示器 预算 700",
    ),
    t("Home cinema projector", "Projektor home cinema", "家庭影院投影仪"),
  ];
  const run = (s: string) => {
    ask(s);
    setQuery(s.trim());
    more(6);
  };
  const onRequest = t("Price on request", "Harga atas permintaan", "价格待询");
  const has = (l: Line, p: Product, option: string) =>
    l.id === p.id && l.option === option;
  const total = lines.reduce(
    (v, l) => v + Math.max(0, products.get(l.id)!.price) * l.qty,
    0,
  );
  const unpriced = lines.filter((l) => products.get(l.id)!.price <= 0).length;
  const valid =
    lines.length > 0 &&
    lines.every((l) => l.qty > 0 && l.qty <= 999 && Number.isInteger(l.qty));
  const invalid = t(
    "Some items have changed. Please rebuild the list.",
    "Item telah berubah. Sila bina semula.",
    "部分商品已变更，请重新选择。",
  );
  const key = "gitz.bulk.v1";
  function restore(rows: Line[]) {
    if (
      !Array.isArray(rows) ||
      !rows.length ||
      rows.length > 100 ||
      !rows.every(
        (l) =>
          products.get(l.id)?.options.split("|").includes(l.option) &&
          Number.isInteger(l.qty) &&
          l.qty >= 1 &&
          l.qty <= 999,
      )
    ) {
      say(invalid);
      return;
    }
    if (
      lines.length &&
      !confirm(t("Replace this list?", "Ganti senarai ini?", "替换当前清单？"))
    )
      return;
    set(rows);
    say(
      t(
        "List loaded at current prices.",
        "Senarai dimuat dengan harga semasa.",
        "已按现价载入。",
      ),
    );
  }
  const trackTitle = t("Track a quote", "Jejak sebut harga", "查询报价");
  async function lookup() {
    history([]);
    show("…");
    try {
      const data = await send("procurement", { id: ref.trim().toUpperCase() });
      show(
        (
          {
            New: t("Received", "Diterima", "已收到"),
            Reviewing: t("Under review", "Dalam semakan", "审核中"),
            Quoted: t("Quoted", "Telah disebut harga", "已报价"),
            Closed: t("Closed", "Ditutup", "已关闭"),
          } as Record<string, string>
        )[data.status] || data.status,
      );
      history(data.items);
    } catch {
      show(
        t(
          "Unable to retrieve this request. Check your account and reference.",
          "Semak akaun dan rujukan anda.",
          "请检查账号和申请编号。",
        ),
      );
    }
  }
  return (
    <div className="gzGrid">
      <section className="gzBox gzFind">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            run(q);
          }}
        >
          <input
            maxLength={180}
            aria-label={t("Search", "Cari", "搜索")}
            value={q}
            onChange={(e) => {
              ask(e.target.value);
              if (business) run(e.target.value);
            }}
            placeholder={
              business
                ? t(
                    "Product, model or SKU",
                    "Produk, model atau SKU",
                    "产品、型号或编号",
                  )
                : examples[0]
            }
          />
          <button className="gzMain" disabled={!q.trim()}>
            {business ? t("Search", "Cari", "搜索") : t("Ask", "Tanya", "提问")}
            <ArrowRight />
          </button>
        </form>
        {!business && (
          <>
            <div className="gzChips">
              {examples.map((s) => (
                <button key={s} onClick={() => run(s)}>
                  {s}
                </button>
              ))}
            </div>
            <p>
              {t(
                "Matches are ranked locally using catalogue terms and specifications. Check any must-have features on the product page.",
                "Padanan berdasarkan istilah dan spesifikasi katalog. Semak ciri penting di halaman produk.",
                "根据本地商品目录和规格匹配，请在产品页核对必要功能。",
              )}
            </p>
          </>
        )}
        {!business && !query ? (
          <div className="gzIntro">
            <Sparkles />
            <h2>
              {t(
                "Where will you use it?",
                "Di mana anda akan menggunakannya?",
                "使用场景是什么？",
              )}
            </h2>
            <p>
              {t(
                "Try a product type, a use and a price limit. Select a suggestion above or type your own.",
                "Cuba jenis produk, kegunaan dan had harga. Pilih cadangan di atas atau taip sendiri.",
                "输入产品类型、用途和预算，或选择上方示例。",
              )}
            </p>
            <a href="/pc-builder">PC Builder →</a>
          </div>
        ) : (
          <>
            <h2>
              {business
                ? t("Catalogue", "Katalog", "商品目录")
                : t(
                    "Suggested products",
                    "Produk dicadangkan",
                    "推荐商品",
                  )}{" "}
              {!business && Number.isFinite(cap) && " · " + money(cap)}
            </h2>
            {!found.length && (
              <p>
                {t(
                  "No matches. Try a different model or budget.",
                  "Tiada padanan. Cuba model atau bajet lain.",
                  "没有匹配结果，请调整型号或预算。",
                )}
              </p>
            )}
            {found.slice(0, limit).map((p, index) => {
              const opt = options[p.id] ?? p.options.split("|")[0],
                added = lines.some((l) => has(l, p, opt));
              return (
                <div className="gzItem" key={p.id}>
                  <img
                    src={image(p.img)}
                    onError={(e) => {
                      e.currentTarget.hidden = true;
                    }}
                    loading="lazy"
                    alt=""
                  />
                  <div>
                    <a href={productUrl(p)} target="_blank" rel="noopener">
                      {p.name}
                    </a>
                    {photoLabelForKind(p, t) && <small>{photoLabelForKind(p, t)}</small>}
                    <small>{p.specs.split("|").slice(0, 3).join(" · ")}</small>
                    {!business && index === 0 && (
                      <div className="gzWhy">
                        <strong>
                          {t("Top match", "Padanan utama", "最佳匹配")}
                        </strong>
                        {Number.isFinite(cap) && p.price > 0 && (
                          <span>
                            {" "}
                            · {money(cap - p.price)}{" "}
                            {t("left in budget", "baki bajet", "预算余额")}
                          </span>
                        )}
                        {results[0]?.matched.length > 0 && (
                          <small>
                            {t("Matched terms", "Kata sepadan", "匹配词")} ·{" "}
                            {results[0].matched.slice(0, 6).join(" · ")}
                          </small>
                        )}
                      </div>
                    )}
                    {p.options && (
                      <select
                        aria-label={p.name}
                        value={opt}
                        onChange={(e) =>
                          choose({ ...options, [p.id]: e.target.value })
                        }
                      >
                        {p.options.split("|").map((o) => (
                          <option key={o}>{o}</option>
                        ))}
                      </select>
                    )}
                    <b>{p.price > 0 ? money(p.price) : onRequest}</b>
                    <small>
                      {p.stock > 0
                        ? t("In stock", "Ada stok", "有库存")
                        : t(
                            "Confirm availability",
                            "Semak ketersediaan",
                            "需确认库存",
                          )}
                    </small>
                  </div>
                  <button
                    className="gzOutline"
                    disabled={added || lines.length >= 100}
                    onClick={() =>
                      set([...lines, { id: p.id, qty: 1, option: opt }])
                    }
                    aria-label={t("Add", "Tambah", "加入") + " " + p.name}
                  >
                    {added ? <Check /> : <Plus />}
                    {added
                      ? t("Added", "Dipilih", "已选")
                      : t("Add", "Tambah", "加入")}
                  </button>
                </div>
              );
            })}
            {found.length > limit && (
              <button className="gzOutline" onClick={() => more(limit + 6)}>
                {t("Show more", "Lihat lagi", "显示更多")}
              </button>
            )}
          </>
        )}
        {lines.length > 0 && (
          <button
            className="gzJump"
            onClick={() => document.getElementById("gzList")?.scrollIntoView()}
          >
            {t("View list", "Lihat senarai", "查看清单")} · {lines.length}
            <ArrowRight />
          </button>
        )}
      </section>
      <div className="gzSide" id="gzList">
        <section className="gzBox">
          <h2>
            {business
              ? t("Purchase list", "Senarai belian", "采购清单")
              : t("My shortlist", "Pilihan saya", "我的清单")}{" "}
            · {lines.length}
          </h2>
          {business && (
            <input
              placeholder={t(
                "Project or PO reference",
                "Projek atau rujukan PO",
                "项目或采购单编号",
              )}
              aria-label="PO"
              value={project}
              maxLength={100}
              onChange={(e) => name(e.target.value)}
            />
          )}
          {!lines.length && (
            <p>
              {t(
                "Add items from the catalogue to request a quotation.",
                "Tambah produk untuk meminta sebut harga.",
                "从目录添加商品以索取报价。",
              )}
            </p>
          )}
          {lines.map((l, i) => {
            const p = products.get(l.id)!;
            return (
              <div className="gzLine" key={i}>
                <strong>
                  {p.name} {l.option}
                </strong>
                <div>
                  <input
                    aria-label={
                      t("Quantity", "Kuantiti", "数量") + " " + p.name
                    }
                    type="number"
                    min="1"
                    max="999"
                    value={l.qty || ""}
                    onChange={(e) =>
                      set(
                        lines.map((x, j) =>
                          j === i ? { ...x, qty: Number(e.target.value) } : x,
                        ),
                      )
                    }
                  />
                  <b>{p.price > 0 ? money(p.price * l.qty) : onRequest}</b>
                  <button
                    aria-label={t("Remove", "Buang", "删除") + " " + p.name}
                    onClick={() => set(lines.filter((_, j) => i !== j))}
                  >
                    <Trash2 />
                  </button>
                </div>
              </div>
            );
          })}
          <p>{t("Estimated subtotal", "Anggaran jumlah", "预估小计")}</p>
          <h2 aria-live="polite">{money(total)}</h2>
          {!!unpriced && (
            <small>
              {onRequest} · {unpriced} {t("excluded", "dikecualikan", "未计入")}
            </small>
          )}
          <p>
            {t(
              "Confirm stock and final pricing with GITZ.",
              "Sahkan stok dan harga akhir dengan GITZ.",
              "请向 GITZ 确认库存及最终价格。",
            )}
          </p>
          <button
            className="gzMain"
            disabled={!valid}
            onClick={() =>
              quote(
                lines,
                business
                  ? [
                      "B2B",
                      project,
                      t(
                        "Please confirm volume pricing, lead time and warranty.",
                        "Sila sahkan harga pukal, masa penghantaran dan waranti.",
                        "请确认批量报价、交期和保修。",
                      ),
                    ]
                      .filter(Boolean)
                      .join(" · ")
                  : t(
                      "Please confirm pricing and availability for my shortlist.",
                      "Sila sahkan harga dan stok pilihan saya.",
                      "请确认清单价格与库存。",
                    ),
              )
            }
          >
            {t("Request a quote", "Minta sebut harga", "询价")} <ArrowRight />
          </button>
          {business && (
            <>
              <p>
                {t(
                  "Attach your purchase order on the next page. Sign in before submission for tracking.",
                  "Lampirkan PO di halaman seterusnya. Log masuk sebelum menghantar untuk penjejakan.",
                  "在下一页附上采购单。请先登录再提交以便跟踪。",
                )}
              </p>
              <div className="gzChips">
                <button
                  disabled={!valid}
                  onClick={() => {
                    try {
                      localStorage.setItem(key, JSON.stringify(lines));
                      say(
                        t(
                          "Items saved on this device.",
                          "Disimpan pada peranti ini.",
                          "已保存在本机。",
                        ),
                      );
                    } catch {
                      say(invalid);
                    }
                  }}
                >
                  {t("Save on device", "Simpan pada peranti", "本机保存")}
                </button>
                <button
                  onClick={() => {
                    try {
                      restore(JSON.parse(localStorage.getItem(key) || "[]"));
                    } catch {
                      say(invalid);
                    }
                  }}
                >
                  {t("Load saved items", "Muat semula", "载入清单")}
                </button>
                <button disabled={!valid} onClick={() => window.print()}>
                  <Printer /> PDF
                </button>
              </div>
              <small role="status">{msg}</small>
            </>
          )}
        </section>
        {business ? (
          <section className="gzBox">
            <h2>{trackTitle}</h2>
            {account.email ? (
              <>
                <input
                  aria-label={trackTitle}
                  placeholder="GQ-…"
                  value={ref}
                  onChange={(e) => {
                    track(e.target.value);
                    show("");
                    history([]);
                  }}
                />
                <button
                  className="gzOutline"
                  disabled={!ref.trim() || status === "…"}
                  onClick={lookup}
                >
                  {trackTitle}
                </button>
                <p role="status">{status}</p>
                {past.length > 0 && (
                  <button className="gzOutline" onClick={() => restore(past)}>
                    {t("Reuse items", "Guna semula", "再次采购")}
                  </button>
                )}
              </>
            ) : (
              <button className="gzOutline" onClick={login}>
                {t(
                  "Sign in or register",
                  "Log masuk atau daftar",
                  "登录或注册",
                )}
              </button>
            )}
            <a className="gzLink" href="/dealer">
              {t("Dealer pricing", "Harga pengedar", "经销商价格")} →
            </a>
          </section>
        ) : (
          <a className="gzLink" href="/business">
            {t("Buying for a business?", "Pembelian syarikat?", "企业采购？")} →
          </a>
        )}
      </div>
    </div>
  );
}
function Rewards({ account, login, tr: t }: Props) {
  const [member, set] = useState<Member | null>(null),
    [state, change] = useState("loading"),
    [consent, agree] = useState(false),
    [copied, copy] = useState(false);
  async function load(join = false) {
    change("loading");
    try {
      const data = await send("rewards", {
        action: join ? "join" : "read",
        consent: join && consent,
      });
      set(data.member);
      change("ready");
    } catch {
      change("error");
    }
  }
  useEffect(() => {
    if (account.email && !account.admin) void load();
  }, [account.email, account.admin]);
  return (
    <div className="gzGrid">
      <section className="gzBox">
        <div className="gzCard">
          <div>
            GITZ.my <Gift />
          </div>
          <strong>
            {member
              ? account.name
              : t("Digital membership", "Keahlian digital", "电子会员卡")}
          </strong>
          {member ? (
            <>
              <code>{member.code}</code>
              <span>
                {t("Member since", "Ahli sejak", "加入时间")}{" "}
                {new Date(member.joined).toLocaleDateString("en-MY", {
                  timeZone: "Asia/Kuala_Lumpur",
                })}
              </span>
            </>
          ) : (
            <span>{t("Free to join", "Pendaftaran percuma", "免费加入")}</span>
          )}
        </div>
        {account.admin ? (
          <p>
            {t(
              "Membership is for customer accounts.",
              "Keahlian untuk akaun pelanggan.",
              "会员仅限客户账号。",
            )}
          </p>
        ) : !account.email ? (
          <button className="gzMain" onClick={login}>
            {t("Sign in or register", "Log masuk atau daftar", "登录或注册")}
          </button>
        ) : state === "loading" ? (
          <p role="status">…</p>
        ) : state === "error" ? (
          <>
            <p>
              {t(
                "Membership service unavailable. Check again.",
                "Perkhidmatan tidak tersedia. Cuba lagi.",
                "会员服务暂时不可用。",
              )}
            </p>
            <button className="gzOutline" onClick={() => load()}>
              {t("Retry", "Cuba lagi", "重试")}
            </button>
          </>
        ) : member ? (
          <button
            className="gzOutline"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(member.code);
                copy(true);
              } catch {
                window.prompt("GITZ ID", member.code);
              }
            }}
          >
            {copied
              ? t("Copied", "Disalin", "已复制")
              : t("Copy member ID", "Salin ID ahli", "复制会员编号")}
          </button>
        ) : (
          <>
            <label>
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => agree(e.target.checked)}
              />{" "}
              {t(
                "I agree to join GITZ Rewards and store my member ID and joining date with my account.",
                "Saya bersetuju menyertai Ganjaran GITZ dan menyimpan ID ahli serta tarikh penyertaan dengan akaun saya.",
                "我同意加入 GITZ 会员并将会员编号和加入日期关联至账号。",
              )}
            </label>
            <button
              className="gzMain"
              disabled={!consent}
              onClick={() => load(true)}
            >
              {t("Join for free", "Sertai percuma", "免费加入")}
            </button>
          </>
        )}
      </section>
      <section className="gzBox">
        <h2>{t("Membership details", "Maklumat keahlian", "会员详情")}</h2>
        <p>
          {t(
            "Registration is open. Points, discounts and redemption are inactive. Purchases do not earn points.",
            "Pendaftaran dibuka. Mata, diskaun dan penebusan belum aktif. Pembelian tidak mendapat mata.",
            "现已开放注册。积分、折扣和兑换尚未启用，购物暂不累积积分。",
          )}
        </p>
        <button className="gzOutline" onClick={login}>
          {t("My account", "Akaun saya", "我的账号")}
        </button>
        <a className="gzLink" href="/assistant">
          {t("Find products", "Cari produk", "查找商品")} →
        </a>
      </section>
    </div>
  );
}
