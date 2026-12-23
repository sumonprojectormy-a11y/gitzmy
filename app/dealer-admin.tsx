"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Download, RefreshCw, Upload } from "lucide-react";
import {
  dealerMoney,
  parseMYR,
  priceCSV,
  readPriceCSV,
  type PriceRow,
} from "@/lib/dealer-csv";
import "./dealer-admin.css";

type Decision = "approved" | "declined" | "revoked";
type Application = {
  id: string;
  company: string;
  registration: string;
  contact: string;
  phone: string;
  email: string;
  status: "pending" | Decision;
  updated: number;
};
type Snapshot = {
  applications: Application[];
  prices: PriceRow[];
  revision: number;
};
type Change = Pick<PriceRow, "id" | "sen">;
type Action =
  | { action: "review"; id: string; updated: number; status: Decision }
  | { action: "prices"; changes: Change[]; revision: number };

const displayPrice = (sen: number | null) =>
  sen === null ? "On request" : dealerMoney(sen);
const errorMessage = (e: unknown) =>
  e instanceof Error ? e.message : "Please try again.";
const statuses = {
  pending: "Pending",
  approved: "Approved",
  declined: "Declined",
  revoked: "Revoked",
};

export default function DealerAdmin() {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [prices, showPrices] = useState(false);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const feedback = useRef<HTMLDivElement>(null);

  async function refresh(action?: Action, signal?: AbortSignal) {
    setBusy(true);
    setError("");
    setNotice("");
    let saved = false;
    try {
      if (action) {
        const r = await fetch("/api/dealer", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(action),
          cache: "no-store",
        });
        if (r.status === 401 || r.status === 403) setSnapshot(null);
        const payload = (await r.json()) as { ok?: boolean; error?: string };
        if (!r.ok || !payload.ok)
          throw Error(
            payload.error || "Could not save changes. Reload and try again.",
          );
        saved = true;
      }
      const response = await fetch("/api/dealer?admin=1", {
        cache: "no-store",
        signal,
      });
      if (!response.ok)
        throw Error(
          response.status === 403 || response.status === 401
            ? "Store owner access required."
            : "Unable to load dealer records. Please reload.",
        );
      const data = (await response.json()) as Snapshot;
      if (signal?.aborted) return;
      setSnapshot(data);
      if (action)
        setNotice(
          action.action === "review"
            ? "Dealer status updated."
            : action.changes.length === 1
              ? "Dealer price updated."
              : action.changes.length + " dealer prices updated.",
        );
    } catch (e) {
      if (signal?.aborted) return;
      if (!action || saved) setSnapshot(null);
      setError((saved ? "Changes saved. " : "") + errorMessage(e));
    } finally {
      if (!signal?.aborted) {
        setBusy(false);
        if (action) feedback.current?.scrollIntoView({ block: "center" });
      }
    }
  }
  useEffect(() => {
    const controller = new AbortController();
    refresh(undefined, controller.signal);
    return () => controller.abort();
  }, []);

  const pending =
    snapshot?.applications.filter((a) => a.status === "pending").length ?? 0;
  return (
    <div className="dealerAdmin" aria-busy={busy}>
      <fieldset disabled={busy}>
        <div className="daHeader">
          <div role="group" aria-label="Dealer management">
            <button aria-pressed={!prices} onClick={() => showPrices(false)}>
              Applications{pending ? " (" + pending + ")" : ""}
            </button>
            <button aria-pressed={prices} onClick={() => showPrices(true)}>
              Dealer prices
            </button>
          </div>
          <button
            className="daRefresh"
            aria-label="Reload dealer records"
            title="Reload dealer records"
            onClick={() => refresh()}
          >
            <RefreshCw />
          </button>
        </div>
        <div ref={feedback}>
          {error && <p role="alert">{error}</p>}
          <div role="status">
            {busy
              ? snapshot
                ? "Updating…"
                : "Loading dealer records…"
              : notice}
          </div>
        </div>
        {snapshot &&
          (prices ? (
            <Pricing data={snapshot} save={refresh} />
          ) : (
            <Applications rows={snapshot.applications} save={refresh} />
          ))}
      </fieldset>
    </div>
  );
}

