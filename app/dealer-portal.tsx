"use client";
import { photoLabelForKind } from "@/lib/photo-label";

import { useEffect, useMemo, useState, useRef, useCallback } from "react";
import {
  ArrowUpRight,
  BadgeCheck,
  ChevronRight,
  Clock3,
  Download,
  LogOut,
  MessageCircle,
  RefreshCw,
  Search,
  Settings2,
  ShieldCheck,
} from "lucide-react";
import { cats, productUrl, whatsapp, type Product } from "@/lib/catalog";
import { dealerMoney, type PriceRow } from "@/lib/dealer-csv";
import "./dealer-portal.css";
import DealerEntry from "./dealer-entry";

type Props = {
  tr: (en: string, ms: string, zh: string) => string;
  lang: number;
  find: (id: string) => Product | undefined;
  image: (img: string) => string;
  manage?: () => void;
  adminOpen: boolean;
};
type Account = { email: string; company: string; expires: number };
type Approved = Account & {
  state: "approved";
  prices: PriceRow[];
  updated: number | null;
};
type Access =
  | { state: "guest" | "error" | "loading" }
  | (Account & { state: "pending" | "declined" | "revoked" })
  | Approved;

export default function DealerPortal(props: Props) {
  const { tr, adminOpen } = props;
  const [data, setData] = useState<Access>({ state: "loading" });
  const [reload, refresh] = useState(0);
  const retry = () => refresh((n) => n + 1);
  const token = useRef("");
  const channel = useRef<BroadcastChannel | null>(null);
  const [leaving, leave] = useState(false);
  const [logoutError, logoutFailed] = useState(false);
  const request = useCallback(
    (query: string, body?: object, signal?: AbortSignal) => {
      const headers = new Headers();
      if (token.current) headers.set("X-Dealer-Session", token.current);
      if (body) headers.set("Content-Type", "application/json");
      return fetch("/api/dealer" + query, {
        method: body ? "POST" : "GET",
        cache: "no-store",
        credentials: "same-origin",
        headers,
        signal,
        body: body ? JSON.stringify(body) : undefined,
      });
    },
    [],
  );
  async function submit(action: "login" | "register", fields: object) {
    const unavailable = tr(
      "Unable to connect. Please try again.",
      "Tidak dapat disambungkan. Sila cuba lagi.",
      "无法连接，请重试。",
    );
    const r = await request("", { action, ...fields }).catch(() => {
      throw Error(unavailable);
    });
    if (r.status === 429)
      throw Error(
        tr(
          "Too many attempts. Try again in 15 minutes.",
          "Terlalu banyak percubaan. Cuba lagi dalam 15 minit.",
          "尝试次数过多，请在15分钟后重试。",
        ),
      );
    if (r.status === 409)
      throw Error(
        tr(
          "We couldn't register this account. Try signing in or contact dealer support.",
          "Akaun ini tidak dapat didaftarkan. Cuba log masuk atau hubungi sokongan pengedar.",
          "无法注册该账户。请尝试登录或联系经销商支持。",
        ),
      );
    if (r.status === 401)
      throw Error(
        tr(
          "Incorrect email or password.",
          "E-mel atau kata laluan salah.",
          "电子邮箱或密码不正确。",
        ),
      );
    if (r.status === 400)
      throw Error(
        tr(
          "Check your details and try again.",
          "Semak butiran anda dan cuba lagi.",
          "请核对资料后重试。",
        ),
      );
    if (!r.ok) throw Error(unavailable);
    const result = (await r.json()) as { ok?: boolean; token?: string };
    if (!result.ok) throw Error(unavailable);
    if (action === "login") {
      token.current = result.token || "";
      setData({ state: "loading" });
      channel.current?.postMessage("refresh");
      retry();
    }
  }
  async function signOut() {
    leave(true);
    logoutFailed(false);
    setData({ state: "loading" });
    try {
      const r = await request("", { action: "logout" });
      if (!r.ok) throw Error();
      token.current = "";
      channel.current?.postMessage("refresh");
      setData({ state: "guest" });
    } catch {
      logoutFailed(true);
    } finally {
      leave(false);
    }
  }
  useEffect(() => {
    if (adminOpen || leaving || logoutError) return;
    let controller: AbortController | undefined;
    let timer: ReturnType<typeof setTimeout>;
    let loadedEmail = "";
    async function check(statusOnly = false) {
      controller?.abort();
      clearTimeout(timer);
      controller = new AbortController();
      const { signal } = controller;
      try {
        const r = await request(
          statusOnly ? "?status=1" : "",
          undefined,
          signal,
        );
        if (!r.ok) throw Error();
        const next = (await r.json()) as Access;
        if (signal.aborted) return;
        if (next.state === "guest") token.current = "";
        if (statusOnly && next.state === "approved") {
          if (loadedEmail !== next.email) {
            setData({ state: "loading" });
            await check();
            return;
          }
        } else {
          loadedEmail = next.state === "approved" ? next.email : "";
          setData(next);
        }
        if ("expires" in next) {
          const ms = Math.max(1000, Math.min(60000, next.expires - Date.now()));
          timer = setTimeout(() => check(next.state === "approved"), ms);
        }
      } catch {
        if (!signal.aborted) setData({ state: "error" });
      }
    }
    function clear() {
      controller?.abort();
      clearTimeout(timer);
      setData((d) => ("email" in d ? { state: "loading" } : d));
    }
    function visible() {
      if (document.hidden) clear();
      else check();
    }
    function restore(event: PageTransitionEvent) {
      if (event.persisted) check();
    }
    const bus =
      typeof BroadcastChannel === "undefined"
        ? null
        : new BroadcastChannel("gitz-dealer-access");
    channel.current = bus;
    if (bus)
      bus.onmessage = () => {
        clear();
        if (!document.hidden) check();
      };
    check();
    document.addEventListener("visibilitychange", visible);
    window.addEventListener("pagehide", clear);
    window.addEventListener("pageshow", restore);
    return () => {
      controller?.abort();
      clearTimeout(timer);
      bus?.close();
      channel.current = null;
      document.removeEventListener("visibilitychange", visible);
      window.removeEventListener("pagehide", clear);
      window.removeEventListener("pageshow", restore);
    };
  }, [reload, adminOpen, request, leaving, logoutError]);

  const help = (
    <a
      className="tradeLink"
      target="_blank"
      rel="noreferrer"
      href={whatsapp("Hello GITZ.my, I need help with dealer access.")}
    >
      <MessageCircle />
      {tr(
        "Contact dealer support",
        "Hubungi sokongan pengedar",
        "联系经销商支持",
      )}
    </a>
  );
  const again = tr("Refresh", "Muat semula", "刷新");
  return (
    <section className="wrap trade">
      <div className="tradeNav">
        <div>
          <a href="/">{tr("Home", "Utama", "首页")}</a>
          <ChevronRight />
          {tr("Dealer portal", "Portal pengedar", "经销商专区")}
        </div>
        <div className="dealerNavActions">
          {props.manage && (
            <button onClick={props.manage}>
              <Settings2 />
              {tr("Manage dealers", "Urus pengedar", "管理经销商")}
            </button>
          )}
          {"email" in data && (
            <button onClick={signOut}>
              <LogOut />
              {tr("Sign out", "Log keluar", "退出登录")}
            </button>
          )}
        </div>
      </div>
      {logoutError ? (
        <div className="tradeNotice" role="alert">
          {tr(
            "Unable to sign out. Check your connection and try again.",
            "Gagal log keluar. Semak sambungan dan cuba lagi.",
            "退出失败，请检查网络并重试。",
          )}
          <button className="btn" onClick={signOut}>
            {tr("Sign out", "Log keluar", "退出登录")}
          </button>
        </div>
      ) : data.state === "approved" ? (
        <PriceList {...props} data={data} request={request} retry={retry} />
      ) : (
        <div className="tradeAccess">
          <div className="tradeScene">
            <div className="tradeKicker">
              {tr("GITZ for business", "GITZ untuk perniagaan", "GITZ 商务")}
            </div>
            <h1>
              {tr(
                "Dealer price list",
                "Senarai harga pengedar",
                "经销商价目表",
              )}
            </h1>
            <p>
              {tr(
                "Find a model, check your price or download the full list in MYR.",
                "Cari model, semak harga anda atau muat turun senarai penuh dalam MYR.",
                "查询型号和经销价格，或下载完整的马币价目表。",
              )}
            </p>
          </div>
          <div className="tradeCard">
            {data.state === "loading" && (
              <p role="status">
                {tr(
                  "Checking dealer access…",
                  "Menyemak akses pengedar…",
                  "正在核实经销商权限…",
                )}
              </p>
            )}
            {data.state === "error" && (
              <>
                <h2>
                  {tr(
                    "Unable to check access",
                    "Tidak dapat menyemak akses",
                    "无法验证权限",
                  )}
                </h2>
                <button className="btn" onClick={retry}>
                  <RefreshCw />
                  {again}
                </button>
                {help}
              </>
            )}
            {data.state === "guest" && (
              <DealerEntry
                tr={tr}
                login={(email, password) =>
                  submit("login", { email, password })
                }
                register={(fields) => submit("register", fields)}
              />
            )}
            {(data.state === "pending" ||
              data.state === "revoked" ||
              data.state === "declined") && (
              <>
                <span className="tradeMark">
                  {data.state === "pending" ? <Clock3 /> : <ShieldCheck />}
                </span>
                <h2>
                  {data.state === "pending"
                    ? tr(
                        "Application under review",
                        "Permohonan dalam semakan",
                        "申请审核中",
                      )
                    : data.state === "revoked"
                      ? tr(
                          "Dealer access suspended",
                          "Akses pengedar digantung",
                          "经销商权限已暂停",
                        )
                      : tr(
                          "Application declined",
                          "Permohonan ditolak",
                          "申请未获批准",
                        )}
                </h2>
                <div>
                  <b>{data.company}</b>
                  <small>{data.email}</small>
                </div>
                <p>
                  {data.state === "pending"
                    ? tr(
                        "We’ve received your application. Return here after approval to view and download the price list.",
                        "Permohonan diterima. Kembali selepas diluluskan untuk melihat dan memuat turun senarai harga.",
                        "我们已收到您的申请。审核通过后，您可返回查看及下载价目表。",
                      )
                    : tr(
                        "Contact our team if you’d like us to review your dealer access.",
                        "Hubungi kami untuk semakan semula akses pengedar.",
                        "如需重新审核经销商权限，请联系我们。",
                      )}
                </p>
                <button onClick={retry} className="btn outline">
                  <RefreshCw />
                  {tr("Check status", "Semak status", "查看状态")}
                </button>
                {help}
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

function PriceList({
  data,
  tr,
  lang,
  find,
  image,
  request,
  retry,
}: Props & {
  data: Approved;
  request: (query: string) => Promise<Response>;
  retry: () => void;
}) {
  const [term, setTerm] = useState(""),
    [cat, filter] = useState(""),
    [limit, more] = useState(25),
    [priced, onlyPriced] = useState(false);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(false);
  const count = data.prices.filter((v) => v.sen !== null).length;
  const results = useMemo(() => {
    const words = term.trim().toLowerCase().split(/\s+/);
    return data.prices
      .filter((r) => {
        if ((cat && r.category !== cat) || (priced && r.sen === null))
          return false;
        const text = (r.name + " " + r.brand + " " + r.id).toLowerCase();
        return words.every((w) => text.includes(w));
      })
      .sort((a, b) => Number(a.sen === null) - Number(b.sen === null));
  }, [term, cat, priced, data.prices]);
  const search = tr(
    "Search model, brand or product ID",
    "Cari model, jenama atau ID produk",
    "搜索型号、品牌或产品编号",
  );
  const reset = () => {
    filter("");
    setTerm("");
    onlyPriced(false);
    more(25);
  };
  async function download() {
    setBusy(true);
    setError(false);
    try {
      const r = await request("?download=1");
      if (r.status === 401 || r.status === 403) {
        retry();
        return;
      }
      if (!r.ok || !r.headers.get("Content-Type")?.startsWith("text/csv"))
        throw Error();
      const url = URL.createObjectURL(await r.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download =
        r.headers
          .get("Content-Disposition")
          ?.match(/filename="([^"]+)"/)?.[1] || "GITZ-Dealer-Prices.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="tradeBook">
      <div className="tradeHeader">
        <div>
          <span className="tradeApproved">
            <BadgeCheck />
            {data.company}
          </span>
          <h1>
            {tr("Dealer price list", "Senarai harga pengedar", "经销商价目表")}
          </h1>
          <small>
            {data.email}{" "}
            {data.updated && (
              <>
                {" "}
                · {tr("Updated", "Dikemas kini", "更新于")}{" "}
                {new Date(data.updated).toLocaleString(
                  ["en-MY", "ms-MY", "zh-CN"][lang],
                  {
                    dateStyle: "medium",
                    timeStyle: "short",
                    timeZone: "Asia/Kuala_Lumpur",
                  },
                )}{" "}
                MYT
              </>
            )}
          </small>
        </div>
        <div className="tradeActions">
          <button className="btn" disabled={busy} onClick={download}>
            <Download />
            {count
              ? tr(
                  "Download price list",
                  "Muat turun senarai harga",
                  "下载价目表",
                )
              : tr("Download catalogue", "Muat turun katalog", "下载目录")}{" "}
            · CSV
          </button>
        </div>
      </div>
      {error && (
        <p role="alert">
          {tr(
            "Download failed. Please retry.",
            "Muat turun gagal. Sila cuba lagi.",
            "下载失败，请重试。",
          )}
        </p>
      )}
      <div className="tradeNotice">
        <ShieldCheck />
        {count
          ? tr(
              "Dealer prices are confidential. Please confirm availability and volume pricing with our team.",
              "Harga pengedar adalah sulit. Sila sahkan ketersediaan dan harga pukal dengan kami.",
              "经销价格请保密。库存及批量报价请联系我们确认。",
            )
          : tr(
              "Dealer prices are available on request. Choose a product below to ask for a quote on WhatsApp.",
              "Harga pengedar atas permintaan. Pilih produk di bawah untuk meminta sebut harga melalui WhatsApp.",
              "经销价请咨询。选择以下产品即可通过 WhatsApp 询价。",
            )}
      </div>
      <div className="tradeFilters">
        <label>
          <Search />
          <input
            type="search"
            aria-label={search}
            placeholder={search}
            value={term}
            onChange={(e) => {
              setTerm(e.target.value);
              more(25);
            }}
          />
        </label>
        <select
          aria-label={tr("Category", "Kategori", "类别")}
          value={cat}
          onChange={(e) => {
            filter(e.target.value);
            more(25);
          }}
        >
          <option value="">
            {tr("All categories", "Semua kategori", "所有类别")}
          </option>
          {cats.map((c) => (
            <option value={c[0]} key={c[0]}>
              {c[lang]}
            </option>
          ))}
        </select>
        {count > 0 && (
          <label>
            <input
              type="checkbox"
              checked={priced}
              onChange={(e) => {
                onlyPriced(e.target.checked);
                more(25);
              }}
            />
            {tr("With prices", "Dengan harga", "仅显示有价格的商品")}
          </label>
        )}
        <button className="tradeLink" onClick={retry}>
          <RefreshCw />
          {tr("Refresh", "Muat semula", "刷新")}
        </button>
      </div>
      <div className="tradeCount">
        <small role="status">
          {results.length.toLocaleString("en-MY")}{" "}
          {tr(
            results.length === 1 ? "product" : "products",
            "produk",
            "件产品",
          )}
        </small>
        {(cat || term || priced) && (
          <button onClick={reset}>
            {tr("Clear filters", "Kosongkan penapis", "重置筛选")}
          </button>
        )}
      </div>
      <div className="tradeList">
        {results.slice(0, limit).map((row) => {
          const p = find(row.id);
          return (
            <div key={row.id} className="tradeItem">
              <div className="tradeProduct">
                {p && <img loading="lazy" alt="" src={image(p.img)} />}
                <div>
                  <small>
                    {row.brand} · {row.id}
                    {p && photoLabelForKind(p, tr) && " · " + photoLabelForKind(p, tr)}
                  </small>
                  {p ? (
                    <a href={productUrl(p)} target="_blank" rel="noreferrer">
                      {row.name}
                      <ArrowUpRight />
                    </a>
                  ) : (
                    row.name
                  )}
                </div>
              </div>
              {row.sen === null ? (
                <span>{tr("On request", "Atas permintaan", "请询价")}</span>
              ) : (
                <strong>{dealerMoney(row.sen)}</strong>
              )}
              <a
                href={whatsapp(
                  "Hello GITZ.my, please quote your dealer price and availability for " +
                    row.name +
                    " (" +
                    row.id +
                    ").",
                )}
                target="_blank"
                rel="noreferrer"
                className="tradeLink"
              >
                <MessageCircle />
                {row.sen === null
                  ? tr("Request price", "Minta harga", "询价")
                  : tr("Get a quote", "Minta sebut harga", "获取报价")}
              </a>
            </div>
          );
        })}
        {!results.length && (
          <p>
            {tr(
              "No matching products. Try another model or clear your filters.",
              "Tiada padanan. Cuba model lain atau kosongkan penapis.",
              "没有符合条件的产品。请尝试其他型号或重置筛选。",
            )}
          </p>
        )}
      </div>
      {limit < results.length && (
        <button
          className="btn outline tradeMore"
          onClick={() => more((n) => n + 25)}
        >
          {tr("Show more", "Lihat lagi", "查看更多")}
        </button>
      )}
    </div>
  );
}
