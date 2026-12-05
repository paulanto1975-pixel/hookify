import "server-only";

const noStore = { "cache-control": "private, no-store" };

export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: noStore });
}

export function assertAppRequest(request: Request): Response | null {
  if (request.headers.get("x-hookify-request") !== "1") {
    return json({ message: "This request was refused." }, 403);
  }
  return null;
}

export async function readJson(request: Request): Promise<unknown | Response> {
  const text = await request.text();
  if (text.length > 20_000) return json({ message: "That request is too large." }, 413);
  if (text.trim() === "") return {};
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return json({ message: "The request was not valid JSON." }, 400);
  }
}
