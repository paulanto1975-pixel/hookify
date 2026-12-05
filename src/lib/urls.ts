export type UrlCheck = { ok: true; url: string; host: string } | { ok: false; error: string };

const BLOCKED_HOSTS = new Set([
  "localhost",
  "localhost.localdomain",
  "metadata.google.internal",
  "metadata.google",
  "host.docker.internal",
]);

export function checkPublicHttpsUrl(input: string): UrlCheck {
  const raw = input.trim();
  if (raw === "") return { ok: false, error: "Enter a URL." };
  if (raw.length > 2000) return { ok: false, error: "That URL is too long." };
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return { ok: false, error: "Enter a full https URL." };
  }
  if (parsed.protocol !== "https:") return { ok: false, error: "Use an https URL." };
  if (parsed.username !== "" || parsed.password !== "") {
    return { ok: false, error: "Remove the username and password from the URL." };
  }
  const host = parsed.hostname.toLowerCase().replace(/\.$/, "");
  if (!isPublicHost(host)) return { ok: false, error: "That host is not a public site." };
  parsed.hash = "";
  return { ok: true, url: parsed.toString(), host };
}

export function siteHost(url: string): string | null {
  try {
    return new URL(url).hostname.toLowerCase().replace(/\.$/, "").replace(/^www\./, "");
  } catch {
    return null;
  }
}

export function sameSite(a: string, b: string): boolean {
  const left = siteHost(a);
  const right = siteHost(b);
  return Boolean(left && right && left === right);
}

export function hostLabel(url: string): string {
  return siteHost(url) ?? url;
}

export type SearchHit = { url: string; title: string; content: string };

export function outsideResults(brandUrl: string, results: SearchHit[], limit = 8): SearchHit[] {
  const seen = new Set<string>();
  const kept: SearchHit[] = [];
  for (const result of results) {
    const checked = checkPublicHttpsUrl(result.url ?? "");
    if (!checked.ok) continue;
    if (sameSite(checked.url, brandUrl)) continue;
    if (seen.has(checked.url)) continue;
    seen.add(checked.url);
    kept.push({
      url: checked.url,
      title: result.title,
      content: result.content,
    });
    if (kept.length >= limit) break;
  }
  return kept;
}

export function parseAuditInput(
  body: unknown,
): { ok: true; brandUrl: string; competitorUrls: string[] } | { ok: false; error: string } {
  if (typeof body !== "object" || body === null) return { ok: false, error: "Missing the audit." };
  const record = body as { brandUrl?: unknown; competitorUrls?: unknown };
  const brand = checkPublicHttpsUrl(typeof record.brandUrl === "string" ? record.brandUrl : "");
  if (!brand.ok) return brand;
  if (record.competitorUrls !== undefined && !Array.isArray(record.competitorUrls)) {
    return { ok: false, error: "Competitor URLs need to be a list." };
  }
  const list = Array.isArray(record.competitorUrls) ? record.competitorUrls : [];
  if (list.length > 3) return { ok: false, error: "Add up to three competitor URLs." };
  const competitors: string[] = [];
  for (const item of list) {
    if (typeof item !== "string" || item.trim() === "") continue;
    const checked = checkPublicHttpsUrl(item);
    if (!checked.ok) return { ok: false, error: `Competitor: ${checked.error}` };
    if (sameSite(checked.url, brand.url)) continue;
    if (!competitors.includes(checked.url)) competitors.push(checked.url);
  }
  return { ok: true, brandUrl: brand.url, competitorUrls: competitors };
}

function isPublicHost(host: string): boolean {
  if (host === "" || BLOCKED_HOSTS.has(host)) return false;
  if (host.endsWith(".local") || host.endsWith(".localhost") || host.endsWith(".internal")) return false;
  if (!host.includes(".")) return false;
  if (/^\d+$/.test(host)) return false;
  if (host.includes(":")) return isPublicIpv6(host);
  if (isIpv4(host)) return isPublicIpv4(host);
  return true;
}

function isIpv4(host: string): boolean {
  const parts = host.split(".");
  if (parts.length !== 4) return false;
  return parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255);
}

function isPublicIpv4(host: string): boolean {
  const parts = host.split(".");
  if (parts.some((part) => part.length > 1 && part.startsWith("0"))) return false;
  const [a, b] = parts.map((part) => Number(part));
  if (a === 0 || a === 10 || a === 127) return false;
  if (a === 169 && b === 254) return false;
  if (a === 172 && b >= 16 && b <= 31) return false;
  if (a === 192 && b === 168) return false;
  if (a === 100 && b >= 64 && b <= 127) return false;
  if (a >= 224) return false;
  return true;
}

function isPublicIpv6(host: string): boolean {
  const lower = host.toLowerCase();
  if (lower === "::" || lower === "::1") return false;
  if (lower.startsWith("fe80:") || lower.startsWith("fc") || lower.startsWith("fd")) return false;
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(lower);
  if (mapped) return isIpv4(mapped[1]) && isPublicIpv4(mapped[1]);
  return true;
}
