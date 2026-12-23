export async function post(data: unknown) {
  const r = await fetch("/api/store", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const j: any = await r.json();
  if (!r.ok) throw Error(j.error || "Please try again.");
  return j;
}
