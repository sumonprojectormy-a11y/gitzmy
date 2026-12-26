"use client";
import { photoLabelForKind } from "@/lib/photo-label";
import QuoteInbox from "./quote-inbox";
import { useState, useEffect } from "react";
import {
  cats,
  items,
  reference,
  image,
  states,
  money,
  type Product,
  type Order,
} from "@/lib/catalog";
import { post } from "@/lib/api";
import DealerAdmin from "./dealer-admin";
const keys = Object.keys(items[0]) as (keyof Product)[];
const cell = (v: string | number) =>
  '"' +
  String(v)
    .replace(/^[=+@-]/, "'$&")
    .replaceAll('"', '""') +
  '"';
function csv(text: string) {
  const lines: string[][] = [];
  let line: string[] = [],
    value = "",
    quote = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quote && text[i + 1] === '"') {
        value += c;
        i++;
      } else quote = !quote;
    } else if (!quote && (c === "," || c === "\n")) {
      line.push(value.trim());
      value = "";
      if (c === "\n") {
        lines.push(line);
        line = [];
      }
    } else value += c;
  }
  if (value || line.length) lines.push([...line, value.trim()]);
  if (quote || lines.shift()?.join(",") !== keys.join(","))
    throw Error("Use the GITZ export column layout.");
  return lines
    .filter((r) => r.length > 1)
    .map((r) =>
      Object.fromEntries(
        keys.map((k, i) => [
          k,
          typeof items[0][k] === "number" ? Number(r[i]) : r[i],
        ]),
      ),
    ) as Product[];
}
export default function Admin({ initialTab = 0 }: { initialTab?: number }) {
  const [rows, replace] = useState<Product[]>([]),
    [orders, update] = useState<Order[]>([]),
    [log, events] = useState<any[]>([]),
    [tab, change] = useState(initialTab),
    [error, report] = useState(""),
    [p, edit] = useState<Product | null>(null),
    [imports, upload] = useState<Product[]>([]),
    [search, query] = useState(""),
    [limit, showMore] = useState(40),
    [dirty, mark] = useState(false);
  async function reload() {
    try {
      const r = await fetch("/api/store?admin=1");
      if (!r.ok) throw Error("Store owner access required.");
      const json: any = await r.json();
      replace(json.products);
      update(json.orders);
      events(json.log);
    } catch (e) {
      report((e as Error).message);
    }
  }
  useEffect(() => {
    reload();
  }, []);
  async function save(data: any) {
    try {
      report("");
      if (data.action === "catalog" && data.products.length > 80) {
        for (let i = 0; i < data.products.length; i += 80) {
          report("Saving " + i + " of " + data.products.length + " records…");
          try {
            await post({ ...data, products: data.products.slice(i, i + 80) });
          } catch (e) {
            await reload();
            throw Error(
              i +
                " saved. Check the batch starting at row " +
                (i + 1) +
                ". " +
                (e as Error).message,
            );
          }
        }
        report("");
      } else await post(data);
      await reload();
      mark(true);
      edit(null);
      upload([]);
    } catch (e) {
      report((e as Error).message);
    }
  }
  async function uploadPhotos(files: FileList | null) {
    if (!p || !files?.length) return;
    report("Uploading images…");
    try {
      const list = [p.img, ...(p.gallery || "").split("|").filter(Boolean)];
      if (list.length + files.length > 9)
        throw Error("Limit of 9 images per product.");
      for (const f of Array.from(files)) {
        if (f.size > 6000000) throw Error("Maximum image size is 6 MB.");
        const res = await fetch("/api/image", {
          method: "POST",
          headers: { "Content-Type": f.type },
          body: f,
        });
        if (!res.ok)
          throw Error("Use a valid JPG, WebP or PNG image within 6 MB.");
        const file: any = await res.json();
        list.push("media-" + file.id);
      }
      edit({ ...p, gallery: list.slice(1).join("|") });
      report("");
    } catch (e) {
      report((e as Error).message);
    }
  }
  const filtered = rows.filter((x) =>
    [x.name, x.brand, x.id, x.specs]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  const data =
    "data:text/csv;charset=utf-8," +
    encodeURIComponent(
      [
        keys.join(","),
        ...rows.map((v) => keys.map((k) => cell(v[k])).join(",")),
      ].join("\n"),
    );
  return (
    <div className="admin">
      <div className="tabs row">
        {["Catalogue", "Orders & enquiries", "Audit log", "Dealers", "Quotations"].map(
          (s, i) => (
            <button
              key={s}
              className={tab === i ? "chosen" : ""}
              onClick={() => {
                change(i);
                edit(null);
                report("");
              }}
            >
              {s}
            </button>
          ),
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      {dirty && (
        <p>
          Saved.{" "}
          <button className="textBtn" onClick={() => location.reload()}>
            Refresh storefront
          </button>
        </p>
      )}
      {tab === 4 && <QuoteInbox />}
      {tab === 3 && <DealerAdmin />}
      {tab === 0 && !p && (
        <>
          <p>
            {rows.length} products · {rows.reduce((a, x) => a + x.stock, 0)}{" "}
            units · {rows.filter(reference).length} on request
          </p>
          <div className="row options">
            <button
              onClick={() =>
                edit({
                  ...items[0],
                  id: "sku-" + Date.now(),
                  name: "",
                  brand: "",
                  price: 1,
                  was: 0,
                  options: "",
                  description: "",
                  specs: "",
                  stock: 0,
                })
              }
            >
              New product
            </button>
            <a className="textBtn" download="gitz-catalogue.csv" href={data}>
              Export CSV
            </a>
            <label className="textBtn">
              Import CSV
              <input
                hidden
                type="file"
                accept=".csv"
                onChange={async (e) => {
                  try {
                    const f = e.target.files?.[0];
                    if (f) upload(csv(await f.text()));
                  } catch (e) {
                    report((e as Error).message);
                  }
                }}
              />
            </label>
          </div>
          {!!imports.length && (
            <p>
              Import {imports.length} rows and replace matching product IDs?{" "}
              <button
                className="textBtn"
                onClick={() => save({ action: "catalog", products: imports })}
              >
                Apply
              </button>{" "}
              <button onClick={() => upload([])}>Cancel</button>
            </p>
          )}
          <input
            placeholder="Search catalogue"
            value={search}
            onChange={(e) => {
              query(e.target.value);
              showMore(40);
            }}
          />
          {filtered.slice(0, limit).map((x) => (
            <button className="mini" key={x.id} onClick={() => edit(x)}>
              <img src={image(x.img)} alt="" />
              <span>
                {x.name}
                <small>
                  {photoLabelForKind(x) && photoLabelForKind(x) + " · "}
                  {reference(x) ? "On request" : x.stock + " in stock"} ·{" "}
                  {x.price ? money(x.price) : "Awaiting price"}
                </small>
              </span>
              Edit
            </button>
          ))}
          {filtered.length > limit && (
            <button className="btn" onClick={() => showMore(limit + 40)}>
              Show more
            </button>
          )}
        </>
      )}
      {p && (
        <form
          className="storeForm"
          onSubmit={(e) => {
            e.preventDefault();
            save({ action: "catalog", products: [p] });
          }}
        >
          <div className="thumbs">
            {[p.img, ...(p.gallery || "").split("|").filter(Boolean)].map(
              (v, i, a) => (
                <div key={i}>
                  <button
                    type="button"
                    aria-label="Set primary image"
                    className={i === 0 ? "current" : ""}
                    onClick={() =>
                      edit({
                        ...p,
                        img: v,
                        gallery: a.filter((_, j) => i !== j).join("|"),
                      })
                    }
                  >
                    <img src={image(v)} alt="" />
                  </button>
                  {i !== 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        edit({
                          ...p,
                          gallery: a
                            .slice(1)
                            .filter((_, j) => i !== j + 1)
                            .join("|"),
                        })
                      }
                    >
                      Remove
                    </button>
                  )}
                </div>
              ),
            )}
          </div>
          <label>
            Add photos, then select the primary image
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => uploadPhotos(e.target.files)}
            />
          </label>
          {keys
            .filter((k) => k !== "id" && k !== "gallery")
            .map((k) => (
              <label key={k}>
                {k === "options"
                  ? "Variants (separate with |)"
                  : k === "specs"
                    ? "Specifications (Label:Value|Label:Value)"
                    : k === "was"
                      ? "Original price (0 for no sale)"
                      : k}
                {k === "cat" ? (
                  <select
                    value={p.cat}
                    onChange={(e) =>
                      edit({ ...p, cat: Number(e.target.value) })
                    }
                  >
                    {cats.map(([c], i) => (
                      <option key={c} value={i}>
                        {c}
                      </option>
                    ))}
                  </select>
                ) : k === "img" ? (
                  <select
                    value={p.img}
                    onChange={(e) => edit({ ...p, img: e.target.value })}
                  >
                    {p.img.startsWith("media-") && (
                      <option value={p.img}>Uploaded photo</option>
                    )}
                    {Array.from(
                      new Set(
                        rows
                          .map((x) => x.img)
                          .filter((i) => !i.startsWith("media-")),
                      ),
                    )
                      .sort()
                      .map((img) => (
                        <option key={img}>{img}</option>
                      ))}
                  </select>
                ) : (
                  <input
                    type={typeof p[k] === "number" ? "number" : "text"}
                    step={k === "price" || k === "was" ? "0.01" : undefined}
                    min={k === "price" && !p.id.startsWith("ref-") ? 1 : 0}
                    required={["price", "name", "brand"].includes(k)}
                    value={p[k]}
                    onChange={(e) =>
                      edit({
                        ...p,
                        [k]:
                          typeof p[k] === "number"
                            ? Number(e.target.value)
                            : e.target.value,
                      })
                    }
                  />
                )}
              </label>
            ))}
          <button className="btn">Save product</button>
          <button type="button" onClick={() => edit(null)}>
            Cancel
          </button>
        </form>
      )}
      {tab === 1 && (
        <>
          <p>
            {orders.length} records ·{" "}
            {orders.filter((v) => v.kind === "Test order").length} test orders ·{" "}
            {orders.filter((v) => v.kind === "Quotation").length} quotations
          </p>
          {orders.map((o) => (
            <details key={o.id}>
              <summary>
                {o.id} · {o.kind} · {o.status}
              </summary>
              {Object.entries(o.details)
                .filter(([k, v]) => k !== "lines" && v)
                .map(([k, v]) => (
                  <div className="spec" key={k}>
                    <span>{k}</span>
                    <b>{String(v)}</b>
                  </div>
                ))}
              {o.details.lines.map((l: any, i: number) => (
                <p key={i}>
                  {l.qty} × {l.name} {l.option}
                </p>
              ))}
              <form
                className="storeForm"
                onSubmit={(e) => {
                  e.preventDefault();
                  save({
                    action: "update",
                    id: o.id,
                    ...Object.fromEntries(new FormData(e.currentTarget)),
                  });
                }}
              >
                <select defaultValue={o.status} name="status">
                  {[
                    ...states,
                    ...(["Review", "Question"].includes(o.kind)
                      ? ["Published"]
                      : []),
                  ].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                <textarea
                  name="reply"
                  defaultValue={o.reply}
                  placeholder="Reply or quote details"
                />
                <button className="btn">Save changes</button>
              </form>
            </details>
          ))}
        </>
      )}
      {tab === 2 &&
        (!log.length ? (
          <p>No recorded changes.</p>
        ) : (
          log.map((l) => (
            <p key={l.id}>
              {new Date(l.created).toLocaleString("en-MY")} · {l.event}
            </p>
          ))
        ))}
    </div>
  );
}
