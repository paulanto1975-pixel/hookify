const STOP = new Set([
  "the",
  "and",
  "for",
  "with",
  "your",
  "you",
  "our",
  "from",
  "that",
  "this",
  "are",
  "was",
  "were",
  "have",
  "has",
  "not",
  "but",
  "its",
  "it's",
  "www",
  "com",
  "http",
  "https",
]);

export function trimExcerpt(text: string, max = 1200): string {
  const collapsed = text.replace(/\s+/g, " ").trim();
  if (collapsed.length <= max) return collapsed;
  return `${collapsed.slice(0, max - 1).trimEnd()}…`;
}

export function titleFrom(content: string, fallback: string): string {
  const heading = /^#{1,3}\s+(.+)$/m.exec(content)?.[1];
  const line =
    heading ??
    content
      .split("\n")
      .map((part) => part.trim())
      .find((part) => part.length > 1);
  const clean = (line ?? fallback).replace(/^#+\s*/, "").trim();
  return clean.slice(0, 140) || fallback;
}

export function searchQueries(host: string, text: string): [string, string, string] {
  const brand = brandLabel(host, text);
  const words = productWords(text);
  return [clip(`${brand} reviews`), clip(`${brand} alternatives`), clip(`${words} buyer language`)];
}

function brandLabel(host: string, text: string): string {
  const first = text
    .split(/[\n.]+/)
    .map((part) => part.trim())
    .find((part) => part.length > 1 && part.length <= 60 && part.split(/\s+/).length <= 6);
  if (first) return first.replace(/[|#*_]+/g, "").trim();
  return host.split(".")[0] || host;
}

function productWords(text: string): string {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 3 && !STOP.has(word));
  const unique: string[] = [];
  for (const word of words) {
    if (!unique.includes(word)) unique.push(word);
    if (unique.length === 4) break;
  }
  return unique.join(" ") || "product";
}

function clip(value: string): string {
  return value.replace(/\s+/g, " ").trim().slice(0, 180);
}
