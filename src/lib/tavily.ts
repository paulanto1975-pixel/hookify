import "server-only";

import type { SearchHit } from "./urls";

// Visitor URLs travel in the JSON body. This module only calls Tavily.
const EXTRACT_URL = "https://api.tavily.com/extract";
const SEARCH_URL = "https://api.tavily.com/search";

export type ExtractedPage = { url: string; content: string };

export async function extractPages(urls: string[]): Promise<ExtractedPage[]> {
  const body = await postTavily(EXTRACT_URL, { urls, extract_depth: "basic" }, "The page read");
  return records(body, "results").flatMap((item) => {
    const url = stringField(item, "url");
    const content = stringField(item, "raw_content");
    if (!url || !content.trim()) return [];
    return [{ url, content }];
  });
}

export async function searchWeb(query: string): Promise<SearchHit[]> {
  const body = await postTavily(
    SEARCH_URL,
    { query, max_results: 5, search_depth: "basic", include_answer: false },
    "The web search",
  );
  return records(body, "results").flatMap((item) => {
    const url = stringField(item, "url");
    if (!url) return [];
    return [
      {
        url,
        title: stringField(item, "title"),
        content: stringField(item, "content"),
      },
    ];
  });
}

async function postTavily(url: string, payload: unknown, label: string): Promise<unknown> {
  const apiKey = process.env.TAVILY_API_KEY?.trim() ?? "";
  if (apiKey === "") throw new Error(`${label} is not connected.`);
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(25_000),
    });
  } catch {
    throw new Error(`${label} did not respond.`);
  }
  if (!response.ok) {
    await response.body?.cancel();
    throw new Error(`${label} failed.`);
  }
  try {
    return (await response.json()) as unknown;
  } catch {
    throw new Error(`${label} failed.`);
  }
}

function records(body: unknown, key: string): Record<string, unknown>[] {
  if (typeof body !== "object" || body === null) return [];
  const value = (body as Record<string, unknown>)[key];
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is Record<string, unknown> => typeof item === "object" && item !== null);
}

function stringField(record: Record<string, unknown>, key: string): string {
  const value = record[key];
  return typeof value === "string" ? value : "";
}