function Applications({
  rows,
  save,
}: {
  rows: Application[];
  save: (action: Action) => void;
}) {
  const [query, search] = useState("");
  const [filter, setFilter] = useState("all");
  const [review, select] = useState<{ id: string; decision: Decision } | null>(
    null,
  );
  useEffect(() => select(null), [rows]);
  const matches = rows
    .filter(
      (a) =>
        (filter === "all" || filter === a.status) &&
        [a.company, a.registration, a.contact, a.email, a.phone]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort(
      (a, b) =>
        Number(b.status === "pending") - Number(a.status === "pending") ||
        b.updated - a.updated,
    );

  return (
    <>
      <p>
        Only approved accounts can view and download the dealer price list.
        Confirm the company details and contact the applicant at their
        registered email before approval. Email ownership is checked manually.
      </p>
      {rows.length > 0 && (
        <div className="daFilters">
          <input
            type="search"
            placeholder="Company, registration, contact or email"
            aria-label="Search dealer applications"
            value={query}
            onChange={(e) => {
              search(e.target.value);
              select(null);
            }}
          />
          <select
            value={filter}
            aria-label="Application status"
            onChange={(e) => {
              setFilter(e.target.value);
              select(null);
            }}
          >
            <option value="all">All statuses ({rows.length})</option>
            {Object.entries(statuses).map(([s, label]) => (
              <option key={s} value={s}>
                {label} ({rows.filter((a) => a.status === s).length})
              </option>
            ))}
          </select>
        </div>
      )}
      {!matches.length && (
        <div className="daEmpty">
          {rows.length
            ? "No matching applications."
            : "No dealer applications yet."}
        </div>
      )}
      {matches.map((a) => {
        const decision = review?.id === a.id ? review.decision : null;
        const grant = a.status === "revoked" ? "Reinstate" : "Approve";
        return (
          <section key={a.id} className="daCompany">
            <div className="daLine">
              <strong>{a.company}</strong>
              <span className="daBadge" data-status={a.status}>
                {statuses[a.status]}
              </span>
            </div>
            <small>
              Registration {a.registration || "unavailable"} · Updated{" "}
              {new Date(a.updated).toLocaleString("en-MY", {
                timeZone: "Asia/Kuala_Lumpur",
                dateStyle: "medium",
                timeStyle: "short",
              })}{" "}
              MYT
            </small>
            <div className="daContact">
              {a.contact} · {a.phone}
              <br />
              {a.email}
            </div>
            {decision ? (
              <div className="daPrompt">
                <b>
                  {decision === "approved"
                    ? grant + " dealer access"
                    : decision === "revoked"
                      ? "Revoke dealer access"
                      : "Decline application"}{" "}
                  for {a.email}?
                </b>
                <small>
                  {decision === "approved"
                    ? "This account will be able to view and download all dealer prices."
                    : decision === "revoked"
                      ? "New access will be blocked. Previously downloaded copies will remain available to them."
                      : "The account will remain without access to dealer pricing."}
                </small>
                <div className="daActions">
                  <button
                    className="btn"
                    onClick={() =>
                      save({
                        action: "review",
                        id: a.id,
                        status: decision,
                        updated: a.updated,
                      })
                    }
                  >
                    {decision === "approved"
                      ? "Confirm access"
                      : decision === "revoked"
                        ? "Confirm revocation"
                        : "Confirm decline"}
                  </button>
                  <button className="btn outline" onClick={() => select(null)}>
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="daActions">
                {a.status === "approved" ? (
                  <button
                    className="btn outline"
                    onClick={() => select({ id: a.id, decision: "revoked" })}
                  >
                    Revoke access
                  </button>
                ) : (
                  <button
                    className="btn"
                    onClick={() => select({ id: a.id, decision: "approved" })}
                  >
                    {grant}
                  </button>
                )}
                {a.status === "pending" && (
                  <button
                    className="btn outline"
                    onClick={() => select({ id: a.id, decision: "declined" })}
                  >
                    Decline
                  </button>
                )}
              </div>
            )}
          </section>
        );
      })}
    </>
  );
}

function downloadTemplate(rows: PriceRow[]) {
  const url = URL.createObjectURL(
    new Blob([priceCSV(rows, true)], { type: "text/csv;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "GITZ-dealer-prices.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Pricing({
  data,
  save,
}: {
  data: Snapshot;
  save: (action: Action) => void;
}) {
  const { prices, revision } = data;
  const rows = useMemo(
    () => new Map(prices.map((row) => [row.id, row])),
    [prices],
  );
  const priced = prices.filter((p) => p.sen !== null).length;
  const [query, search] = useState("");
  const [filter, setFilter] = useState("all");
  const [limit, show] = useState(30);
  const [editing, edit] = useState("");
  const [amount, enter] = useState("");
  const [changes, preview] = useState<Change[]>([]);
  const [error, report] = useState("");
  const [reading, setReading] = useState(false);
  const upload = useRef<HTMLInputElement>(null);
  const top = useRef<HTMLDivElement>(null);

  function reset() {
    edit("");
    enter("");
    preview([]);
    report("");
  }
  useEffect(reset, [data]);

  async function read(file: File) {
    reset();
    setReading(true);
    try {
      const imported = readPriceCSV(await file.text(), prices);
      const delta = imported.filter((c) => rows.get(c.id)?.sen !== c.sen);
      if (!delta.length)
        throw Error(
          "No prices changed. Enter new amounts in the dealer_price_myr column.",
        );
      preview(delta);
    } catch (e) {
      report(errorMessage(e));
    } finally {
      setReading(false);
    }
  }
  function begin(changes: Change[]) {
    report("");
    preview(changes);
    top.current?.scrollIntoView({ block: "center" });
  }
  const matches = prices.filter(
    (p) =>
      (filter === "all" ||
        (filter === "priced" ? p.sen !== null : p.sen === null)) &&
      [p.name, p.brand, p.category, p.id]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  if (changes.length)
    return (
      <div className="daReview" ref={top}>
        <h3>
          Review {changes.length} {changes.length === 1 ? "change" : "changes"}
        </h3>
        <p>
          Saving updates the list for every approved dealer. Public prices stay
          the same.
        </p>
        <div
          className="daPreview"
          tabIndex={0}
          role="region"
          aria-label="Dealer price changes"
        >
          {changes.map((c) => {
            const p = rows.get(c.id)!;
            return (
              <div className="daLine" key={p.id}>
                <div>
                  <b>{p.name}</b>
                  <small>{p.id}</small>
                </div>
                <div className="daAmount">
                  <small>{displayPrice(p.sen)}</small>
                  <b>{displayPrice(c.sen)}</b>
                </div>
              </div>
            );
          })}
        </div>
        <div className="daActions">
          <button
            className="btn"
            onClick={() => save({ action: "prices", changes, revision })}
          >
            Confirm {changes.length === 1 ? "change" : "changes"}
          </button>
          <button className="btn outline" onClick={() => preview([])}>
            Cancel
          </button>
        </div>
      </div>
    );

  return (
    <div ref={top}>
      <p>
        <b>
          {priced} of {prices.length} products priced.
        </b>{" "}
        Approved dealers can request a quote for the rest.
      </p>
      <div className="daImport">
        <div className="daActions">
          <button
            className="btn outline"
            onClick={() => downloadTemplate(prices)}
          >
            <Download />
            CSV template
          </button>
          <button
            className="btn"
            disabled={reading}
            onClick={() => upload.current?.click()}
          >
            <Upload />
            {reading ? "Reading…" : "Import CSV"}
          </button>
          <input
            hidden
            type="file"
            accept=".csv,text/csv"
            ref={upload}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) read(file);
            }}
          />
        </div>
        <small>
          The template contains current dealer prices. Keep each ID intact and
          edit dealer_price_myr in ringgit. Blank cells leave prices unchanged.
        </small>
      </div>
      {!editing && error && <p role="alert">{error}</p>}
      <div className="daFilters">
        <input
          type="search"
          aria-label="Search dealer prices"
          placeholder="Product, brand, category or ID"
          value={query}
          onChange={(e) => {
            search(e.target.value);
            show(30);
            reset();
          }}
        />
        <select
          value={filter}
          aria-label="Price status"
          onChange={(e) => {
            setFilter(e.target.value);
            show(30);
            reset();
          }}
        >
          <option value="all">All products</option>
          <option value="priced">Priced</option>
          <option value="request">On request</option>
        </select>
      </div>
      {!matches.length && <div className="daEmpty">No matching products.</div>}
      {matches.slice(0, limit).map((p) => (
        <section className="daProduct" key={p.id}>
          <div className="daLine">
            <div>
              <b>{p.name}</b>
              <small>
                {p.category} · {p.id}
              </small>
            </div>
            <div className="daAmount">
              <b>{displayPrice(p.sen)}</b>
              {editing !== p.id && (
                <button
                  aria-label={"Edit price for " + p.name}
                  className="textBtn"
                  onClick={() => {
                    report("");
                    edit(p.id);
                    enter(p.sen === null ? "" : (p.sen / 100).toFixed(2));
                  }}
                >
                  Edit price
                </button>
              )}
            </div>
          </div>
          {editing === p.id && (
            <form
              className="daPrompt"
              onSubmit={(e) => {
                e.preventDefault();
                try {
                  const sen = parseMYR(amount);
                  if (sen === p.sen) throw Error("The price is unchanged.");
                  begin([{ id: p.id, sen }]);
                } catch (e) {
                  report(errorMessage(e));
                }
              }}
            >
              <label>
                Dealer price (RM)
                <input
                  autoFocus
                  required
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => {
                    report("");
                    enter(e.target.value);
                  }}
                />
              </label>
              {error && <p role="alert">{error}</p>}
              <div className="daActions">
                <button className="btn">Review price</button>
                {p.sen !== null && (
                  <button
                    type="button"
                    className="btn outline"
                    onClick={() => begin([{ id: p.id, sen: null }])}
                  >
                    Remove price
                  </button>
                )}
                <button type="button" className="btn outline" onClick={reset}>
                  Cancel
                </button>
              </div>
            </form>
          )}
        </section>
      ))}
      {matches.length > limit && (
        <button className="btn outline" onClick={() => show(limit + 30)}>
          Show more ({limit} of {matches.length})
        </button>
      )}
    </div>
  );
}
