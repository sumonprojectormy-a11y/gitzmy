"use client";
import { photoKind, photoLabelForKind } from "@/lib/photo-label";
import SearchInfo from "./search-info";
import { batch, listUrl, tips, summary } from "@/lib/search";
import {
  useState as state,
  useEffect,
  useRef,
  useMemo,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  Search,
  ClipboardList,
  Camera,
  Laptop,
  Layers3,
  BadgeHelp,
  Heart,
  ShoppingCart,
  UserRound,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Sun,
  Moon,
  Globe,
  LayoutGrid,
  Truck,
  Tag,
  X,
  Menu,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  Check,
  SlidersHorizontal,
  Pause,
  Play,
  MessageCircle,
  Scale,
  Bell,
  ChevronUp,
  Expand,
  Printer,
  Package,
  Building2,
  Star,
  Headphones,
  Monitor,
  Settings2,
  FileText,
  Flame,
  BriefcaseBusiness,
  ArrowUpDown,
  Eye,
  Projector,
} from "lucide-react";
import {
  reference,
  illustration,
  cats,
  catUrl,
  parseSpecs,
  productUrl,
  image as productImage,
  money,
  whatsapp,
  shipping,
  type Product,
  type Order,
  type Line,
} from "@/lib/catalog";
import { post } from "@/lib/api";
import guides from "@/lib/guides.json";
import words from "@/lib/translations.json";
import {
  mix,
  departments,
  sets,
  priorityBrands,
  wordmarkWidths,
  isMatch,
  searchIndex,
  normal,
} from "@/lib/merchandising";
import Admin from "./admin";
import StoreAccount from "./store-account";
import DealerPortal from "./dealer-portal";
import { brandPath, duvixPath, panelSize } from "@/lib/duvix";

import {
  Shortcuts,
  SetupShop,
  QuoteTools,
  ranges,
  budgetLabel,
} from "./discovery";
import { ProjectorFinder, type Projection } from "./projection";
import { projectorMatches } from "@/lib/projectors";

import dynamic from "next/dynamic";
import { ArrowUpRight, Cpu } from "lucide-react";
import { Sparkles as AdvisorIcon, Gift as RewardsIcon } from "lucide-react";
const Services = dynamic(() => import("./services"));
const PCBuilder = dynamic(() => import("./pc-builder/builder"));
import QuoteRequest from "./quote-request";

type Alert = { id: string; stock: number; price: number };
type Account = {
  name?: string;
  email?: string;
  admin?: boolean;
  orders?: Order[];
  pub?: any[];
};
const modes = ["English", "Bahasa Malaysia", "简体中文"];
const save = (key: string, val: any) =>
  localStorage.setItem("gitz." + key, JSON.stringify(val));
