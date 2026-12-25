"use client";
import { useState, useEffect } from "react";
type Entry = {
  etag: string;
  ticket: {
    id: string;
    created: number;
    first: string;
    last: string;
    company: string;
    phone: string;
    email: string;
    message: string;
    other: string;
    items: { name: string; qty: number; option: string }[];
    ext: string;
    status: string;
    note: string;
  };
};
export default function QuoteInbox() {
  const [rows, set] = useState<Entry[]>([]),
    [next, more] = useState(""),
    [busy, wait] = useState(true),
    [error, report] = useState(""),
    [cursor, page] = useState("");
  async function load(c = "") {
    wait(true);
    report("");
    try {
      const r = await fetch("/api/quotes?cursor=" + encodeURIComponent(c), {
        cache: "no-store",
      });
      if (!r.ok) throw Error();
      const data = await r.json();
      set(data.rows);
      more(data.cursor || "");
      page(c);
    } catch {
      report(
        "Could not load private quotations. Check your owner session and retry.",
      );
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    void load();
  }, []);
  return (
    <section className="rqInbox">
      <div className="row between">
        <h3>Quotation inbox</h3>
        <button disabled={busy} className="textBtn" onClick={() => load()}>
          Refresh latest
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {busy ? (
        <p>Loading…</p>
      ) : !rows.length && !error ? (
        <p>No requests yet.</p>
      ) : null}
      {rows.map(({ ticket: q, etag }) => (
        <details key={q.id + etag}>
          <summary>
            {q.status} · {q.company} ·{" "}
            {new Date(q.created).toLocaleString("en-MY", {
              timeZone: "Asia/Kuala_Lumpur",
            })}
          </summary>
          <small>{q.id}</small>
          <p>
            {q.first} {q.last} · <a href={"tel:" + q.phone}>{q.phone}</a> ·{" "}
            {q.email}
          </p>
          {q.items.map((line, i) => (
            <p key={i}>
              {line.qty} × {line.name} {line.option}
            </p>
          ))}
          {q.other && <p>{q.other}</p>}
          <p style={{ whiteSpace: "pre-wrap" }}>{q.message}</p>
          {q.ext && (
            <a className="textBtn" href={"/api/quotes?file=" + q.id}>
              Download attachment ({q.ext.toUpperCase()})
            </a>
          )}
          <form
            className="storeForm"
            onSubmit={async (e) => {
              e.preventDefault();
              wait(true);
              report("");
              const values = Object.fromEntries(new FormData(e.currentTarget));
              try {
                const r = await fetch("/api/quotes", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ ...values, id: q.id, etag }),
                });
                if (!r.ok) throw Error();
                await load(cursor);
              } catch {
                report("Could not save. Refresh and check for changes.");
                wait(false);
              }
            }}
          >
            <select
              name="status"
              aria-label="Quotation status"
              defaultValue={q.status}
            >
              {["New", "Reviewing", "Quoted", "Closed"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <textarea
              name="note"
              aria-label="Internal notes"
              defaultValue={q.note}
              maxLength={1500}
              placeholder="Internal notes"
            />
            <button disabled={busy} className="btn">
              Save changes
            </button>
          </form>
        </details>
      ))}
      {next && (
        <button disabled={busy} onClick={() => load(next)}>
          Older requests →
        </button>
      )}
    </section>
  );
}
