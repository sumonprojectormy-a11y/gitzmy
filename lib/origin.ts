// Next.js can see the internal HTTP listener behind a TLS reverse proxy.
// Validate browser origins against the public Host instead of the internal port.
export function validOrigin(req: Request) {
  const site = req.headers.get("sec-fetch-site");
  if (site === "cross-site" || site === "same-site") return false;
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    const url = new URL(origin);
    const host = (
      req.headers.get("host") || new URL(req.url).host
    ).toLowerCase();
    return (
      (url.protocol === "https:" || url.protocol === "http:") &&
      url.host === host
    );
  } catch {
    return false;
  }
}
