"use client";
import { photoLabelForKind } from "@/lib/photo-label";
import { useState, useRef, type FormEvent } from "react";
import {
  Search,
  Plus,
  X,
  UploadCloud,
  ArrowRight,
  CheckCircle2,
  MessageCircle,
  FileText,
  ChevronRight,
  Package,
  MapPin,
  CalendarDays,
} from "lucide-react";
import { image, whatsapp, type Line, type Product } from "../lib/catalog";

type Props = {
  tr: (en: string, ms: string, zh: string) => string;
  loc: (s: string) => string;
  all: Product[];
  initial: Line[];
  initialMessage?: string;
  account: { name?: string; email?: string };
  home: () => void;
};

export default function QuoteRequest({
  tr: t,
  loc,
  all,
  initial,
  initialMessage,
  account,
  home,
}: Props) {
  const [lines, setLines] = useState(initial),
    [query, search] = useState(""),
    [file, attach] = useState<File | null>(null),
    [busy, sending] = useState(false),
    [error, fail] = useState(""),
    [receipt, done] = useState(""),
    [drag, hover] = useState(false),
    [draft, setDraft] = useState(""),
    [show, expand] = useState(false);
  const upload = useRef<HTMLInputElement>(null);
  const title = t("Request a quote", "Minta sebut harga", "索取报价");
  const photoHint = (p: Product) => {
    const label = photoLabelForKind(p, t);
    return label && <small className="quotePhotoNote">{label}</small>;
  };
  const byId = new Map(all.map((p) => [p.id, p]));
  const terms = query.trim().toLowerCase().split(/\s+/);
  const matches = all
    .filter((p) =>
      terms.every((s) => (p.brand + " " + p.name).toLowerCase().includes(s)),
    )
    .slice(0, 6);
  const items = lines
    .map((l) =>
      [l.qty + " × " + byId.get(l.id)?.name, loc(l.option)]
        .filter(Boolean)
        .join(" · "),
    )
    .join("\n");
  const hello = t(
    "Hello GITZ.my, I’d like a quotation.",
    "Salam GITZ.my, saya ingin meminta sebut harga.",
    "您好 GITZ.my，我想索取报价。",
  );
  const remove = t("Remove", "Buang", "移除");
  const unavailable = t(
    "Your request was not confirmed. Please retry or contact us on WhatsApp.",
    "Permintaan belum disahkan. Cuba lagi atau hubungi kami melalui WhatsApp.",
    "请求尚未确认。请重试或通过 WhatsApp 联系我们。",
  );
  function change(i: number, patch: Partial<Line>) {
    setLines(lines.map((l, j) => (i === j ? { ...l, ...patch } : l)));
  }
  function add(p: Product) {
    const option = p.options.split("|")[0];
    const i = lines.findIndex((l) => l.id === p.id && l.option === option);
    if (i < 0) setLines([...lines, { id: p.id, qty: 1, option }]);
    else change(i, { qty: Math.min(999, lines[i].qty + 1) });
    search("");
    expand(false);
    fail("");
  }
  function pick(f?: File) {
    if (!f) return;
    if (upload.current) upload.current.value = "";
    if (
      !["image/jpeg", "image/png", "application/pdf"].includes(f.type) ||
      !f.size ||
      f.size > 3 * 1024 * 1024
    ) {
      attach(null);
      fail(
        t(
          "Select a PDF, JPG or PNG up to 3 MB.",
          "Pilih PDF, JPG atau PNG sehingga 3 MB.",
          "请选择不超过 3 MB 的 PDF、JPG 或 PNG。",
        ),
      );
      return;
    }
    attach(f);
    fail("");
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const data = new FormData(e.currentTarget);
    if (query.trim()) {
      fail(
        t(
          "Select a search result or enter your model in the field below.",
          "Pilih hasil carian atau masukkan model di bawah.",
          "请选择搜索结果，或在下方填写型号。",
        ),
      );
      return;
    }
    const value = (k: string) => String(data.get(k) || "").trim();
    if (
      !["first", "last", "company", "email", "phone", "message"].every((k) =>
        value(k),
      ) ||
      !/^\+?[\d\s().-]+$/.test(value("phone")) ||
      !/^\d{7,15}$/.test(value("phone").replace(/\D/g, ""))
    ) {
      fail(
        t(
          "Complete all required fields and check the phone number.",
          "Lengkapkan medan wajib dan semak nombor telefon.",
          "请填写必填项并检查电话号码。",
        ),
      );
      return;
    }
    fail("");
    sending(true);
    data.set("lines", JSON.stringify(lines));
    if (file) data.set("attachment", file);
    try {
      const r = await fetch("/api/quotes", { method: "POST", body: data });
      const result = await r.json();
      if (r.ok && result.id) {
        done(result.id);
        window.scrollTo(0, 0);
        return;
      }
      if (r.status === 503) {
        setDraft(
          [
            hello,
            items,
            value("other"),
            value("message"),
            value("first") + " " + value("last"),
            value("company"),
            value("email"),
            value("phone"),
          ]
            .filter(Boolean)
            .join("\n"),
        );
        return;
      }
      fail(
        r.status === 400
          ? t(
              "Check the product options, contact details and attachment.",
              "Semak pilihan produk, butiran hubungan dan fail.",
              "请检查产品选项、联系方式和附件。",
            )
          : unavailable,
      );
    } catch {
      fail(unavailable);
    } finally {
      sending(false);
    }
  }
  if (receipt)
    return (
      <section className="rqSuccess wrap" role="status">
        <CheckCircle2 />
        <h1>{t("Request received", "Permintaan diterima", "询价已收到")}</h1>
        <p>
          {t(
            "Keep this reference for follow-up.",
            "Simpan rujukan ini untuk susulan.",
            "请保留此编号以便跟进。",
          )}
        </p>
        <strong>{receipt}</strong>
        <button className="btn" onClick={home}>
          {t("Continue shopping", "Teruskan membeli-belah", "继续购物")}
        </button>
      </section>
    );
  const field = (name: string, label: string, type = "text", value = "") => (
    <label>
      {label} *
      <input
        name={name}
        type={type}
        autoComplete={
          (
            {
              first: "given-name",
              last: "family-name",
              company: "organization",
              phone: "tel",
              email: "email",
            } as Record<string, string>
          )[name]
        }
        required
        maxLength={
          name === "phone" ? 28 : name === "first" || name === "last" ? 70 : 150
        }
        defaultValue={value}
      />
    </label>
  );
  const names = account.name?.trim().split(/\s+/) || [];
  return (
    <div className="rq">
      <div className="wrap">
        <div className="rqCrumb">
          <button onClick={home}>{t("Home", "Utama", "首页")}</button>
          <ChevronRight />
          {title}
        </div>
        <div className="rqGrid">
          <aside>
            <h1>
              {title}
              <span>.</span>
            </h1>
            <p>
              {t(
                "From a single laptop to a complete meeting room, tell us what you need for your space.",
                "Daripada sebuah komputer riba hingga bilik mesyuarat lengkap, beritahu kami keperluan anda.",
                "从一台笔记本电脑到整间会议室，告诉我们您的设备需求。",
              )}
            </p>
            <div className="rqTips">
              <h2>
                {t("What to include", "Maklumat yang membantu", "建议提供")}
              </h2>
              <div>
                <Package />
                {t(
                  "Models, quantities and budget in RM",
                  "Model, kuantiti dan bajet dalam RM",
                  "型号、数量和预算（RM）",
                )}
              </div>
              <div>
                <MapPin />
                {t(
                  "Delivery postcode and installation needs",
                  "Poskod penghantaran dan pemasangan",
                  "送货邮编和安装需求",
                )}
              </div>
              <div>
                <CalendarDays />
                {t(
                  "Preferred delivery date",
                  "Tarikh penghantaran pilihan",
                  "期望交货日期",
                )}
              </div>
            </div>
            <a
              className="rqChat"
              target="_blank"
              rel="noreferrer"
              href={whatsapp([hello, items].join("\n").trim())}
            >
              <MessageCircle />
              {t(
                "Chat on WhatsApp",
                "Sembang di WhatsApp",
                "通过 WhatsApp 咨询",
              )}
              <ArrowRight />
            </a>
          </aside>
          <form
            onSubmit={submit}
            onChangeCapture={() => {
              setDraft("");
              fail("");
            }}
          >
            <input type="hidden" name="website" value="" />
            <fieldset disabled={busy}>
              <legend>
                <span>01</span>
                {t(
                  "Products & services",
                  "Produk dan perkhidmatan",
                  "产品和服务",
                )}
              </legend>
              <div
                className="rqSearch"
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget)) expand(false);
                }}
              >
                <label>
                  {t("Select products", "Pilih produk", "选择产品")}
                  <div>
                    <Search />
                    <input
                      type="search"
                      autoComplete="off"
                      value={query}
                      onFocus={() => expand(true)}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") expand(false);
                        if (e.key === "Enter") {
                          e.preventDefault();
                          if (matches.length === 1) add(matches[0]);
                        }
                      }}
                      onChange={(e) => {
                        search(e.target.value);
                        expand(true);
                      }}
                      placeholder={t(
                        "Search by brand or model",
                        "Cari jenama atau model",
                        "搜索品牌或型号",
                      )}
                    />
                  </div>
                </label>
                {show && (
                  <div className="rqResults">
                    {matches.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        disabled={lines.length >= 100}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => add(p)}
                      >
                        <img src={image(p.img)} alt="" />
                        {photoLabelForKind(p, t) ? <span>{p.name}{photoHint(p)}</span> : p.name}
                        <Plus />
                      </button>
                    ))}
                    {!matches.length && (
                      <small>
                        {t(
                          "No match. Enter your model below.",
                          "Tiada hasil. Masukkan model di bawah.",
                          "未找到产品，请在下方填写型号。",
                        )}
                      </small>
                    )}
                  </div>
                )}
              </div>
              {lines.map((l, i) => {
                const p = byId.get(l.id);
                if (!p) return null;
                return (
                  <div className="rqItem" key={l.id + i}>
                    <img src={image(p.img)} alt="" />
                    <div>
                      {p.name}{photoHint(p)}
                      {p.options.includes("|") ? (
                        <select
                          aria-label={p.name}
                          value={l.option}
                          onChange={(e) =>
                            change(i, { option: e.target.value })
                          }
                        >
                          {p.options.split("|").map((v) => (
                            <option key={v} value={v}>
                              {loc(v)}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <small>{loc(l.option)}</small>
                      )}
                    </div>
                    <label>
                      {t("Qty", "Kuantiti", "数量")}
                      <input
                        required
                        type="number"
                        min="1"
                        max="999"
                        value={l.qty || ""}
                        onChange={(e) =>
                          change(i, { qty: Number(e.target.value) })
                        }
                      />
                    </label>
                    <button
                      type="button"
                      aria-label={remove + " " + p.name}
                      onClick={() => {
                        setLines(lines.filter((_, j) => i !== j));
                        setDraft("");
                      }}
                    >
                      <X />
                    </button>
                  </div>
                );
              })}
              <label>
                {t(
                  "Can’t find your product?",
                  "Produk tidak disenaraikan?",
                  "找不到所需产品？",
                )}
                <input
                  name="other"
                  maxLength={250}
                  placeholder={t(
                    "Enter a model, product or service",
                    "Masukkan model, produk atau perkhidmatan",
                    "填写型号、产品或服务",
                  )}
                />
              </label>
            </fieldset>
            <fieldset disabled={busy}>
              <legend>
                <span>02</span>
                {t("Contact details", "Butiran hubungan", "联系方式")}
              </legend>
              <small>
                {t("* Required fields", "* Medan wajib", "* 为必填项")}
              </small>
              <div className="rqPair">
                {field(
                  "first",
                  t("First name", "Nama pertama", "名"),
                  "text",
                  names[0],
                )}
                {field(
                  "last",
                  t("Last name", "Nama keluarga", "姓"),
                  "text",
                  names.slice(1).join(" "),
                )}
              </div>
              {field(
                "company",
                t(
                  "Business or organisation",
                  "Syarikat atau organisasi",
                  "公司或机构",
                ),
              )}
              <small>
                {t(
                  "For personal purchases, enter “Individual”.",
                  "Untuk pembelian peribadi, tulis “Individu”.",
                  "个人购买请填写“个人”。",
                )}
              </small>
              <div className="rqPair">
                {field(
                  "email",
                  t("Email", "E-mel", "电子邮箱"),
                  "email",
                  account.email,
                )}
                {field("phone", t("Phone", "Telefon", "电话号码"), "tel")}
              </div>
            </fieldset>
            <fieldset disabled={busy}>
              <legend>
                <span>03</span>
                {t("Your request", "Permintaan anda", "询价详情")}
              </legend>
              <label>
                {t("Requirements", "Keperluan", "需求说明")} *
                <textarea
                  required
                  name="message"
                  defaultValue={initialMessage}
                  rows={4}
                  maxLength={1500}
                  placeholder={t(
                    "Describe your project, delivery location or installation needs…",
                    "Terangkan projek, lokasi penghantaran atau pemasangan…",
                    "请描述项目、送货地点或安装需求…",
                  )}
                />
              </label>
              <label
                className={"rqDrop" + (drag ? " dragging" : "")}
                onDragOver={(e) => {
                  e.preventDefault();
                  hover(true);
                }}
                onDragLeave={() => hover(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  hover(false);
                  setDraft("");
                  pick(e.dataTransfer.files[0]);
                }}
              >
                <input
                  ref={upload}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => pick(e.target.files?.[0])}
                />
                {file ? <FileText /> : <UploadCloud />}
                <span>
                  {file
                    ? file.name
                    : t(
                        "Choose a file or drop it here",
                        "Pilih atau lepaskan fail di sini",
                        "点击或拖放文件至此",
                      )}
                  <small>
                    PDF, JPG, PNG ·{" "}
                    {t("Up to 3 MB", "Sehingga 3 MB", "最大 3 MB")}
                  </small>
                </span>
              </label>
              {file && (
                <button
                  type="button"
                  onClick={() => {
                    attach(null);
                    setDraft("");
                  }}
                >
                  <X />
                  {remove}
                </button>
              )}
              <details>
                <summary>
                  {t("Quotation terms", "Syarat sebut harga", "询价条款")}
                </summary>
                <p>
                  {t(
                    "This enquiry does not place an order. Pricing and availability require confirmation. GITZ.my will use your details and attachment to respond to this request. Please exclude sensitive documents.",
                    "Pertanyaan ini bukan pesanan. Harga dan stok tertakluk pada pengesahan. GITZ.my menggunakan butiran dan lampiran untuk menjawab permintaan ini. Jangan sertakan dokumen sensitif.",
                    "提交询价不会下单。价格及库存需确认。GITZ.my 将使用所提供的资料和附件回复本次询价。请勿上传敏感文件。",
                  )}
                </p>
              </details>
              <label className="rqConsent">
                <input type="checkbox" required name="consent" value="yes" />
                {t(
                  "I agree to the quotation terms and to be contacted about this request.",
                  "Saya bersetuju dengan syarat sebut harga dan untuk dihubungi tentang permintaan ini.",
                  "我同意询价条款并接受有关此询价的联系。",
                )}{" "}
                *
              </label>
              {error && <p role="alert">{error}</p>}
              {draft ? (
                <div className="rqFallback" role="status">
                  <p>
                    {t(
                      "Online submission is unavailable. Your request has not been sent. Copy the details, paste them into WhatsApp and attach any file there.",
                      "Penghantaran dalam talian tidak tersedia. Permintaan belum dihantar. Salin butiran ke WhatsApp dan lampirkan fail di sana.",
                      "在线提交暂不可用。请求尚未发送。请复制以下内容至 WhatsApp 并在聊天中添加附件。",
                    )}
                  </p>
                  <textarea
                    readOnly
                    value={draft}
                    rows={5}
                    onFocus={(e) => e.target.select()}
                  />
                  <a
                    className="rqChat"
                    href={whatsapp(hello)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <MessageCircle />
                    WhatsApp
                    <ArrowRight />
                  </a>
                </div>
              ) : (
                <button className="btn" type="submit">
                  {busy
                    ? t("Submitting…", "Menghantar…", "提交中…")
                    : t("Submit request", "Hantar permintaan", "提交询价")}
                  <ArrowRight />
                </button>
              )}
            </fieldset>
          </form>
        </div>
      </div>
    </div>
  );
}