function read(key: string) {
  try {
    return JSON.parse(localStorage.getItem("gitz." + key) || "[]");
  } catch {
    return [];
  }
}
function Logo({
  premium = false,
  brandOnly = false,
}: {
  premium?: boolean;
  brandOnly?: boolean;
}) {
  return (
    <span
      className={
        brandOnly ? "logo brandOnly" : premium ? "logo embossed" : "logo"
      }
      role="img"
      aria-label={brandOnly ? "GITZ" : "GITZ.my"}
    >
      <span className="wordmark">
        <img
          alt=""
          width={2048}
          height={682}
          loading={premium ? "lazy" : "eager"}
          src={premium ? "/brands/gitz-premium.webp" : "/brands/gitz.webp"}
        />
      </span>
      {/* The lowercase suffix shares the Z baseline and scales with the artwork. */}
      {!brandOnly && (
        <svg
          className="domain"
          viewBox="0 0 650 280"
          fill="currentColor"
          aria-hidden="true"
          focusable="false"
        >
          <g transform="translate(30 0) skewX(-8)">
            <circle cx="36" cy="170" r="35" />
            <path d="M96 204V6h60v25C168 11 189 1 214 1c26 0 45 11 56 33C285 12 307 1 334 1c41 0 65 26 65 72v131h-63V88c0-21-9-32-27-32-19 0-30 14-30 35v113h-63V88c0-21-9-32-26-32-19 0-31 14-31 35v113Z" />
            <path d="M411 6h67l38 126L553 6h66l-79 207c-18 47-42 66-87 66h-30v-51h23c20 0 28-5 34-20l2-6Z" />
          </g>
        </svg>
      )}
    </span>
  );
}
export default function Store({ all, path }: { all: Product[]; path: string }) {
  const [lang, setLang] = state(0),
    [dark, theme] = state(false),
    [pop, popup] = state(""),
    [panel, show] = state(""),
    [route, setRoute] = state(path),
    [query, search] = state(""),
    [cart, setCart] = state<Line[]>([]),
    [wish, setWish] = state<string[]>([]),
    [compare, comparing] = state<string[]>([]),
    [recent, seen] = state<string[]>([]),
    [alerts, setAlerts] = state<Alert[]>([]),
    [account, auth] = state<Account>({}),
    [ready, started] = state(false);
  const [slide, move] = state(0),
    [paused, pause] = state(false),
    [over, hover] = state(false),
    [scrolled, up] = state(false),
    [notice, say] = state(""),
    [option, selectOption] = state(""),
    [qty, quantity] = state(1),
    [pcNote, setPcNote] = state(""),
    [quoteSeed, seedQuote] = state<Line[] | null>(null),
    [guide, article] = state(0),
    [busy, sending] = state(false),
    [error, fail] = state(""),
    [result, receipt] = state<Order | null>(null);
  const [price, cap] = state(""),
    [sort, order] = state("default"),
    [brand, filterBrand] = state(""),
    [stock, available] = state(false),
    [expanded, expand] = state(false),
    [pickup, collect] = state(false),
    [postal, postcode] = state(""),
    [spec, filterSpec] = state(""),
    [featured, feature] = state(0),
    [shelfPage, changeShelf] = state(0),
    [subcat, department] = state(""),
    [pages, more] = state(1),
    [pageSize, setPageSize] = state(20),
    [preview, setPreview] = state<Product | null>(null),
    [quickOption, chooseQuick] = state(""),
    [projection, setProjection] = state<Projection | null>(null),
    [range, chooseRange] = state(0),
    [differences, onlyDifferences] = state(false),
    [minimum, from] = state(""),
    [brandSearch, brandQuery] = state(""),
    [quotation, setQuotation] = state<Line[]>([]),
    [preferences, wants] = state<string[]>([]);
  const swipe = useRef<[number,number]|null>(null);
  const searchBox = useRef<HTMLInputElement>(null),
    utilityBar = useRef<HTMLDivElement>(null),
    nav = useRef<HTMLElement>(null),
    modal = useRef<HTMLDialogElement>(null),
    timer = useRef<any>(null);
  const tr = (en: string, ms: string, zh: string) => [en, ms, zh][lang];
  const loc = (s: string) =>
    lang ? (words as Record<string, string[]>)[s]?.[lang - 1] || s : s;
  const image = (name: string) =>
    productImage(
      dark && /^duvix-ifp-(65|75|86)$/.test(name) ? name + "-dark" : name,
    );
  const duvixLogo = (
    <img
      className="duvixMark"
      alt="DUVIX"
      width={wordmarkWidths.DUVIX}
      src={dark ? "/brands/duvix-dark.png" : "/brands/duvix.png"}
    />
  );
  const panelsInStore = useMemo(() => all.filter((v) => panelSize(v)), [all]);
  const panelNotice = tr(
    "DUVIX lists these as proposed configurations. Ask for a quote to confirm specifications, mounting, price and availability.",
    "Konfigurasi ini ialah cadangan DUVIX. Minta sebut harga untuk mengesahkan spesifikasi, pemasangan, harga dan ketersediaan.",
    "以下为 DUVIX 拟议配置。请询价确认规格、安装方式、价格及供货情况。",
  );
  const panelCaption = tr(
    "DUVIX concept image. Confirm the stand and accessories with your quote.",
    "Imej konsep DUVIX. Sahkan kaki paparan dan aksesori dalam sebut harga.",
    "DUVIX 概念图。请在询价时确认支架及配件。",
  );
  const panelTitle = tr(
    "Interactive flat panels",
    "Panel rata interaktif",
    "交互式平板",
  );
  const compareSizes = tr("Compare sizes", "Bandingkan saiz", "比较尺寸");
  const catalogue = useMemo(() => new Map(all.map((x) => [x.id, x])), [all]);
  const find = (id: string) => catalogue.get(id)!;
  const index = useMemo(
    () =>
      new Map(
        all.map((p) => [
          p.id,
          searchIndex(p) +
            (lang ? normal(loc(p.name) + loc(p.description)) : ""),
        ]),
      ),
    [all, lang],
  );
  const searchFor = (v: Product, q: string) => isMatch(v, q, index.get(v.id)!);
  const slides = [
    ["laptop", "rog", "ASUS", tr("Republic of Gamers", "Republic of Gamers", "玩家国度"),
      "ROG Zephyrus G16", "Intel® Core™ Ultra 9  ·  GeForce RTX™ 5070  ·  16″ OLED"],
    ["ref-pd-7621", "panel", "Hikvision", "DS-D5B86RB/FP",
      tr("Interactive Flat Panel", "Panel Interaktif", "交互智能平板"),
      tr("86″ 4K Android display · Optional mobile stand", "Paparan Android 4K 86″ · Kaki beroda pilihan", "86 英寸 4K 安卓大屏 · 可选移动支架")],
    ["headphones", "audio", "SONY", tr("Wireless Audio", "Audio tanpa wayar", "无线音频"),
      "WH-1000XM5", tr("Wireless noise cancelling headphones", "Fon kepala tanpa wayar dengan pembatalan hingar", "无线降噪耳机")],
    ["ref-0bfe973c190a", "tabletSpot", "Apple", "M4",
      "iPad Air", "11″  ·  Wi-Fi  ·  128 GB"],
    ["laser", "cinema", "EPSON", tr("Home Cinema", "Pawagam rumah", "家庭影院"),
      "EpiqVision LS800", tr("Ultra short throw laser projection", "Projektor laser ultra jarak dekat", "超短焦激光投影")],
    ["ref-c76ebe69dc8e", "phoneSpot", "Samsung", "5G",
      "Galaxy S26", "12 GB RAM  ·  512 GB"],
  ];
  const unknownPrice = tr("Price on request", "Minta harga", "价格请咨询");
  const indicative = tr("Guide price", "Harga panduan", "参考价");
  const marketGuide = (v: Product) =>
    reference(v) && "myRetailGuide" in v && v.myRetailGuide === v.price;
  const freshQuote = (v: Product) =>
    reference(v) && "refreshQuote" in v && v.refreshQuote === true;
  const freshLabel = tr("Fresh quote required", "Perlu sebut harga terkini", "请重新询价");
  const priceLabel = (v: Product) => marketGuide(v)
    ? tr("Retail guide", "Panduan runcit", "零售参考价") : indicative;
  const needsPhoto = (v: Product) =>
    v.img === "retail-package" && "photoPending" in v && v.photoPending === true;
  const photoLabel = tr("Photo on request", "Foto atas permintaan", "可索取实物照片");
  const photoPlaceholder = (
    <span className="cataloguePhotoPending">
      <Camera size={35} strokeWidth={1.5} aria-hidden="true" />
      {photoLabel}
    </span>
  );
  const example = (v: Product) =>
    "examplePhoto" in v && v.examplePhoto === true;
  const exampleLabel = tr("Example photo", "Gambar contoh", "示例图片");
  const photoLabelFor = (v: Product) =>
    photoLabelForKind(v, tr) || (example(v) ? exampleLabel : "");
  const photoAlt = (v: Product) =>
    photoKind(v) ? photoLabelFor(v) + " · " + v.name : v.name;
  const photoInfo = (v: Product, detail = false) => {
    if (!photoKind(v) || !("photoCaptions" in v) || !Array.isArray(v.photoCaptions)) return null;
    const caption = v.photoCaptions[lang];
    const credit = "photoCredit" in v && typeof v.photoCredit === "string" ? v.photoCredit : "";
    return (
      <div className="productPhotoInfo">
        <strong><Camera aria-hidden="true" />{photoLabelFor(v)}</strong>
        <small>{caption}</small>
        {credit && <small className="photoCredit">{credit}</small>}
        {detail && <a className="textBtn" target="_blank" rel="noreferrer"
          href={whatsapp(tr(
            "Hi GITZ.my, could you send a current photo of the item and its model label? ",
            "Hai GITZ.my, boleh hantarkan foto terkini barang dan label modelnya? ",
            "您好，请提供商品和型号标签的最新实拍图。",
          ) + v.name)}>
          <MessageCircle />{tr("Request a current photo", "Minta foto terkini", "索取最新实拍图")}
        </a>}
      </div>
    );
  };
  const exampleNotice = (v: Product) => {
    if (!example(v)) return null;
    const note = "photoCaption" in v && typeof v.photoCaption === "string" && lang === 0
      ? v.photoCaption
      : tr(
          "Confirm the exact model and design when requesting a quote.",
          "Sahkan model dan reka bentuk semasa meminta sebut harga.",
          "询价时请确认具体型号与款式。",
        );
    return <small className="imageCaption">{exampleLabel} · {note}</small>;
  };
  const rate = (v: Product) => (v.price ? money(v.price) : unknownPrice);
  const shortPrice = (v: Product) =>
    (freshQuote(v) ? freshLabel + " · " : marketGuide(v) ? priceLabel(v) + " · " : "") + rate(v);
  const listTitle = tr("Quote list", "Senarai sebut harga", "报价清单");
  const listAdd = tr("Add to quote", "Tambah ke sebut harga", "加入报价单");
  const budgetTitle = tr("Shop by budget", "Ikut bajet", "按预算选购"),
    setupTitle = tr("Shop the setup", "Pilihan set", "场景选购"),
    projectorTitle = tr("Projector finder", "Cari projektor", "选购投影仪"),
    quickTitle = tr("Quick view", "Lihat pantas", "快速查看");

  useEffect(() => {
    // In a three-column grid 21 results finish the seventh row.
    const three = matchMedia("(760px < width <= 985px)");
    const sync = () => setPageSize(three.matches ? 21 : 20);
    sync();
    three.addEventListener("change", sync);
    return () => three.removeEventListener("change", sync);
  }, []);
  function peek(v: Product) {
    setPreview(v);
    chooseQuick(v.options.split("|")[0]);
    open("quick");
  }
  function addSet(items: Product[]) {
    const updated = [...quotation];
    for (const v of items) {
      const option = v.options.split("|")[0];
      if (!updated.some((l) => l.id === v.id && l.option === option))
        updated.push({ id: v.id, qty: 1, option });
    }
    if (updated.length > 100) {
      toast(tr("Limit of 100 items", "Had 100 item", "最多100项"));
      return;
    }
    setQuotation(updated);
    open("quotes");
  }
  const laptopTitle = tr("Laptop finder", "Cari komputer riba", "选购笔记本");
  function toast(s: string) {
    say(s);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => say(""), 2800);
  }
  function open(name = ""): void {
    if (name === "brands") brandQuery("");
    if (name === "Quotation") return requestQuote();
    fail("");
    popup("");
    show(name);
    if (modal.current) modal.current.scrollTop = 0;
  }
  function toggled(name: string) {
    popup(pop === name ? "" : name);
  }
  const services = [
    {url:"/assistant",title:tr("AI shopping assistant","Pembantu beli-belah AI","AI 购物助手"),icon:<AdvisorIcon/>},
    {url:"/business",title:tr("Business purchasing","Pembelian perniagaan","企业采购"),icon:<BriefcaseBusiness/>},
    {url:"/rewards",title:tr("GITZ Rewards","Ganjaran GITZ","GITZ 会员奖励"),icon:<RewardsIcon/>}
  ];
  const serviceMenu = services.map(s=><a className="menuButton" key={s.url} href={s.url}>{s.icon}{s.title}<ChevronRight/></a>);
  const pcTitle = tr("PC Builder","Pembina PC","自选装机");
  const home = route === "/",
    p = useMemo(
      () =>
        route.startsWith("/product/")
          ? all.find((x) => productUrl(x) === route)
          : undefined,
      [all, route],
    ),
    category = cats.findIndex((_, i) => catUrl(i) === route.split("?")[0]);
  const pageNumber = category < 0 ? 1 : Number(route.split("?page=")[1] || 1);
  const term = route.startsWith("/?q=")
    ? decodeURIComponent(route.slice(4))
    : "";
  const selectedBrand =
    route === duvixPath
      ? "DUVIX"
      : route.startsWith("/?brand=")
        ? decodeURIComponent(route.slice(8))
        : "";
  const isDeals = route === "/?deals";
  const collection = sets.find((x) => route === "/?setup=" + x.slug);
  const budget = ranges.find((r) => route === "/?" + r.slug);
  const added = route === "/?new";
  function reset() {
    more(1);
    department("");
    from("");
    wants([]);
    setProjection(null);
    filterBrand("");
    cap("");
    available(false);
    order("default");
    filterSpec("");
    expand(false);
  }
  function requestQuote(source: "auto" | "cart" | "list" = "auto") {
    if (route === "/request-a-quote" && source === "auto") {
      open();
      window.scrollTo({ top: 0 });
      return;
    }
    seedQuote(source === "cart" ? cart : source === "list" ? quotation :
      p ? [{ id: p.id, option: option || p.options.split("|")[0], qty }] :
      quotation.length ? quotation : cart);
    visit("/request-a-quote");
  }
  function visit(next: string, push = true) {
    if (push && location.pathname + location.search !== next)
      window.history.pushState({}, "", next);
    open();
    reset();
    search("");
    quantity(1);
    selectOption("");
    if (next !== "/request-a-quote") {seedQuote(null);setPcNote("")}
    setRoute(next);
    pickPhoto("");
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  function go(p: Product) {
    visit(productUrl(p));
  }
  function browse(i: number) {
    visit(catUrl(i));
  }
  function run(q = query) {
    if (q.trim()) {
      visit("/?q=" + encodeURIComponent(q.trim()));
      searchBox.current?.blur();
    }
  }
  const suggestions = useMemo(
    () =>
      query
        ? all.filter((x) => searchFor(x, query)).slice(0, 5)
        : all.slice(0, 4),
    [query, index],
  );
  function enqueue(v: Product, n = 1, variant = v.options.split("|")[0]) {
    const line = quotation.find((l) => l.id === v.id && l.option === variant);
    if (!line && quotation.length >= 100) {
      toast(tr("Limit of 100 items", "Had 100 item", "最多100项"));
      return;
    }
    setQuotation(
      line
        ? quotation.map((l) =>
            l === line ? { ...l, qty: Math.min(999, l.qty + n) } : l,
          )
        : [...quotation, { id: v.id, option: variant, qty: n }],
    );
    open("quotes");
  }
  function updateQty(i: number, n: number) {
    setQuotation(
      quotation.flatMap((l, j) =>
        i !== j ? [l] : n ? [{ ...l, qty: n }] : [],
      ),
    );
  }
  // Keep campaign parameters in the address bar without changing the store view.
  function routeFromLocation() {
    const {pathname,search} = location;
    if (pathname.startsWith("/category/")) {
      const page = new URLSearchParams(search).get("page");
      return page && /^[1-9]\d*$/.test(page) && Number(page)>1 ? pathname+"?page="+page : pathname;
    }
    if (pathname !== "/") return pathname;
    const params = new URLSearchParams(search);
    for(const key of ["q","brand","setup"]){
      const value=params.get(key);
      if(value) return "/?"+key+"="+encodeURIComponent(value);
    }
    const flag=["new","deals","all",...ranges.map(r=>r.slug)].find(k=>params.has(k));
    return flag ? "/?"+flag : "/";
  }
  function step(n: number) {
    move((n + slides.length) % slides.length);
    pause(true);
  }
  useEffect(() => {
    theme(document.documentElement.dataset.theme === "dark");
    const savedLanguage = Number(localStorage.getItem("gitz.lang"));
    changeLanguage([0,1,2].includes(savedLanguage) ? savedLanguage : 0);
    // Requests saved before accessories had model choices need a neutral option.
    setQuotation(read("quotation").filter((l: Line) => find(l.id)).map((line: Line) =>
      !line.option && find(line.id)?.options.startsWith("Confirm model|")
        ? { ...line, option: "Confirm model" }
        : line,
    ));
    setCart(read("cart").filter((l: Line) => find(l.id)));
    setWish(read("guest.wish"));
    setAlerts(read("guest.alerts"));
    seen(read("recent"));
    comparing(read("compare").filter(find));
    if (location.search && location.pathname === "/") visit(routeFromLocation(), false);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) pause(true);
    const closeOutside = (e: Event) => {
      if (!nav.current?.contains(e.target as Node)) popup("");
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") popup("");
      if (
        e.key === "/" &&
        !["INPUT", "SELECT", "TEXTAREA"].includes(
          (e.target as HTMLElement)?.tagName,
        ) &&
        !modal.current?.open
      ) {
        e.preventDefault();
        searchBox.current?.focus();
      }
    };
    const back = () => visit(routeFromLocation(), false);
    // Only pin the shopping rows once the utility bar has cleared the viewport.
    const bar = utilityBar.current;
    const header = nav.current;
    let threshold = 0;
    // Accumulate small scrolls and ignore touch bounce at the page edges.
    let anchor = window.scrollY;
    const reveal = () => {
      header?.removeAttribute("data-away");
      anchor = window.scrollY;
    };
    const scroll = () => {
      const y = Math.max(0, Math.min(window.scrollY, document.documentElement.scrollHeight - window.innerHeight));
      const hidden = header?.hasAttribute("data-away");
      if (y <= threshold + 48 || (hidden && y <= anchor - 6)) {
        reveal();
      } else if (!hidden && y >= threshold + 148 && y >= anchor + 16) {
        if (!header?.querySelector(".drop, .mega, :focus-visible")) {
          header?.setAttribute("data-away", "");
        }
        anchor = y;
      } else {
        anchor = hidden ? Math.max(anchor, y) : Math.min(anchor, y);
      }
      header?.toggleAttribute("data-floating", y >= threshold && y > 0);
      header?.toggleAttribute("data-compact", y >= threshold + 48);
      up(y > 480);
    };
    const measure = () => {
      threshold = bar ? bar.getBoundingClientRect().bottom + window.scrollY : 0;
      scroll();
    };
    const observer = new ResizeObserver(measure);
    header?.addEventListener("focusin", reveal);
    if (bar) observer.observe(bar);
    measure();
    document.addEventListener("pointerdown", closeOutside);
    window.addEventListener("keydown", key);
    window.addEventListener("popstate", back);
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("pageshow", measure);
    const sessionChanged = (e: StorageEvent) => {
      if (e.key === "gitz.account-change") location.reload();
    };
    const restoreAccount = (e: PageTransitionEvent) => {
      if (e.persisted) location.reload();
    };
    window.addEventListener("storage", sessionChanged);
    window.addEventListener("pageshow", restoreAccount);
    const request = new AbortController();
    fetch("/api/store", { cache: "no-store", signal: request.signal })
      .then((r) => r.json())
      .then((a: any) => {
        auth(a);
        if (a.email) {
          const nextWish = a.profile?.wish ?? [];
          const nextAlerts = a.profile?.alerts ?? [];
          storedProfile.current = JSON.stringify({
            wish: nextWish,
            alerts: nextAlerts,
          });
          setWish(nextWish);
          setAlerts(nextAlerts);
        }
        if (sessionStorage.getItem("gitz.show-account")) {
          sessionStorage.removeItem("gitz.show-account");
          if (a.email) open("account");
        }
      })
      .catch(() => {
        if (!request.signal.aborted)
          toast(
            tr(
              "Account service unavailable",
              "Perkhidmatan akaun tidak tersedia",
              "账户服务暂时不可用",
            ),
          );
      })
      .finally(() => {
        if (!request.signal.aborted) started(true);
      });
    return () => {
      request.abort();
      window.removeEventListener("storage", sessionChanged);
      window.removeEventListener("pageshow", restoreAccount);
      document.removeEventListener("pointerdown", closeOutside);
      window.removeEventListener("keydown", key);
      window.removeEventListener("popstate", back);
      header?.removeEventListener("focusin", reveal);
      observer.disconnect();
      window.removeEventListener("pageshow", measure);
      window.removeEventListener("scroll", scroll);
    };
  }, []);
  useEffect(() => {
    if (!ready) return;
    save("quotation", quotation);
    save("cart", cart);
    save("compare", compare);
  }, [cart, compare, quotation, ready]);
  const storedProfile = useRef("");
  useEffect(() => {
    if (!ready) return;
    if (!account.email) {
      save("guest.wish", wish);
      save("guest.alerts", alerts);
      return;
    }
    const snapshot = JSON.stringify({ wish, alerts });
    if (storedProfile.current === snapshot) return;
    const id = setTimeout(() => {
      post({ action: "profile", data: { wish, alerts } })
        .then(() => {
          storedProfile.current = snapshot;
        })
        .catch(() =>
          toast(
            tr(
              "Could not save your changes.",
              "Perubahan anda gagal disimpan.",
              "无法保存更改。",
            ),
          ),
        );
    }, 400);
    return () => clearTimeout(id);
  }, [wish, alerts, ready, account.email]);
  useEffect(() => {
    if (!p) return;
    const rec = [
      p.id,
      ...read("recent").filter((id: string) => id !== p.id),
    ].slice(0, 10);
    seen(rec);
    save("recent", rec);
  }, [p]);
  useEffect(() => {
    if (!home || paused || over || pop || panel) return;
    const id = setInterval(() => {
      if (!document.hidden) move((i) => (i + 1) % slides.length);
    }, 6000);
    return () => clearInterval(id);
  }, [home, paused, over, pop, panel]);
  useEffect(() => {
    if (panel) {
      modal.current?.showModal();
      document.body.style.overflow = "hidden";
    } else {
      modal.current?.close();
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [panel]);
  function changeLanguage(i: number) {
    setLang(i);
    document.documentElement.lang = ["en-MY", "ms", "zh-Hans"][i];
    localStorage.setItem("gitz.lang", String(i));
    popup("");
  }
  function changeTheme() {
    const t = dark ? "light" : "dark";
    theme(!dark);
    document.documentElement.dataset.theme = t;
    localStorage.setItem("gitz.theme", t);
  }
  const cartTitle = tr("Shopping cart", "Troli beli-belah", "购物车"),
    wishTitle = tr("Wishlist", "Senarai hajat", "收藏夹"),
    addText = tr("Add to cart", "Tambah ke troli", "加入购物车"),
    compareText = tr("Compare", "Bandingkan", "比较"),
    priceText = tr("Price", "Harga", "价格"),
    shopAll = tr("Shop all", "Beli semua", "浏览全部"),
    stockText = tr("In stock", "Ada stok", "有货"),
    sold = tr("Out of stock", "Habis stok", "缺货"),
    quote = tr("Request a quote", "Minta sebut harga", "索取报价"),
    next = tr("Shop now", "Beli sekarang", "立即选购"),
    acc = tr("Account", "Akaun", "我的账户"),
    allCats = tr("All Categories", "Semua Kategori", "所有类别"),
    deals = tr("Deals", "Promosi", "优惠"),
    track = tr("Track order", "Jejak pesanan", "查询订单"),
    biz = tr("For Business", "Perniagaan", "企业采购"),
    view = tr("View all", "Lihat semua", "查看全部");
  const cartCount = cart.reduce((tot, l) => tot + l.qty, 0),
    total = cart.reduce((tot, l) => tot + find(l.id).price * l.qty, 0);
  const fee = shipping(postal, pickup);
  const count = (id: string) =>
    cart.reduce((t, l) => (l.id === id ? t + l.qty : t), 0);
  function add(
    item: Product,
    n = 1,
    opt = item.options.split("|")[0],
    checkout = false,
  ) {
    if (n + count(item.id) > item.stock) {
      toast(tr("Stock limit reached", "Stok terhad", "已达库存上限"));
      return;
    }
    const found = cart.find((l) => l.id === item.id && l.option === opt);
    setCart(
      found
        ? cart.map((l) => (l === found ? { ...l, qty: l.qty + n } : l))
        : [...cart, { id: item.id, qty: n, option: opt }],
    );
    open(checkout ? "checkout" : "cart");
  }
  function favorite(id: string) {
    const has = wish.includes(id);
    setWish(has ? wish.filter((v) => v !== id) : [id, ...wish]);
    toast(
      has
        ? tr("Removed from wishlist", "Dibuang daripada senarai", "已移除收藏")
        : tr("Saved to wishlist", "Disimpan", "已收藏"),
    );
  }
  function toggleCompare(id: string) {
    if (compare.includes(id)) comparing(compare.filter((v) => v !== id));
    else if (compare.length < 4) comparing([...compare, id]);
    else toast("Compare up to 4 products.");
  }
  function watch(v: Product) {
    setAlerts(
      alerts.some((x) => x.id === v.id)
        ? alerts.filter((x) => x.id !== v.id)
        : [...alerts, { id: v.id, price: v.price, stock: v.stock }],
    );
  }

  const brandCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const v of all) counts.set(v.brand, (counts.get(v.brand) || 0) + 1);
    return counts;
  }, [all]);
  const brandList = useMemo(
    () => Array.from(brandCounts.keys()).sort(),
    [brandCounts],
  );
  const brandRail = priorityBrands.filter((b) => brandList.includes(b));
  const label = collection
    ? collection.title[lang]
    : added
      ? tr("Explore more", "Terokai lagi", "更多选择")
      : budget
        ? budgetLabel(budget, tr)
        : category >= 0
          ? cats[category][lang]
          : term
            ? "“" + term + "”"
            : isDeals
              ? tr("All deals", "Semua promosi", "全部优惠")
              : selectedBrand || tr("All products", "Semua produk", "全部商品");
  const sale = useMemo(
    () =>
      all
        .filter((v) => v.price > 0 && v.price < v.was)
        .sort((a, b) => b.was - b.price - (a.was - a.price)),
    [all],
  );
  const newItems = useMemo(
    () => all.filter((v) => v.id.startsWith("ref-")),
    [all],
  );
  const activeRange = budget || ranges[range];
  const valueItems = useMemo(
    () =>
      all.filter(
        (v) =>
          v.price >= activeRange.min &&
          v.price < activeRange.max &&
          !v.specs.includes("Condition:"),
      ),
    [all, activeRange],
  );
  const budgetCards = useMemo(() => {
    if (activeRange.min !== 1) return mix(valueItems, 10);
    // Choose a varied first shelf. Only feature models still in this price band.
    const picks = [
      "controller",
      "keyboard",
      "ssd",
      "router",
      "ref-143c032fca85",
      "ref-966e6a9bba30",
      "ref-51e9670da6db",
      "ref-6130bfd205d7",
      "ref-26a013c2f28f",
      "ref-3f11750139b8",
    ];
    const ranked = picks
      .map((id) => valueItems.find((v) => v.id === id))
      .filter((v): v is Product => !!v);
    return mix(
      [...ranked, ...valueItems.filter((v) => !picks.includes(v.id))],
      10,
    );
  }, [valueItems, activeRange]);
  const topPicks = useMemo(
    () => all.filter((v) => v.price >= 500 && v.stock > 0),
    [all],
  );
  const shelf = [topPicks.length >= 10 ? topPicks : all, newItems, sale][
    featured
  ];
  const pool = useMemo(
    () =>
      home || p
        ? []
        : collection
          ? all.filter(collection.match)
          : budget
            ? valueItems
            : added
              ? newItems
              : isDeals
                ? sale
                : all.filter(
                    (v) =>
                      (category < 0 || v.cat === category) &&
                      (!selectedBrand || v.brand === selectedBrand) &&
                      (!term || searchFor(v, term)),
                  ),
    [route, index, valueItems],
  );
  const duvixCollection =
    selectedBrand === "DUVIX" &&
    pool.length > 0 &&
    pool.every((v) => panelSize(v));
  const chosenPool = useMemo(
    () => (subcat ? pool.filter((v) => v.cat === +subcat) : pool),
    [pool, subcat],
  );
  const specFilters = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of chosenPool)
      for (const s of p.specs.split("|")) {
        if (s && !/^(Reference|Compatible models):/.test(s))
          counts.set(s, (counts.get(s) || 0) + 1);
      }
    return Array.from(counts)
      .filter(([_, n]) => chosenPool.length < 25 || n >= 2)
      .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }));
  }, [chosenPool]);
  const results = useMemo(
    () =>
      chosenPool
        .filter(
          (v) =>
            (!stock || v.stock > 0) &&
            (!brand || v.brand === brand) &&
            (!price || (v.price > 0 && v.price <= +price)) &&
            (!minimum || v.price >= +minimum) &&
            (!spec || v.specs.split("|").includes(spec)) &&
            (!projection ||
              projectorMatches(
                v,
                projection.purpose,
                0,
                projection.resolution,
                projection.near,
              )) &&
            preferences.every((w) => v.specs.split("|").includes(w)),
        )
        .sort((a, b) =>
          sort === "up"
            ? (a.price || Infinity) - (b.price || Infinity)
            : sort === "down"
              ? b.price - a.price
              : sort === "name"
                ? a.name.localeCompare(b.name)
                : 0,
        ),
    [
      chosenPool,
      stock,
      brand,
      price,
      minimum,
      spec,
      sort,
      preferences,
      projection,
    ],
  );
  useEffect(
    () => more(1),
    [
      chosenPool,
      stock,
      brand,
      price,
      minimum,
      spec,
      sort,
      preferences,
      projection,
    ],
  );
  const paged = category >= 0 && !stock && !brand && !price && !minimum &&
    !spec && !projection && !preferences.length && !subcat && sort === "default";
  const offset = paged ? (pageNumber - 1) * batch : 0;
  const limit = offset + (paged ? batch : pageSize) * pages;
  const productCounts = useMemo(
    () => cats.map((_, i) => all.filter((v) => v.cat === i).length),
    [all],
  );
  const onRequest = tr("On request", "Atas permintaan", "询价");
  const guideNotice = tr(
    "Guide prices are estimates. Request a quote to confirm stock, pricing and warranty.",
    "Harga panduan ialah anggaran. Minta sebut harga untuk mengesahkan stok, harga dan waranti.",
    "参考价仅供参考，请询价确认库存、价格和保修。",
  );
  const pricingNote = (v: Product) => freshQuote(v) ? tr(
    "Request a fresh quote for this storage capacity to confirm the current price, stock and warranty.",
    "Minta sebut harga terkini untuk kapasiti storan ini bagi mengesahkan harga, stok dan waranti.",
    "请按此存储容量重新询价，确认当前价格、库存和保修。",
  ) : marketGuide(v) ? tr(
    "Based on Malaysian retail prices checked on 26 Dec 2026. Request a GITZ.my quote for the current price, stock and warranty.",
    "Berdasarkan harga runcit Malaysia yang disemak pada 26 Dis 2026. Minta sebut harga GITZ.my untuk harga semasa, stok dan waranti.",
    "参考马来西亚于2026年12月26日核实的零售价。请向 GITZ.my 询价，确认当前价格、库存和保修。",
  ) : guideNotice;
  const hints = (v: Product) =>
    parseSpecs(v)
      .filter(([k]) =>
        [
          "Type",
          "Display",
          "Sensor",
          "Screen size",
          "Main camera",
          "Kit",
          "Memory",
          "Storage",
          "Graphics",
          "Refresh rate",
          "Brightness",
          "Resolution",
          "Panel",
          "System",
          "Power",
          "Capacity",
          "Technology",
          "Connection",
          "Drive bays",
        ].includes(k),
      )
      .map(([k, b]) =>
        k === "Memory" ? b + " RAM" : k === "Drive bays" ? b + "-bay" : b,
      )
      .filter(Boolean)
      .slice(0, 3)
      .join(" · ");
  const heart = (v: Product) => (
    <button
      aria-label={wishTitle + " · " + v.name}
      className={"icon fav " + (wish.includes(v.id) ? "on" : "")}
      aria-pressed={wish.includes(v.id)}
      onClick={() => favorite(v.id)}
    >
      <Heart size={20} fill={wish.includes(v.id) ? "currentColor" : "none"} />
    </button>
  );
  const catTile = (c: string[], i: number) => (
    <a
      key={c[0]}
      href={catUrl(i)}
      onClick={(e) => {
        e.preventDefault();
        browse(i);
      }}
      className="catTile"
    >
      <img src={image(c[3])} alt="" loading="lazy" />
      <span>{c[lang]}</span>
      <small className="catCount">
        {productCounts[i].toLocaleString("en-MY")} {tr("items","item","件")}
      </small>
    </a>
  );
  function cards(list: Product[], extra = "") {
    return (
      <div className={"cards " + extra}>
        {list.map((v) => (
          <article className="card" key={v.id}>
            {heart(v)}
            {v.price > 0 && v.was > v.price && (
              <span className="sale">
                −{Math.round(((v.was - v.price) * 100) / v.was)}%
              </span>
            )}
            <a
              href={productUrl(v)}
              onClick={(e) => {
                if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
                e.preventDefault();
                go(v);
              }}
            >
              <div className="cardImg">
                {needsPhoto(v) ? photoPlaceholder : <>
                <img key={v.img} loading="lazy" decoding="async" src={image(v.img)} alt=""
                  onError={e=>{e.currentTarget.hidden=true;}}/>
                <span className="photoMissing"><Package/>{tr("Photo unavailable","Foto tidak tersedia","暂无图片")}</span>
                </>}
              </div>
              <small>
                {panelSize(v)
                  ? "DVX-IFP-" +
                    panelSize(v) +
                    " · " +
                    tr("Proposed", "Cadangan", "拟议配置")
                  : reference(v)
                    ? (v.price ? priceLabel(v) : onRequest) +
                      " · " +
                      cats[v.cat][lang]
                    : v.stock
                      ? cats[v.cat][lang]
                      : sold}
              </small>
              <h3 title={loc(v.name)}>{loc(v.name)}</h3>
              {panelSize(v) && (
                <small className="cardSpecs">
                  {loc(
                    parseSpecs(v).find(([k]) => k === "Suggested space")?.[1] ||
                      "",
                  )}
                </small>
              )}
              {freshQuote(v) && <small className="freshQuoteFlag">{freshLabel}</small>}
              {photoLabelFor(v) && <small className={photoKind(v) ? "cardPhotoNote" : "cardSpecs"}>{photoLabelFor(v)}</small>}
              {illustration(v) && !needsPhoto(v) && (
                <small className="cardSpecs">{tr("Illustration","Ilustrasi","示意图")} · {hints(v)}</small>
              )}
            </a>
            <div className="row cost">
              <div>
                <b>{rate(v)}</b>
                {v.price > 0 && v.was > v.price && <s>{money(v.was)}</s>}
              </div>
              <button
                className="cartPlus"
                aria-label={
                  reference(v)
                    ? (v.options ? tr("Choose options", "Pilih pilihan", "选择规格") : listAdd) + " · " + v.name
                    : v.stock
                      ? addText
                      : sold
                }
                title={reference(v) ? (v.options ? tr("Choose options", "Pilih pilihan", "选择规格") : listAdd) : undefined}
                onClick={() =>
                  reference(v) ? (v.options ? peek(v) : enqueue(v)) : v.stock ? add(v) : go(v)
                }
              >
                {reference(v) ? (
                  <ClipboardList />
                ) : v.stock ? (
                  <ShoppingCart />
                ) : (
                  <Bell />
                )}
              </button>
            </div>
            <div className="cardTools">
              <button
                aria-pressed={compare.includes(v.id)}
                className={
                  "compareLink " + (compare.includes(v.id) ? "active" : "")
                }
                onClick={() => toggleCompare(v.id)}
              >
                {compare.includes(v.id) ? <Check /> : <Scale />}
                {compareText}
              </button>
              <button
                className="peek"
                aria-label={quickTitle + " · " + v.name}
                title={quickTitle}
                onClick={() => peek(v)}
              >
                <Eye />
                <span>{quickTitle}</span>
              </button>
            </div>
          </article>
        ))}
      </div>
    );
  }
  const smallRow = (v: Product) => (
    <button className="mini" key={v.id} onClick={() => go(v)}>
      <img src={image(v.img)} alt="" />
      <span>
        {v.name}
        <small>{photoKind(v) && photoLabelFor(v) + " · "}{shortPrice(v)}</small>
      </span>
      <ChevronRight />
    </button>
  );
  const categoriesGrid = <div className="catGrid">{cats.map(catTile)}</div>;
  function pricing(v: Product) {
    return (
      <div className="pricing">
        {reference(v) && !!v.price && <small>{priceLabel(v)}</small>}
        <b>{rate(v)}</b>
        {freshQuote(v) && <small className="freshQuoteFlag">{freshLabel}</small>}
        {v.price > 0 && v.was > v.price && <s>{money(v.was)}</s>}
      </div>
    );
  }
  const msg = (message: string) => (
    <a
      href={whatsapp(message)}
      className="btn outline"
      target="_blank"
      rel="noreferrer"
    >
      <MessageCircle />
      WhatsApp
    </a>
  );
  const heading = (title: string, action: () => void, text = view) => (
    <div className="sectionHead">
      <h2>{title}</h2>
      <button className="textBtn" onClick={action}>
        {text}
        <ChevronRight />
      </button>
    </div>
  );
  const themeButton = (
    <button
      className="icon theme"
      aria-label={dark ? "Light mode" : "Dark mode"}
      onClick={changeTheme}
    >
      {dark ? <Sun /> : <Moon />}
    </button>
  );
  const language = (
    <div className="relative lang">
      <button onClick={() => toggled("lang")} className="row">
        <Globe />
        <b>{["EN", "BM", "中文"][lang]}</b>
        <ChevronDown className="tiny" />
      </button>
      {pop === "lang" && (
        <div className="drop">
          {modes.map((v, i) => (
            <button key={v} onClick={() => changeLanguage(i)}>
              {v}
              {lang === i && <Check />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
  const top = (
    <header ref={nav} className="storeHeader">
      <div className="headerSurface">
      <div className="wrap mainNav">
        <button
          className="icon hamburger"
          aria-label={tr("Menu","Menu","菜单")}
          onClick={() => open("menu")}
        >
          <Menu />
        </button>
        <a
          className="homeLink"
          aria-label="GITZ.my"
          href="/"
          onClick={(e) => {
            e.preventDefault();
            visit("/");
          }}
        >
          <Logo />
        </a>
        <form
          className="search"
          onSubmit={(e) => {
            e.preventDefault();
            run();
          }}
        >
          <button aria-label={tr("Search","Cari","搜索")} type="submit">
            <Search />
          </button>
          <input
            ref={searchBox}
            placeholder={tr(
              "Search GITZ…",
              "Cari produk…",
              "搜索商品…",
            )}
            value={query}
            onFocus={() => popup("search")}
            onChange={(e) => {
              search(e.target.value);
              popup("search");
            }}
            aria-label={tr("Search products","Cari produk","搜索商品")}
          />
          {query ? (
            <button
              type="button"
              aria-label={tr("Clear","Kosongkan","清空")}
              onClick={() => {
                search("");
                searchBox.current?.focus();
              }}
            >
              <X />
            </button>
          ) : (
            <kbd>/</kbd>
          )}
          {pop === "search" && (
            <div className="drop searchPop">
              <div className="row between">
                <b>
                  {query
                    ? tr("Suggestions", "Cadangan", "推荐")
                    : tr("Popular products", "Produk popular", "热门商品")}
                </b>
                <button
                  type="button"
                  aria-label={tr("Close suggestions","Tutup cadangan","关闭建议")}
                  onClick={() => popup("")}
                >
                  <X />
                </button>
              </div>
              {!query && (
                <div className="pills">
                  {["RTX 5060", "OLED", "Wi-Fi 7", "16 GB", "4K"].map((t) => (
                    <button type="button" key={t} onClick={() => run(t)}>
                      {t}
                    </button>
                  ))}
                </div>
              )}
              {suggestions.map((v) => (
                <button
                  type="button"
                  key={v.id}
                  className="mini"
                  onClick={() => go(v)}
                >
                  <img src={image(v.img)} alt="" />
                  <span>
                    {v.name}
                    <small>{photoKind(v) && photoLabelFor(v) + " · "}{shortPrice(v)}</small>
                  </span>
                </button>
              ))}
              {!suggestions.length && (
                <p>
                  {tr(
                    "No matches. Try a different model or brand.",
                    "Cuba jenama atau model lain.",
                    "请尝试其他型号或品牌。",
                  )}
                </p>
              )}
              {!!query && (
                <button className="textBtn" type="submit">
                  {view}
                  <ChevronRight />
                </button>
              )}
            </div>
          )}
        </form>
        <a
          href="/request-a-quote"
          className="btn headerQuote"
          aria-label={quote}
          onClick={(e) => {
            if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            requestQuote();
          }}
        >
          <FileText aria-hidden="true" />
          <span>{quote}</span>
          <span>{tr("Get quote", "Sebut harga", "索取报价")}</span>
        </a>
        <div className="actions">
          {language}
          {themeButton}
          <i />
          <button
            className="icon favTop"
            aria-label={wishTitle}
            onClick={() => open("wish")}
          >
            <Heart />
            {!!wish.length && <em>{wish.length}</em>}
          </button>
          <button
            className="icon acct"
            aria-label={acc}
            onClick={() => open("account")}
          >
            <UserRound />
          </button>
          <button
            className="icon basket"
            aria-label={cartTitle}
            onClick={() => open("cart")}
          >
            <ShoppingCart />
            <em>{cartCount}</em>
          </button>
        </div>
      </div>
      <div className="navLine">
        <nav className="wrap">
          <button
            className="row allCat"
            aria-expanded={pop === "categories"}
            onClick={() => toggled("categories")}
          >
            <LayoutGrid />
            {allCats}
            <ChevronDown className="tiny" />
          </button>
          <i />
          <a className="row pcNav" href="/pc-builder"><Cpu/>{pcTitle}</a>
          {cats.slice(0, 8).map((c, i) => (
            <a
              key={i}
              className={category === i ? "active" : ""}
              href={catUrl(i)}
              onClick={(e) => {
                e.preventDefault();
                browse(i);
              }}
            >
              {c[lang]}
            </a>
          ))}
          <button className="row dealBtn" onClick={() => visit("/?deals")}>
            <Tag />
            {deals}
          </button>
        </nav>
        {pop === "categories" && (
          <div className="mega">
            <div className="wrap">
              {heading(allCats, () => visit("/?all"), shopAll)}
              {categoriesGrid}
              <div className="row menuEnd">
                <button onClick={() => open("finder")}>
                  <Laptop />
                  {laptopTitle}
                </button>
                <button onClick={() => open("projectors")}>
                  <Projector />
                  {projectorTitle}
                </button>
                <button onClick={() => open("Quotation")}>
                  <BriefcaseBusiness />
                  {biz}
                </button>
                <button onClick={() => open("track")}>
                  <Truck />
                  {track}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
      </div>
    </header>
  );
  const hero = (
    <section
      aria-label={tr("Featured products","Produk pilihan","精选商品")}
      className="hero"
      onTouchStart={e=>{const touch=e.touches[0]; swipe.current=e.touches.length===1?[touch.clientX,touch.clientY]:null}}
      onTouchEnd={e=>{
        const start=swipe.current;
        swipe.current=null;
        const end=e.changedTouches[0];
        if(!start||!end)return;
        const dx=end.clientX-start[0],dy=end.clientY-start[1];
        if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.6)step(slide+(dx<0?1:-1));
      }}
      onMouseEnter={() => hover(true)}
      onMouseLeave={() => hover(false)}
      onFocus={() => hover(true)}
      onBlur={() => hover(false)}
    >
      {slides.map(([id, banner, make, series, title, subtitle], i) => {
        const v = find(id);
        const spotlight = banner === "panel" || banner === "tabletSpot" || banner === "phoneSpot";
        return (
          <div
            key={id}
            aria-hidden={i !== slide}
            className={"slide " + (spotlight ? "productSpot " : "") + banner + (i === slide ? " shown" : "")}
          >
            <div className={spotlight ? "spotImage" : "scene"}>
              <img
                src={image(spotlight ? v.img : banner)}
                alt=""
                fetchPriority={i === slide ? "high" : "low"}
                decoding="async"
              />
            </div>
            <div className="wrap heroWrap">
              <div className="heroCopy">
                <div className="overline">
                  {spotlight ? <strong>{make}</strong> : (
                    <img className="make" src={"/brands/" + make.toLowerCase() + ".svg"} alt={make} />
                  )}
                  <i />
                  {series}
                </div>
                <h2>{title}</h2>
                <p>{subtitle}</p>
                <div className="row heroAction">
                  <button tabIndex={i === slide ? 0 : -1} onClick={() => go(v)}>
                    {spotlight ? tr("View details", "Lihat butiran", "查看详情") : next}
                  </button>
                  <span>
                    {!!v.price && (reference(v) ? priceLabel(v) : tr("From", "Dari", "起价"))} <b>{rate(v)}</b>
                  </span>
                </div>
              </div>
            </div>
          </div>
        );
      })}
      <div className="wrap heroControls">
        <div className="dots">
          {slides.map((s, i) => (
            <button
              key={i}
              aria-label={s[4]}
              aria-pressed={slide === i}
              onClick={() => step(i)}
            >
              <i />
            </button>
          ))}
          <button
            className="play"
            aria-label={paused ? tr("Play slideshow","Mainkan slaid","播放幻灯片") : tr("Pause slideshow","Jeda slaid","暂停幻灯片")}
            onClick={() => {
              pause(!paused);
              hover(false);
            }}
          >
            {paused ? <Play /> : <Pause />}
          </button>
        </div>
        <div className="arrows">
          <button aria-label={tr("Previous banner","Sebelumnya","上一张")} onClick={() => step(slide - 1)}>
            <ChevronLeft />
          </button>
          <button aria-label={tr("Next banner","Seterusnya","下一张")} onClick={() => step(slide + 1)}>
            <ChevronRight />
          </button>
        </div>
      </div>
    </section>
  );
  const underneath = (
    <>
      {recent.some((id) => find(id) && id !== p?.id) && (
        <section className="block wrap">
          {heading(
            tr("Recently Viewed", "Baru Dilihat", "最近浏览"),
            () => {
              seen([]);
              save("recent", []);
            },
            tr("Clear", "Kosongkan", "清空"),
          )}
          {cards(
            recent
              .filter(find)
              .filter((id) => id !== p?.id)
              .map(find),
            "recentRail",
          )}
        </section>
      )}
    </>
  );
  const main = (
    <>
      <h1 className="storeSr">{tr("GITZ Malaysia — Computers, electronics and AV","GITZ Malaysia — Komputer, elektronik dan AV","GITZ 马来西亚 · 电脑、电子及影音设备")}</h1>
      <div className="wrap showroom">
        {hero}
        <div className="spotTools">
          <a href="/pc-builder" className="buildPromo">
            <img src={image("desktop")} alt="" />
            <span><Cpu/>{pcTitle}</span>
            <strong>{tr("Build your PC","Bina PC anda","组装你的电脑")}</strong>
            <small>{tr("Choose parts","Pilih komponen","选择配件")} <ArrowUpRight/></small>
          </a>
          <a href="/assistant" className="matchPromo">
            <img src={image("headphones")} alt="" />
            <span><AdvisorIcon/>{tr("AI assistant","Pembantu AI","AI 助手")}</span>
            <strong>{tr("Find your match","Cari pilihan anda","挑选合适商品")}</strong>
            <small>{tr("Ask GITZ","Tanya GITZ","咨询 GITZ")} <ArrowUpRight/></small>
          </a>
        </div>
      </div>
      <Shortcuts
        titles={[laptopTitle, projectorTitle, budgetTitle, setupTitle]}
        open={open}
      />

      <section className="block wrap cats">
        <div className="sectionHead">
          <h2>{tr("Shop by Category", "Beli Ikut Kategori", "按类别选购")}</h2>
          <div className="tabs">
            {[
              tr("Popular", "Popular", "热门"),
              tr("Office & mobile", "Pejabat & mobil", "办公与移动"),
              tr("PC & networking", "PC & rangkaian", "电脑与网络"),
              tr("AV & projection", "AV & projektor", "影音与投影"),
            ].map((l, i) => (
              <button
                key={l}
                onClick={() => changeShelf(i)}
                aria-pressed={shelfPage === i}
                className={shelfPage === i ? "chosen" : ""}
              >
                {l}
              </button>
            ))}
          </div>
          <button className="textBtn" onClick={() => open("cats")}>
            {view} ({cats.length})
          </button>
        </div>
        <div className="catGrid">
          {departments[shelfPage].map((i) => catTile(cats[i], i))}
        </div>
      </section>
      <section className="block wrap featured">
        <div className="sectionHead">
          <h2>{tr("Featured Products", "Produk Pilihan", "精选商品")}</h2>
          <div className="row tabs">
            {[
              tr("Top Picks", "Pilihan", "精选"),
              tr("Explore more", "Terokai lagi", "更多选择"),
              deals,
            ].map((l, i) => (
              <button
                key={i}
                aria-pressed={featured === i}
                className={featured === i ? "chosen" : ""}
                onClick={() => feature(i)}
              >
                {l}
              </button>
            ))}
          </div>
          <button
            className="textBtn"
            onClick={() =>
              visit(
                featured === 2 ? "/?deals" : featured === 1 ? "/?new" : "/?all",
              )
            }
          >
            {view}
            <ChevronRight />
          </button>
        </div>
        {cards(mix(shelf, 10), "shelfRows")}
      </section>
      <section className="wrap block shopServices">
        <div>
          <BriefcaseBusiness/>
          <h2>{tr("Buying for a team?", "Membeli untuk pasukan?", "为团队采购？")}</h2>
          <p>{tr("Prepare a bulk order, attach a purchase order and track your quote.", "Sediakan pesanan pukal, lampirkan pesanan pembelian dan semak sebut harga.", "准备批量订单，附上采购单并追踪报价。")}</p>
          <a href="/business">{services[1].title} <ArrowUpRight/></a>
        </div>
        <div>
          <RewardsIcon/>
          <h2>{services[2].title}</h2>
          <p>{tr("Join for free and get your digital membership card. Points are not active yet.","Daftar percuma dan dapatkan kad ahli digital. Mata belum aktif.","免费加入，领取电子会员卡。积分尚未启用。")}</p>
          <a href="/rewards">{tr("View membership","Lihat keahlian","查看会员信息")} <ArrowUpRight/></a>
        </div>
      </section>
      <SetupShop
        tr={tr}
        lang={lang}
        title={setupTitle}
        find={find}
        peek={peek}
        visit={visit}
        addSet={addSet}
      />
      <section id="budget" className="wrap block">
        <div className="sectionHead shelfHeading">
          <h2>{budgetTitle}</h2>
          <div className="tabs">
            {ranges.map((r, i) => (
              <button
                key={r.slug}
                className={range === i ? "chosen" : ""}
                aria-pressed={range === i}
                onClick={() => chooseRange(i)}
              >
                {budgetLabel(r, tr)}
              </button>
            ))}
          </div>
          <button
            className="textBtn"
            onClick={() => visit("/?" + ranges[range].slug)}
          >
            {view} ({valueItems.length})<ChevronRight />
          </button>
        </div>
        {cards(budgetCards, "shelfRows")}
      </section>
      <section className="block wrap">
        {heading(tr("Shop by Brand", "Beli Ikut Jenama", "品牌专区"), () =>
          open("brands"),
        )}
        <div
          className="brands"
          style={{ "--brand-count": brandRail.length } as CSSProperties}
        >
          {[...brandRail, ...brandRail].map((b, i) => (
            <button
              key={i}
              tabIndex={i >= brandRail.length ? -1 : 0}
              onClick={() => visit(brandPath(b))}
            >
              {b === "GITZ" ? (
                <Logo brandOnly />
              ) : b === "DUVIX" ? (
                duvixLogo
              ) : (
                <img
                  alt={b}
                  loading="lazy"
                  width={wordmarkWidths[b]}
                  src={"/brands/" + b.toLowerCase().replace("-", "") + ".svg"}
                />
              )}
            </button>
          ))}
        </div>
      </section>
      <section className="block wrap">
        <div className="sectionHead">
          <h2>{tr("Buying Guides", "Panduan Membeli", "选购指南")}</h2>
        </div>
        <div className="guides">
          {guides.map((g, i) => (
            <button
              key={i}
              onClick={() => {
                article(i);
                open("guide");
              }}
            >
              <img
                loading="lazy"
                alt=""
                src={image(["rog", "cinema", "audio"][i])}
              />
              <h3>{g.title[lang]}</h3>
            </button>
          ))}
        </div>
      </section>
      {underneath}
    </>
  );
  const filters = (
    <>
      {category < 0 && (
        <select
          aria-label="Category"
          value={subcat}
          onChange={(e) => {
            department(e.target.value);
            filterBrand("");
            filterSpec("");
          }}
        >
          <option value="">{allCats}</option>
          {cats.map(
            (v, i) =>
              pool.some((x) => x.cat === i) && (
                <option key={i} value={i}>
                  {v[lang]} ({pool.filter((x) => x.cat === i).length})
                </option>
              ),
          )}
        </select>
      )}
      <select
        aria-label="Brand"
        value={brand}
        onChange={(e) => filterBrand(e.target.value)}
      >
        <option value="">{tr("All brands", "Semua jenama", "全部品牌")}</option>
        {Array.from(new Set(chosenPool.map((v) => v.brand)))
          .sort()
          .map((b) => (
            <option key={b}>{b}</option>
          ))}
      </select>
      <input
        type="number"
        min={0}
        aria-label="Minimum price"
        placeholder={tr("Min price (RM)", "Harga min (RM)", "最低价 (RM)")}
        value={minimum}
        onChange={(e) => from(e.target.value)}
      />
      <input
        aria-label="Maximum price"
        type="number"
        placeholder={tr("Max price (RM)", "Harga maks (RM)", "最高价 (RM)")}
        min={1}
        value={price}
        onChange={(e) => cap(e.target.value)}
      />
      {(category >= 0 || subcat) && (
        <select
          aria-label="Specifications"
          value={spec}
          onChange={(e) => filterSpec(e.target.value)}
        >
          <option value="">
            {tr("Specifications", "Spesifikasi", "规格")}
          </option>
          {specFilters.map(([s, n]) => (
            <option key={s} value={s}>
              {s.replace(":", " · ")} ({n})
            </option>
          ))}
        </select>
      )}
      <label className="row">
        <input
          type="checkbox"
          checked={stock}
          onChange={(e) => available(e.target.checked)}
        />
        {stockText}
      </label>
      <button className="textBtn" onClick={reset}>
        {tr("Reset", "Tetap semula", "重置")}
      </button>
    </>
  );
  const crumb = (
    <div className="crumb">
      <a href="/">{tr("Home", "Utama", "首页")}</a>
      <ChevronRight />
      {p ? (
        <a href={catUrl(p.cat)}>{cats[p.cat][lang]}</a>
      ) : (
        label
      )}
    </div>
  );
  const listing = (
    <section className="wrap listing">
      {crumb}
      {duvixCollection ? (
        <>
          <div className="duvixHeading">
            <h1>
              {duvixLogo}
              <span>{panelTitle}</span>
            </h1>
            <button className="btn outline" onClick={() => open("panelSizes")}>
              <Scale />
              {compareSizes}
            </button>
          </div>
          <p className="duvixIntro">{panelNotice}</p>
        </>
      ) : (
        <>
          <div className="sectionHead">
            <h1>
              {label} <small>({results.length})</small>
            </h1>
            <button className="filterbtn" onClick={() => expand(!expanded)}>
              <SlidersHorizontal />
              {tr("Filter", "Tapis", "筛选")}
            </button>
            <select
              value={sort}
              aria-label="Sort by"
              onChange={(e) => order(e.target.value)}
            >
              <option value="default">
                {tr("Recommended", "Disyorkan", "推荐排序")}
              </option>
              <option value="up">{priceText} ↑</option>
              <option value="down">{priceText} ↓</option>
              <option value="name">A – Z</option>
            </select>
          </div>
          {category >= 0 && lang === 0 && <p style={{maxWidth:"84ch",lineHeight:1.6,marginBlock:"0 1rem"}}>{tips[cats[category][0]]}</p>}
          <div className={"filters " + (expanded ? "expanded" : "")}>
            {filters}
          </div>
        </>
      )}
      {category === 0 && (
        <button className="textBtn openFinder" onClick={() => open("finder")}>
          <Laptop />
          {laptopTitle}
        </button>
      )}
      {category === 4 && (
        <>
          <button
            className="textBtn openFinder"
            onClick={() => open("projectors")}
          >
            <Projector />
            {projectorTitle}
          </button>
          {projection && (
            <div className="pills">
              {projection.purpose && (
                <button
                  onClick={() => setProjection({ ...projection, purpose: "" })}
                >
                  {
                    (
                      {
                        cinema: tr(
                          "Home cinema & gaming",
                          "Pawagam dan permainan",
                          "家庭影院与游戏",
                        ),
                        meeting: tr("Meetings", "Mesyuarat", "会议"),
                        portable: tr("Portable", "Mudah alih", "便携"),
                        classroom: tr("Teaching", "Pengajaran", "教学"),
                      } as Record<string, string>
                    )[projection.purpose]
                  }
                  <X className="tiny" />
                </button>
              )}
              {projection.resolution && (
                <button
                  onClick={() =>
                    setProjection({ ...projection, resolution: "" })
                  }
                >
                  {projection.resolution === "hd" ? "Full HD" : "4K UHD"}
                  <X className="tiny" />
                </button>
              )}
              {projection.near && (
                <button
                  onClick={() => setProjection({ ...projection, near: false })}
                >
                  {tr("Short throw", "Jarak dekat", "短焦")}
                  <X className="tiny" />
                </button>
              )}
            </div>
          )}
        </>
      )}
      {preferences.length > 0 && (
        <div className="pills">
          {preferences.map((v) => (
            <button
              key={v}
              onClick={() => wants(preferences.filter((x) => x !== v))}
            >
              {v.replace(":", " · ")}
              <X className="tiny" />
            </button>
          ))}
        </div>
      )}
      {(collection || budget) && (
        <div className="pills">
          {cats.map(
            (c, i) =>
              pool.some((v) => v.cat === i) && (
                <button
                  key={i}
                  aria-pressed={subcat === String(i)}
                  onClick={() => {
                    department(subcat === String(i) ? "" : String(i));
                    filterBrand("");
                    filterSpec("");
                  }}
                >
                  {c[lang]}
                </button>
              ),
          )}
        </div>
      )}
      {results.length ? (
        <>
          {!duvixCollection && results.some(reference) && (
            <small className="guideNote">
              {results.every((v) => panelSize(v)) ? panelNotice : guideNotice}
            </small>
          )}
          {cards(
            results.slice(offset, limit),
            results.length === 3 && results.every((v) => panelSize(v))
              ? "duvixGrid"
              : "",
          )}
          {duvixCollection ? (
            <div className="duvixMore">
              <small>{panelCaption}</small>
              <button className="textBtn" onClick={() => browse(21)}>
                {tr("All displays", "Semua paparan", "全部显示屏")}
                <ChevronRight />
              </button>
            </div>
          ) : (
            <div className="pageMore" style={{flexWrap:"wrap"}}>
              {paged && pageNumber > 1 && <a href={listUrl(category,pageNumber-1)} rel="prev" className="textBtn">
                {tr("Previous page","Halaman sebelumnya","上一页")}
              </a>}
              <small aria-live="polite">
                {offset > 0 ? (offset + 1) + "–" : ""}{Math.min(results.length, limit)} / {results.length}{" "}
                {tr("products", "produk", "款商品")}
              </small>
              {paged && limit < results.length && <a href={listUrl(category,pageNumber+pages)} rel="next" className="textBtn">
                {tr("Next page","Halaman seterusnya","下一页")} ({pageNumber+pages})
              </a>}
              {limit < results.length && (
                <button
                  className="btn outline"
                  onClick={() => more((v) => v + 1)}
                >
                  {tr(
                    "Show more products",
                    "Lihat lebih banyak",
                    "显示更多商品",
                  )}
                </button>
              )}
            </div>
          )}
        </>
      ) : (
        <div className="empty">
          <Search />
          <h2>
            {tr(
              "No matching products",
              "Tiada produk sepadan",
              "没有匹配的商品",
            )}
          </h2>
          <button
            className="btn"
            onClick={() => (pool.length ? reset() : visit("/?all"))}
          >
            {pool.length ? "Reset filters" : shopAll}
          </button>
        </div>
      )}
    </section>
  );

  const [photo, pickPhoto] = state("");
  const gallery = p
    ? [p.img, ...(p.gallery || "").split("|").filter(Boolean)]
    : [];
  const spotlight = p && "spotlight" in p && typeof p.spotlight === "string"
    ? p.spotlight : "";
  const panoramic = p && "widePhoto" in p && p.widePhoto === true;
  const mainPhoto = gallery.includes(photo) ? photo : gallery[0];
  const options = p?.options.split("|") || [];
  const sample = tr(
    "Store preview · Confirm prices, specifications, stock and warranty before ordering.",
    "Pratonton kedai · Sahkan harga, spesifikasi, stok dan waranti sebelum memesan.",
    "商店预览 · 订购前请确认价格、规格、库存和保修。",
  );
  const counter = (n: number, change: (n: number) => void, max: number) => (
    <div className="counter">
      <button
        disabled={n <= 1}
        onClick={() => change(n - 1)}
        aria-label="Decrease"
      >
        <Minus />
      </button>
      {n}
      <button
        disabled={n >= max}
        onClick={() => change(n + 1)}
        aria-label="Increase"
      >
        <Plus />
      </button>
    </div>
  );
  const detail = p && (
    <section className="wrap">
      {crumb}
      <div className="detail">
        <div className="photoColumn">
          {needsPhoto(p) ? (
            <section className="cataloguePhotoRequest">
              <Camera size={38} strokeWidth={1.5} aria-hidden="true" />
              <h2>{photoLabel}</h2>
              <p>{tr(
                "Check the exact model and what’s in the box before you order.",
                "Semak model sebenar dan kandungan kotak sebelum membuat pesanan.",
                "下单前请确认具体型号和包装清单。",
              )}</p>
              <a className="btn outline" target="_blank" rel="noreferrer"
                href={whatsapp(tr(
                  "Hi GITZ.my, could you send me a photo of the item and its model label, and confirm what is included? ",
                  "Hai GITZ.my, boleh hantarkan gambar produk dan label model serta sahkan kandungan kotak? ",
                  "您好，请发来实物和型号标签的照片，并确认包装清单。",
                ) + p.name)}>
                <MessageCircle />{tr("Ask for a photo", "Minta foto", "索取照片")}
              </a>
            </section>
          ) : (
          <button
            className={panelSize(p) ? "gallery duvixGallery" : "gallery"}
            onClick={() => open("zoom")}
          >
            <img src={image(mainPhoto)} alt={photoAlt(p)} data-photo={photoKind(p) || undefined} />
            <Expand />
          </button>
          )}
          {p.img.startsWith("duvix-ifp-") && (
            <small className="imageCaption">{panelCaption}</small>
          )}
          {photoInfo(p, true) || exampleNotice(p)}
          {illustration(p) && !needsPhoto(p) && (
            <small className="imageCaption">
              {tr(
                "Illustration for this product type. Model and finish may vary.",
                "Ilustrasi jenis produk. Model dan kemasan mungkin berbeza.",
                "此图为品类示意图，实际型号及外观可能不同。",
              )}
            </small>
          )}
          {gallery.length > 1 && (
            <div className="thumbs">
              {gallery.map((v, i) => (
                <button
                  key={i}
                  aria-label={p.name + " " + (i + 1)}
                  className={mainPhoto === v ? "current" : ""}
                  onClick={() => pickPhoto(v)}
                >
                  <img src={image(v)} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="details">
          <div className="row between">
            <button
              className="textBtn"
              onClick={() => visit(brandPath(p.brand))}
            >
              {p.brand === "DUVIX" ? duvixLogo : p.brand}
            </button>
            {heart(p)}
          </div>
          <h1>{loc(p.name)}</h1>
          {pricing(p)}
          <p>{loc(summary(p))}</p>
          {panelSize(p) && (
            <div className="options duvixSizes">
              {panelsInStore.map((v) => (
                <a
                  href={productUrl(v)}
                  key={v.id}
                  aria-current={v.id === p.id ? "page" : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    if (v.id !== p.id) go(v);
                  }}
                >
                  {panelSize(v)}″
                </a>
              ))}
              <button className="textBtn" onClick={() => open("panelSizes")}>
                <Scale />
                {compareSizes}
              </button>
            </div>
          )}
          {p.options && (
            <div className="row options">
              {options.map((v) => (
                <button
                  key={v}
                  className={(option || options[0]) === v ? "chosen" : ""}
                  aria-pressed={(option || options[0]) === v}
                  onClick={() => selectOption(v)}
                >
                  {v === "Confirm model"
                    ? tr("Confirm model", "Sahkan model", "确认型号")
                    : loc(v)}
                </button>
              ))}
            </div>
          )}
          {reference(p) ? (
            <>
              <small className="guideNote">
                {panelSize(p)
                  ? panelNotice
                  : p.price
                    ? pricingNote(p)
                    : tr(
                        "Request a quote to confirm stock, pricing and warranty.",
                        "Minta sebut harga untuk mengesahkan stok, harga dan waranti.",
                        "请询价确认库存、价格和保修。",
                      )}
              </small>
              <div className="row buy">
                {counter(qty, quantity, 999)}
                <button
                  className="btn grow"
                  onClick={() => enqueue(p, qty, option || options[0])}
                >
                  <ClipboardList />
                  {listAdd}
                </button>
              </div>
            </>
          ) : (
            <div className="stockRow">
              <b className={p.stock ? "available" : ""}>
                {p.stock ? stockText : sold}
              </b>{" "}
              • {loc(p.warranty)} {tr("warranty", "waranti", "保修")}
            </div>
          )}
          {!!p.stock && (
            <div className="row buy">
              {counter(qty, quantity, p.stock - count(p.id))}
              <button
                className="btn grow"
                onClick={() => add(p, qty, option || options[0])}
              >
                <ShoppingCart />
                {addText}
              </button>
            </div>
          )}
          <div className="row buy">
            <button
              className="btn grow outline"
              onClick={() => {
                open("Quotation");
              }}
            >
              {quote}
            </button>
            {msg(
              (panelSize(p)
                ? "Hi GITZ.my, please quote " +
                  qty +
                  " × DVX-IFP-" +
                  panelSize(p) +
                  " and confirm the specifications and mounting options for "
                : "Hi GITZ.my, please confirm price and stock for ") +
                p.name +
                " " +
                (option || options[0]),
            )}
          </div>
          <div className="row options">
            <button onClick={() => toggleCompare(p.id)}>
              {compare.includes(p.id) ? <Check /> : <Scale />}
              {compareText}
            </button>
            <button onClick={() => watch(p)}>
              <Bell />
              {alerts.some((x) => x.id === p.id)
                ? tr("Watching", "Dipantau", "关注中")
                : p.stock
                  ? tr("Price alert", "Amaran harga", "降价提醒")
                  : tr("Stock alert", "Amaran stok", "补货提醒")}
            </button>
          </div>
          {!reference(p) && <small>{sample}</small>}
          <details open>
            <summary>
              {tr(
                "Technical specifications",
                "Spesifikasi teknikal",
                "技术参数",
              )}
            </summary>
            {parseSpecs(p).map(([k, v]) => (
              <div className="spec" key={k}>
                <span>{loc(k)}</span>
                <b>{loc(v)}</b>
              </div>
            ))}
            <button className="textBtn print" onClick={() => window.print()}>
              <Printer />
              {tr(
                "Print product sheet",
                "Cetak maklumat produk",
                "打印产品资料",
              )}
            </button>
          </details>
          {["Question", "Review"].map((k, i) => (
            <details key={k}>
              <summary>
                {i
                  ? tr("Customer reviews", "Ulasan", "商品评价")
                  : tr("Questions & answers", "Soalan dan jawapan", "常见问题")}
              </summary>
              {account.pub
                ?.filter((x) => x.product === p.id && x.kind === k)
                .map((q, j) => (
                  <div key={j}>
                    {q.stars && "★".repeat(q.stars)}
                    <p>{q.message}</p>
                    <b>{q.reply}</b>
                  </div>
                ))}
              <button className="textBtn" onClick={() => open(k)}>
                {i
                  ? tr("Write a review", "Tulis ulasan", "撰写评论")
                  : tr("Ask a question", "Tanya soalan", "提问")}
              </button>
            </details>
          ))}
        </div>
      </div>
      {spotlight && !illustration(p) && (
        <section
          className={"mobileSpotlight" + (panoramic ? " panoramic" : "")}
          aria-label={tr("Product highlights", "Sorotan produk", "产品亮点")}
        >
          <div>
            <small>{tr("Product highlights", "Sorotan produk", "产品亮点")}{photoLabelFor(p) && " · " + photoLabelFor(p)}</small>
            <h2>{loc(p.name.split(" • ")[0])}</h2>
            <dl>
              {parseSpecs(p)
                .filter(([label, value]) =>
                  label !== "Type" && label !== "Brand" && value.length < 60)
                .slice(0, 3)
                .map(([label, value]) => (
                  <div key={label}>
                    <dt>{loc(label)}</dt>
                    <dd>{loc(value)}</dd>
                  </div>
                ))}
            </dl>
          </div>
          <img src={image(spotlight)} alt={photoAlt(p)} loading="lazy" decoding="async" />
        </section>
      )}
      <section className="block">
        {heading(tr("You may also like", "Anda mungkin suka", "猜你喜欢"), () =>
          browse(p.cat),
        )}
        {cards(
          all
            .filter((v) => v.id !== p.id)
            .sort(
              (a, b) =>
                Number(b.cat === p.cat) - Number(a.cat === p.cat) ||
                Number([7, 12, 5].includes(b.cat)) -
                  Number([7, 12, 5].includes(a.cat)),
            )
            .slice(0, 10),
          "shelfRows",
        )}
      </section>
    </section>
  );
  const sizing = panel === "panelSizes";
  const comparisons = sizing
    ? panelsInStore
    : compare.map(find).filter(Boolean);
  const keys = Array.from(
    new Set(comparisons.flatMap((v) => parseSpecs(v).map(([k]) => k))),
  );
  const specValue = (v: Product, k: string) =>
    k === priceText
      ? shortPrice(v)
      : k === "Warranty"
        ? loc(v.warranty)
        : loc(parseSpecs(v).find(([name]) => name === k)?.[1] || "—");
  const compareTable = (
    <>
      {comparisons.some((v) => panelSize(v)) && (
        <small className="guideNote">{panelNotice}</small>
      )}
      {comparisons.length > 1 && (
        <div className="comparisonTools">
          <label>
            <input
              type="checkbox"
              checked={differences}
              onChange={(e) => onlyDifferences(e.target.checked)}
            />
            {tr(
              "Show differences only",
              "Tunjuk perbezaan sahaja",
              "仅显示差异",
            )}
          </label>
          <button className="textBtn" onClick={() => addSet(comparisons)}>
            <ClipboardList />
            {tr(
              "Add all to quote",
              "Tambah semua ke sebut harga",
              "全部加入报价单",
            )}
          </button>
        </div>
      )}
      <div className="compareTable">
        <table>
          <tbody>
            <tr>
              <th>{compareText}</th>
              {comparisons.map((v) => (
                <th key={v.id}>
                  <button onClick={() => go(v)}>
                    <img src={image(v.img)} alt="" />
                    {sizing ? "DUVIX " + panelSize(v) + "″" : loc(v.name)}
                    {photoKind(v) && <small>{photoLabelFor(v)}</small>}
                  </button>
                  {!sizing && (
                    <button
                      className="icon"
                      onClick={() => toggleCompare(v.id)}
                      aria-label="Remove"
                    >
                      <X />
                    </button>
                  )}
                </th>
              ))}
            </tr>
            {[priceText, ...keys, "Warranty"]
              .filter(
                (k) =>
                  !differences ||
                  comparisons.length < 2 ||
                  new Set(comparisons.map((v) => specValue(v, k))).size > 1,
              )
              .map((k) => (
                <tr key={k}>
                  <th>{loc(k)}</th>
                  {comparisons.map((v) => (
                    <td key={v.id}>{specValue(v, k)}</td>
                  ))}
                </tr>
              ))}
          </tbody>
        </table>
        {!sizing && comparisons.length < 4 && (
          <button className="btn" onClick={() => visit("/?all")}>
            {shopAll}
          </button>
        )}
      </div>
    </>
  );
  const lines = cart;
  function setLine(i: number, n: number) {
    setCart(
      cart.flatMap((l, j) => (i !== j ? [l] : n ? [{ ...l, qty: n }] : [])),
    );
  }
  const cartItems = (
    <div>
      {cart.map((l, i) => {
        const v = find(l.id);
        return (
          <div key={i} className="line">
            <button onClick={() => go(v)}>
              <img src={image(v.img)} alt={v.name} />
            </button>
            <div className="grow">
              <b>{v.name}</b>
              <small>{loc(l.option)}</small>
              <div className="row between">
                {counter(
                  l.qty,
                  (n) => setLine(i, n),
                  v.stock - count(v.id) + l.qty,
                )}
                <b>{money(v.price * l.qty)}</b>
              </div>
            </div>
            <button aria-label="Remove" onClick={() => setLine(i, 0)}>
              <Trash2 />
            </button>
          </div>
        );
      })}
    </div>
  );
  const sum = (key: string, n: number) => (
    <div className="row between sum">
      <span>{key}</span>
      <b>{money(n)}</b>
    </div>
  );
  const empty = (title: string, icon: ReactNode) => (
    <div className="empty">
      {icon}
      <h3>{title}</h3>
      <button className="btn" onClick={() => visit("/?all")}>
        {shopAll}
      </button>
    </div>
  );
  const bag = cart.length ? (
    <>
      {cartItems}
      {sum(tr("Subtotal", "Jumlah kecil", "小计"), total)}
      <small>{sample}</small>
      <button className="btn wide" onClick={() => requestQuote("cart")}>
        <FileText/> {quote}
      </button>
      <button className="btn outline wide" onClick={() => open("checkout")}>
        {tr("Test checkout", "Ujian pembayaran", "测试结账")}
      </button>
      <button className="textBtn" onClick={() => open()}>
        {tr("Continue shopping", "Teruskan membeli-belah", "继续购物")}
      </button>
    </>
  ) : (
    empty(
      tr("Your cart is empty", "Troli anda kosong", "购物车是空的"),
      <ShoppingBag />,
    )
  );
  const test = panel === "checkout";
  const contact = (
    name: string,
    label: string,
    type = "text",
    required = true,
    value = "",
  ) => (
    <label>
      {label}
      <input
        name={name}
        type={type}
        defaultValue={value}
        required={required}
        maxLength={150}
        minLength={2}
      />
    </label>
  );
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    fail("");
    sending(true);
    try {
      const values = Object.fromEntries(new FormData(e.currentTarget));
      const r =
        panel === "track"
          ? await post({ ...values, action: "track" })
          : await post({
              kind: test ? "Test order" : panel,
              total: total + fee,
              details: {
                ...values,
                stars: values.stars ? Number(values.stars) : undefined,
                product: panel === "Quotation" ? undefined : p?.id,
                pickup: test && pickup,
                lines: test || panel === "Quotation" ? lines : [],
              },
            });
      if (test) setCart([]);
      if (panel !== "track")
        auth((a) => ({ ...a, orders: [r, ...(a.orders || [])] }));
      receipt(r);
      open("receipt");
    } catch (e) {
      fail((e as Error).message);
    } finally {
      sending(false);
    }
  }
  const email = contact(
    "email",
    tr("Email", "E-mel", "电子邮件"),
    "email",
    true,
    account.email,
  );
  const form = (
    <form className="storeForm" onSubmit={submit} key={panel}>
      {panel === "track" ? (
        <>
          {contact(
            "id",
            tr(
              "Order or request reference",
              "Nombor rujukan",
              "订单或申请编号",
            ),
          )}
          {email}
        </>
      ) : (
        <>
          {test ? (
            <div className="sample">
              {tr(
                "Test checkout only. No payment will be collected or goods dispatched. Use sample contact details.",
                "Ujian sahaja. Tiada bayaran atau penghantaran. Guna maklumat contoh.",
                "测试结账，不收费或发货。请使用示例资料。",
              )}
            </div>
          ) : (
            <small>
              {tr(
                "Preview form. Use sample details. For a live enquiry, contact us on WhatsApp.",
                "Borang pratonton. Gunakan butiran contoh. Untuk pertanyaan sebenar, hubungi kami melalui WhatsApp.",
                "预览表单。请填写示例资料。如需正式咨询，请通过 WhatsApp 联系我们。",
              )}
            </small>
          )}
          {(test || panel === "Quotation") &&
            lines.map((l, i) => (
              <div className="row between summary" key={i}>
                <span>
                  {l.qty} × {find(l.id).name} {loc(l.option)}
                </span>
                <b>{test ? money(l.qty * find(l.id).price) : onRequest}</b>
              </div>
            ))}
          {contact(
            "name",
            tr("Full name", "Nama penuh", "姓名"),
            "text",
            true,
            account.name,
          )}
          {email}
          {(test || panel === "Quotation" || panel === "Business account") &&
            contact("phone", tr("Phone number", "Telefon", "电话"), "tel")}
          {["Business account", "Quotation"].includes(panel) && (
            <>
              {contact(
                "company",
                tr("Organisation", "Organisasi", "公司名称"),
                "text",
                panel === "Business account",
              )}
              {contact(
                "po",
                tr(
                  "PO reference (optional)",
                  "No. PO (pilihan)",
                  "采购单号 (可选)",
                ),
                "text",
                false,
              )}
            </>
          )}
          {test ? (
            <>
              <div className="row options">
                {[
                  tr("Delivery", "Penghantaran", "配送"),
                  tr("Self collection", "Ambil sendiri", "到店自取"),
                ].map((x, i) => (
                  <button
                    type="button"
                    key={x}
                    className={Boolean(i) === pickup ? "chosen" : ""}
                    onClick={() => collect(!!i)}
                  >
                    {x}
                  </button>
                ))}
              </div>
              {!pickup && (
                <>
                  {contact(
                    "address",
                    tr("Delivery address", "Alamat", "配送地址"),
                  )}
                  {contact(
                    "city",
                    tr("City and state", "Bandar dan negeri", "城市及州"),
                  )}
                  <label>
                    {tr("Postcode", "Poskod", "邮编")}
                    <input
                      inputMode="numeric"
                      name="code"
                      value={postal}
                      onChange={(e) =>
                        postcode(e.target.value.replace(/\D/g, "").slice(0, 5))
                      }
                      pattern="[0-9]{5}"
                      required
                    />
                  </label>
                </>
              )}
              {sum(tr("Subtotal", "Jumlah kecil", "小计"), total)}
              {pickup || postal.length === 5 ? (
                <>
                  {sum(
                    tr(
                      "Estimated delivery",
                      "Anggaran penghantaran",
                      "预计运费",
                    ),
                    fee,
                  )}
                  {sum(tr("Total", "Jumlah", "总计"), total + fee)}
                </>
              ) : (
                <small>
                  {tr(
                    "Enter your postcode for a delivery estimate.",
                    "Masukkan poskod untuk anggaran.",
                    "输入邮编查看运费估算。",
                  )}
                </small>
              )}
            </>
          ) : (
            <>
              {panel === "Review" && (
                <label>
                  Rating
                  <select name="stars">
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {"★".repeat(n)}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label>
                {panel === "Quotation"
                  ? tr(
                      "Quantity, installation or project requirements",
                      "Kuantiti atau keperluan pemasangan",
                      "数量及安装要求",
                    )
                  : tr("Message", "Mesej", "留言")}
                <textarea
                  name="message"
                  defaultValue={
                    panel === "Quotation" && lines.length
                      ? tr(
                          "Please confirm availability, pricing and warranty for the items listed.",
                          "Sila sahkan stok, harga dan waranti untuk produk yang disenaraikan.",
                          "请确认清单中商品的库存、价格和保修。",
                        )
                      : ""
                  }
                  required
                  maxLength={1500}
                  rows={4}
                />
              </label>
            </>
          )}
        </>
      )}
      {error && <div role="alert">{error}</div>}
      <button disabled={busy} className="btn" type="submit">
        {busy
          ? "…"
          : test
            ? tr("Place test order", "Hantar pesanan ujian", "提交测试订单")
            : panel === "track"
              ? track
              : tr("Submit", "Hantar", "提交")}
      </button>
    </form>
  );
  const rec = result && (
    <div className="receipt">
      <Check />
      <h3>{loc(result.kind)}</h3>
      <strong>{result.id}</strong>
      <p>
        {loc(result.status)} ·{" "}
        {new Date(result.created).toLocaleDateString("en-MY")}
      </p>
      {result.details && (
        <>
          <small>
            {result.details.name} · {result.details.email}
          </small>
          {result.details.lines?.map((l: any, i: number) => (
            <div className="spec" key={i}>
              <span>
                {l.qty} × {l.name} {loc(l.option)}
              </span>
              <b>
                {result.kind === "Quotation"
                  ? onRequest
                  : money(l.qty * l.price)}
              </b>
            </div>
          ))}
          {result.details.delivery > 0 &&
            sum("Delivery", result.details.delivery)}
          {result.kind !== "Quotation" &&
            result.details.total > 0 &&
            sum("Total", result.details.total)}
          <p>{result.details.message}</p>
          {result.reply && <p>GITZ.my · {result.reply}</p>}
          <small>
            {tr(
              "Preview record only. No payment, shipment or external notification. Keep the reference to check status.",
              "Rekod ujian sahaja. Simpan rujukan untuk semakan. Tiada bayaran atau penghantaran.",
              "仅供预览。请保存编号以查询状态。没有付款、发货或外部通知。",
            )}
          </small>
          <button className="btn wide" onClick={() => window.print()}>
            <Printer />
            {tr("Print or save PDF", "Cetak atau simpan PDF", "打印或保存 PDF")}
          </button>
          {result.kind === "Quotation" &&
            msg(
              "Hello GITZ.my, I would like a quotation for " +
                result.details.lines
                  .map((l: any) => l.qty + " × " + l.name)
                  .join(", ") +
                ". " +
                result.details.message,
            )}
        </>
      )}
    </div>
  );
  const menuButton = (text: string, id: string, icon: ReactNode) => (
    <button
      className="menuButton"
      onClick={() => {
        open(id);
      }}
    >
      {icon}
      {text}
      <ChevronRight />
    </button>
  );
  const dealerTitle =
    route === "/dealer"
      ? tr("Dealer portal", "Portal pengedar", "经销商专区")
      : tr("Dealer login", "Log masuk pengedar", "经销商登录");
  const dealerEntry = (
    <a className="menuButton" href="/dealer">
      <BriefcaseBusiness />
      {dealerTitle}
      <ChevronRight />
    </a>
  );
  const accountMenu = (
    <>
      {ready ? (
        <StoreAccount tr={tr} account={account} />
      ) : (
        <small role="status">
          {tr(
            "Checking your account…",
            "Menyemak akaun anda…",
            "正在检查账户…",
          )}
        </small>
      )}
      {account.admin &&
        menuButton(
          tr("Manage store", "Urus kedai", "管理商店"),
          "admin",
          <Settings2 />,
        )}
      {menuButton(track, "track", <Truck />)}
      {menuButton(wishTitle, "wish", <Heart />)}
      {menuButton(biz, "Quotation", <Building2 />)}
      {serviceMenu}
      {dealerEntry}
      {menuButton(
        tr("Business account", "Akaun perniagaan", "企业账户"),
        "Business account",
        <BriefcaseBusiness />,
      )}
      {!!alerts.length && (
        <>
          <h3>
            {tr(
              "Price and stock alerts",
              "Amaran harga dan stok",
              "价格与库存提醒",
            )}
          </h3>
          {alerts.map((a) => {
            const v = find(a.id);
            return (
              v && (
                <div key={v.id}>
                  {smallRow(v)}
                  <button className="textBtn" onClick={() => watch(v)}>
                    {a.stock === 0 && v.stock
                      ? "Back in stock"
                      : a.price > v.price
                        ? "Was " + money(a.price)
                        : tr("Watching", "Dipantau", "关注中")}{" "}
                    · {tr("Remove", "Buang", "移除")}
                  </button>
                </div>
              )
            );
          })}
        </>
      )}
      {!!account.orders?.length && (
        <>
          <h3>
            {tr("Order & request history", "Sejarah pesanan", "历史订单及申请")}
          </h3>
          {account.orders.map((v) => (
            <button
              className="menuButton"
              key={v.id}
              onClick={() => {
                receipt(v);
                open("receipt");
              }}
            >
              <Package />
              <span>
                {loc(v.kind)}
                <small>
                  {v.id} · {loc(v.status)}
                </small>
              </span>
              <ChevronRight />
            </button>
          ))}
        </>
      )}
    </>
  );
  const guidePage = guides[guide];
  const panels: Record<string, [string, ReactNode]> = {
    cart: [cartTitle, bag],
    projectors: [
      projectorTitle,
      <ProjectorFinder
        products={all.filter((v) => v.cat === 4)}
        tr={tr}
        initial={
          category === 4
            ? {
                purpose: "",
                near: false,
                resolution: "",
                ...projection,
                budget: Number(price) || 0,
              }
            : null
        }
        apply={(prefs) => {
          browse(4);
          cap(prefs.budget ? String(prefs.budget) : "");
          setProjection(prefs);
          expand(true);
        }}
      />,
    ],
    quick: [
      quickTitle,
      preview && (
        <div className="quickSheet">
          <div className="row between">
            <b>{preview.brand}</b>
            <div className="row">
              <button
                className={compare.includes(preview.id) ? "active" : ""}
                aria-pressed={compare.includes(preview.id)}
                disabled={!compare.includes(preview.id) && compare.length >= 4}
                onClick={() => toggleCompare(preview.id)}
              >
                {compare.includes(preview.id) ? <Check /> : <Scale />}
                {compareText}
              </button>
              {heart(preview)}
            </div>
          </div>
          {needsPhoto(preview) ? photoPlaceholder : <img
            className="quickImage"
            alt={photoAlt(preview)}
            src={image(preview.img)}
          />}
          {photoInfo(preview) || exampleNotice(preview)}
          {illustration(preview) && !needsPhoto(preview) && (
            <small className="imageCaption">
              {tr(
                "Illustrative image. Finish may vary.",
                "Gambar ilustrasi. Kemasan mungkin berbeza.",
                "图片仅供参考，外观可能有所不同。",
              )}
            </small>
          )}
          <h3>{loc(preview.name)}</h3>
          {pricing(preview)}
          {reference(preview) ? (
            <small>{panelSize(preview) ? panelNotice : pricingNote(preview)}</small>
          ) : (
            <small>
              {preview.stock ? stockText : sold} · {loc(preview.warranty)}{" "}
              {tr("warranty", "waranti", "保修")}
            </small>
          )}
          {preview.options && (
            <div className="options">
              {preview.options.split("|").map((o) => (
                <button
                  key={o}
                  aria-pressed={quickOption === o}
                  className={quickOption === o ? "chosen" : ""}
                  onClick={() => chooseQuick(o)}
                >
                  {loc(o)}
                </button>
              ))}
            </div>
          )}
          {!!preview.stock && (
            <button
              className="btn wide"
              disabled={count(preview.id) >= preview.stock}
              onClick={() => add(preview, 1, quickOption)}
            >
              <ShoppingCart />
              {addText}
            </button>
          )}
          <button
            className={"btn wide " + (preview.stock ? "outline" : "")}
            onClick={() => enqueue(preview, 1, quickOption)}
          >
            <ClipboardList />
            {listAdd}
          </button>
          {parseSpecs(preview)
            .slice(0, 5)
            .map(([k, val], i) => (
              <div className="spec" key={i}>
                <span>{loc(k)}</span>
                <b>{loc(val)}</b>
              </div>
            ))}
          <button
            className="textBtn wide"
            onClick={() => {
              go(preview);
              selectOption(quickOption);
            }}
          >
            {tr("View full details", "Lihat butiran penuh", "查看完整详情")}
            <ChevronRight />
          </button>
        </div>
      ),
    ],
    finder: [
      laptopTitle,
      <Finder
        products={all.filter((v) => v.cat === 0)}
        tr={tr}
        apply={(max, preferences) => {
          browse(0);
          cap(max);
          wants(preferences);
          expand(true);
        }}
      />,
    ],
    quotes: [
      listTitle,
      quotation.length ? (
        <>
          {quotation.map((line, i) => (
            <div className="line" key={i}>
              <button onClick={() => go(find(line.id))}>
                <img alt={find(line.id).name} src={image(find(line.id).img)} />
              </button>
              <div className="grow">
                <b>{find(line.id).name}</b>
                <small>{line.option}</small>
                {photoKind(find(line.id)) && <small>{photoLabelFor(find(line.id))}</small>}
                {counter(line.qty, (n) => updateQty(i, n), 999)}
              </div>
              <button aria-label="Remove" onClick={() => updateQty(i, 0)}>
                <Trash2 />
              </button>
            </div>
          ))}
          <QuoteTools tr={tr} find={find} lines={quotation} />
          <small className="guideNote">
            {quotation.every((l) => panelSize(find(l.id)))
              ? panelNotice
              : guideNotice}
          </small>
          <button
            className="btn outline wide"
            onClick={() => {
              requestQuote("list");
            }}
          >
            {quote}
          </button>
          <button className="textBtn" onClick={() => open()}>
            {tr("Continue shopping", "Teruskan membeli-belah", "继续购物")}
          </button>
        </>
      ) : (
        empty(
          tr(
            "Build your quote list",
            "Bina senarai sebut harga",
            "创建报价清单",
          ),
          <ClipboardList />,
        )
      ),
    ],
    wish: [
      wishTitle,
      wish.length
        ? wish.filter(find).map(find).map(smallRow)
        : empty(
            tr(
              "Save your favourites here",
              "Simpan pilihan anda",
              "收藏喜欢的商品",
            ),
            <Heart />,
          ),
    ],
    menu: [
      tr("Menu", "Menu", "菜单"),
      <>
        <div className="row between">
          {modes.map((m, i) => (
            <button
              className={lang === i ? "active" : ""}
              key={m}
              onClick={() => changeLanguage(i)}
            >
              {m}
            </button>
          ))}
        </div>
        {menuButton(acc, "account", <UserRound />)}
        {menuButton(wishTitle, "wish", <Heart />)}
        {menuButton(allCats, "cats", <LayoutGrid />)}
        {menuButton(
          listTitle + " (" + quotation.length + ")",
          "quotes",
          <ClipboardList />,
        )}{" "}
        <a className="menuButton" href="/pc-builder"><Cpu/>{pcTitle}<ChevronRight/></a>
        {menuButton(laptopTitle, "finder", <Laptop />)}
        {menuButton(projectorTitle, "projectors", <Projector />)}
        {menuButton(biz, "Quotation", <BriefcaseBusiness />)}
        {serviceMenu}
      {dealerEntry}
        {menuButton(compareText, "compare", <Scale />)}
        {menuButton(track, "track", <Truck />)}
        <button className="menuButton active" onClick={() => visit("/?deals")}>
          <Tag />
          {deals}
        </button>
        {categoriesGrid}
      </>,
    ],
    cats: [
      allCats,
      <>
        {categoriesGrid}
        <button className="btn wide" onClick={() => visit("/?all")}>
          {shopAll}
        </button>
      </>,
    ],
    brands: [
      tr("All brands", "Semua jenama", "所有品牌"),
      <>
        <input
          className="brandSearch"
          placeholder={tr("Find a brand", "Cari jenama", "搜索品牌")}
          aria-label="Find a brand"
          value={brandSearch}
          onChange={(e) => brandQuery(e.target.value)}
        />
        {brandList
          .filter((b) => normal(b).includes(normal(brandSearch)))
          .map((b) => (
            <button
              className="menuButton"
              key={b}
              onClick={() => visit(brandPath(b))}
            >
              {b === "DUVIX" ? duvixLogo : b}
              <small>{brandCounts.get(b)}</small>
              <ChevronRight />
            </button>
          ))}
        {!brandList.some((b) => normal(b).includes(normal(brandSearch))) && (
          <p>
            {tr("No matching brands", "Tiada jenama ditemui", "未找到品牌")}
          </p>
        )}
      </>,
    ],
    account: [acc, accountMenu],
    checkout: [tr("Checkout", "Daftar keluar", "结账"), form],
    track: [track, form],
    receipt: [tr("Reference details", "Butiran rujukan", "详情"), rec],
    Question: [tr("Ask a question", "Tanya soalan", "提问"), form],
    Review: [tr("Review", "Ulasan", "商品评价"), form],
    "Business account": [
      tr("Business registration", "Pendaftaran perniagaan", "企业注册"),
      form,
    ],
    panelSizes: ["DUVIX · " + compareSizes, compareTable],
    compare: [
      compareText,
      comparisons.length
        ? compareTable
        : empty(
            tr(
              "Select Compare on a product to start",
              "Pilih Bandingkan pada produk untuk bermula",
              "请点击商品上的比较按钮开始",
            ),
            <Scale />,
          ),
    ],
    zoom: [
      p && photoLabelFor(p) ? photoLabelFor(p) + " · " + p.name : p?.name || "",
      p && <><img className="zoom" src={image(mainPhoto)} alt={photoAlt(p)} data-photo={photoKind(p) || undefined} />{photoInfo(p)}</>,
    ],
    guide: [
      guidePage.title[lang],
      <div className="article">
        <p>{guidePage.intro[lang]}</p>
        {guidePage.sections.map((v, i) => (
          <div key={i}>
            <h3>{v.title[lang]}</h3>
            <p>{v.body[lang]}</p>
          </div>
        ))}
        <button className="btn" onClick={() => browse([0, 4, 5][guide])}>
          {next}
        </button>
      </div>,
    ],
    admin: [
      "Store management",
      account.admin ? <Admin initialTab={route === "/dealer" ? 3 : 0} /> : null,
    ],
    support: [
      tr("Customer care", "Khidmat pelanggan", "客户服务"),
      <div className="article">
        <h3>GITZ.my</h3>
        <p>
          {tr(
            "Contact our team for delivery, warranty, returns and installation enquiries.",
            "Hubungi kami untuk penghantaran, waranti, pemulangan dan pemasangan.",
            "配送、保修、退换货和安装问题请联系我们。",
          )}
        </p>
        {msg("Hello GITZ.my, I need help with ")}
        <p>+60 13-392 8274</p>
        {menuButton(track, "track", <Truck />)}
        {menuButton(quote, "Quotation", <FileText />)}
      </div>,
    ],
  };
  return (
    <>
      {/* Swap charcoal and white in the provided artwork while retaining red. */}
      <svg
        className="brandFilters"
        width="0"
        height="0"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <filter id="reverse-gitz" colorInterpolationFilters="sRGB">
            <feColorMatrix
              type="matrix"
              values="0 -1 0 0 1   -1 0 0 0 1   -1 0 0 0 1   0 0 0 1 0"
            />
          </filter>
        </defs>
      </svg>
      <a className="storeSkip" href="#store-content">{tr("Skip to content","Langkau ke kandungan","跳至内容")}</a>
      <div className="serviceBar" ref={utilityBar}>
        <div className="wrap">
          <span className="localeMY">
            <span aria-hidden="true">🇲🇾</span>Malaysia <i /> MYR
          </span>
          <span className="previewHint">
            {tr(
              "Store preview · Test checkout",
              "Pratonton kedai · Ujian pembayaran",
              "商店预览 · 测试结账",
            )}
          </span>
          <a href="/dealer" className="dealerEntry">
            <BriefcaseBusiness />
            {dealerTitle}
          </a>
          <button onClick={() => open("compare")}>
            <Scale />
            {compareText} {compare.length > 0 && <b>{compare.length}</b>}
          </button>
          <button onClick={() => open("track")}>
            <Truck />
            {track}
          </button>
          <button onClick={() => open("support")}>
            <Headphones />
            {tr("Help centre", "Bantuan", "帮助中心")}
          </button>
          <button onClick={() => open("quotes")}>
            <ClipboardList />
            {listTitle} <b>{quotation.length}</b>
          </button>
        </div>
      </div>
      {top}
      <SearchInfo route={route} p={p} category={category} page={pageNumber} items={results.slice(offset,limit)} />
      <main id="store-content" tabIndex={-1}>
        {services.some(s=>s.url===route.split("?")[0]) ? (
          <Services route={route.split("?")[0]} all={all} tr={tr} account={account} login={()=>open("account")}
            quote={(lines,note)=>{setPcNote(note);seedQuote(lines);visit("/request-a-quote")}}/>
        ) : route.split("?")[0] === "/pc-builder" ? (
          <PCBuilder all={all} tr={tr}
            quote={(lines,note)=>{setPcNote(note);seedQuote(lines);visit("/request-a-quote")}}
            cart={(lines)=>{
              const next=cart.map(l=>({...l}));
              for(const l of lines){
                const v=find(l.id);
                if(!v || reference(v) || count(l.id)+lines.filter(y=>y.id===l.id).reduce((n,y)=>n+y.qty,0)>v.stock){
                  toast(tr("Stock limit reached","Stok terhad","已达库存上限"));
                  return;
                }
                const existing=next.find(y=>y.id===l.id && y.option===l.option);
                if(existing) existing.qty+=l.qty;
                else next.push({...l});
              }
              setCart(next);open("cart");
            }}
          />
        ) : route === "/request-a-quote" ? (
          ready || quoteSeed ? <QuoteRequest
            key={quoteSeed === cart ? "cart" : quoteSeed === quotation ? "list" : "quote"}
            all={all} initialMessage={pcNote} initial={quoteSeed ?? (quotation.length ? quotation : cart)}
            tr={tr} loc={loc} account={account} home={() => visit("/")}
          /> : <section className="wrap" style={{paddingBlock:"3rem"}}>
            <h1>Request an IT or AV quotation in Malaysia</h1>
            <p>Include the model, quantity, delivery postcode and any installation requirements. You can also <a style={{textDecoration:"underline"}} href={whatsapp("Hello GITZ.my, I would like a quotation.")}>request a quote on WhatsApp</a>.</p>
          </section>
        ) : route === "/dealer" ? (
          <DealerPortal
            tr={tr}
            lang={lang}
            find={find}
            image={image}
            manage={account.admin ? () => open("admin") : undefined}
            adminOpen={panel === "admin"}
          />
        ) : home ? (
          main
        ) : p ? (
          detail
        ) : (
          listing
        )}
        {home && lang === 0 && <section className="wrap block" aria-labelledby="buying-help" style={{lineHeight:1.6,paddingBlock:"1.5rem"}}>
          <h2 id="buying-help">Buying computers and AV equipment in Malaysia</h2>
          <details style={{paddingBlock:10}} open>
            <summary style={{cursor:"pointer",fontWeight:600}}>How do I confirm price and availability?</summary>
            <p>Prices are shown in Malaysian ringgit (RM). Guide prices are estimates. <a style={{textDecoration:"underline"}} href="/request-a-quote">Request a quote</a> with your model, quantity and postcode to confirm stock, warranty and delivery. Test checkout does not collect payment or dispatch goods.</p>
          </details>
          <details style={{paddingBlock:10}}>
            <summary style={{cursor:"pointer",fontWeight:600}}>What should I measure before choosing a projector?</summary>
            <p>Measure the image width and the distance from the lens to the screen. For example, a lens 3 metres from a 2-metre-wide image needs a throw ratio of 1.5. Compare <a style={{textDecoration:"underline"}} href="/category/projectors">projectors</a> and <a style={{textDecoration:"underline"}} href="/category/projector-screens">screen sizes</a> using the same units.</p>
          </details>
          <details style={{paddingBlock:10}}>
            <summary style={{cursor:"pointer",fontWeight:600}}>Can I request a quote for several computers?</summary>
            <p>Yes. Include the number of users, software requirements and budget per computer. Use the <a style={{textDecoration:"underline"}} href="/pc-builder">PC Builder</a> for a custom configuration or visit <a style={{textDecoration:"underline"}} href="/business">business purchasing</a> for a bulk enquiry.</p>
          </details>
        </section>}
      </main>
      <footer>
        <div className="wrap">
          <div>
            <Logo premium />
            <a
              target="_blank"
              rel="noreferrer"
              href={whatsapp("Hello GITZ.my!")}
            >
              +60 13-392 8274
            </a>
            <a
              href="https://www.youtube.com/@GITZmy"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={tr(
                "GITZ Malaysia on YouTube",
                "GITZ Malaysia di YouTube",
                "GITZ Malaysia 的 YouTube 频道",
              )}
              style={{ display: "inline-flex", alignItems: "center", gap: 8, minHeight: 44 }}
            >
              <svg width="24" height="17" viewBox="0 0 24 17" aria-hidden="true">
                <rect width="24" height="17" rx="5" fill="#ff0033" />
                <path d="M10 5v7l6-3.5z" fill="white" />
              </svg>
              YouTube
            </a>
          </div>
          <div>
            <b>{tr("Shop", "Beli", "购物")}</b>
            <button onClick={() => open("cats")}>{allCats}</button>
            <a href="/pc-builder">{pcTitle}</a>
            <a href="/assistant">{services[0].title}</a>
            <button onClick={() => open("brands")}>
              {tr("Brands", "Jenama", "品牌")}
            </button>
            <button onClick={() => visit("/?deals")}>{deals}</button>
          </div>
          <div>
            <b>{tr("Support", "Sokongan", "帮助")}</b>
            <a href="/rewards">{services[2].title}</a>
            <button onClick={() => open("track")}>{track}</button>
            <button onClick={() => open("support")}>
              {tr("Contact us", "Hubungi kami", "联系我们")}
            </button>
            <button onClick={() => open("account")}>{acc}</button>
          </div>
          <div>
            <b>{biz}</b>
            <a href="/business">{services[1].title}</a>
            <button
              onClick={() => {
                open("Quotation");
              }}
            >
              {quote}
            </button>
            <a href="/dealer">{dealerTitle}</a>
            <button onClick={() => open("Business account")}>
              {tr("Business registration", "Daftar perniagaan", "企业注册")}
            </button>
          </div>
        </div>
        <small className="wrap">
          © 2026 GITZ.my · Malaysia &nbsp; | &nbsp; {sample}
        </small>
      </footer>
      {!!compare.length && (
        <div className="compareBar">
          <button onClick={() => open("compare")}>
            <Scale />
            {compareText} ({compare.length})
          </button>
          <button aria-label="Clear comparison" onClick={() => comparing([])}>
            <X />
          </button>
        </div>
      )}
      {scrolled && !!quotation.length && (
        <button
          className="up showQuotes"
          aria-label={listTitle}
          onClick={() => open("quotes")}
        >
          <ClipboardList />
          <b>{quotation.length}</b>
        </button>
      )}
      {scrolled && (
        <button
          className="up"
          aria-label="Back to top"
          onClick={() => scrollTo({ top: 0, behavior: "smooth" })}
        >
          <ChevronUp />
        </button>
      )}
      <dialog
        ref={modal}
        aria-labelledby="panelTitle"
        onCancel={() => open()}
        onClick={(e) => {
          if (e.target === modal.current) open();
        }}
        className={
          ["cats", "compare", "panelSizes", "guide", "zoom", "admin"].includes(
            panel,
          )
            ? "centerPanel"
            : "drawer"
        }
      >
        <div className="sheet" key={panel}>
          <div className="panelTitle">
            <h2 id="panelTitle">{panels[panel]?.[0]}</h2>
            <button className="icon" aria-label="Close" onClick={() => open()}>
              <X />
            </button>
          </div>
          {panels[panel]?.[1]}
        </div>
      </dialog>
      {notice && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
    </>
  );
}

type Translate = (en: string, ms: string, zh: string) => string;
function Finder({
  products,
  tr,
  apply,
}: {
  products: Product[];
  tr: Translate;
  apply: (max: string, filters: string[]) => void;
}) {
  const [type, purpose] = state(""),
    [ram, memory] = state(""),
    [max, budget] = state(""),
    [size, screen] = state("");
  const filters = [type, ram, size].filter(Boolean);
  const selected = products.filter(
    (v) =>
      (!max || (v.price > 0 && v.price <= +max)) &&
      filters.every((f) => v.specs.split("|").includes(f)),
  );
  return (
    <div className="finder">
      <p>
        {tr(
          "Choose how you work, your budget and the features you need.",
          "Pilih kegunaan, bajet dan ciri yang anda perlukan.",
          "选择用途、预算和配置。",
        )}
      </p>
      {[
        {
          label: tr("Use", "Kegunaan", "用途"),
          val: type,
          change: purpose,
          items: [
            ["Type:Gaming laptop", tr("Gaming", "Permainan", "游戏")],
            ["Type:Business laptop", tr("Business", "Perniagaan", "商务")],
            ["Type:Convertible laptop", tr("2-in-1", "2 dalam 1", "二合一")],
          ],
        },
        {
          label: tr("Maximum budget", "Bajet maksimum", "最高预算"),
          val: max,
          change: budget,
          items: ["2500", "3500", "5000", "7500", "10000"].map((v) => [
            v,
            "RM" + Number(v).toLocaleString("en-MY"),
          ]),
        },
        {
          label: tr("Memory", "Memori", "内存"),
          val: ram,
          change: memory,
          items: ["8 GB", "16 GB", "24 GB", "32 GB", "64 GB"].map((x) => [
            "Memory:" + x,
            x,
          ]),
        },
        {
          label: tr("Screen size", "Saiz skrin", "屏幕尺寸"),
          val: size,
          change: screen,
          items: ["14″", "15.6″", "16″", "17.3″"].map((x) => [
            "Screen size:" + x,
            x,
          ]),
        },
      ].map(({ label, val, change, items }) => (
        <fieldset key={label}>
          <legend>{label}</legend>
          <div className="pills">
            {[["", tr("Any", "Semua", "不限")], ...items].map(([v, title]) => (
              <button
                key={v}
                onClick={() => change(v)}
                aria-pressed={v === val}
              >
                {title}
              </button>
            ))}
          </div>
        </fieldset>
      ))}
      <div aria-live="polite">
        {selected.length ? (
          <button className="btn wide" onClick={() => apply(max, filters)}>
            {tr(
              "Show " + selected.length + " laptops",
              "Lihat " + selected.length + " komputer riba",
              "查看 " + selected.length + " 台笔记本电脑",
            )}
          </button>
        ) : (
          <p>
            {tr(
              "No exact matches. Try a larger budget or select Any.",
              "Tiada padanan. Naikkan bajet atau pilih Semua.",
              "没有符合条件的型号，请调整筛选条件。",
            )}
          </p>
        )}
      </div>
      <button
        className="textBtn"
        onClick={() => {
          memory("");
          budget("");
          purpose("");
          screen("");
        }}
      >
        {tr("Reset", "Tetap semula", "重置")}
      </button>
    </div>
  );
}
