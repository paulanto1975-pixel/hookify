import "server-only";

import type { Evidence } from "./report";

// Visitor excerpts travel in the JSON body. This module only calls OpenAI.
const OPENAI_URL = "https://api.openai.com/v1/chat/completions";

const SYSTEM = `You are Hookify. You read a founder's site, competitor pages, and public web excerpts, then write a baseline and alternate marketing angles.

Rules:
- Use only the sources given. Do not invent reviews, numbers, customers, or quotes.
- Every evidenceId must be copied from the source ids. If you are not sure, do not cite it.
- product, audience, and offer must come from site sources. If the offer is not stated, set offer to "Not stated on the page."
- tactics are marketing moves actually visible, such as proof, a guarantee, urgency, email capture, a bundle, a comparison, or a shipping offer. Omit any you cannot point at.
- voice.traits are short words for how the brand sounds. Cite site sources.
- currentHooks are headlines or calls to action already on the site, quoted closely, each with a site evidenceId.
- gaps are things buyers or competitors bring up that this site does not say. Cite the outside source.
- Return 4 to 6 angles when outside sources support them, fewer when they do not, and never more than 6. Zero angles is allowed when outside sources are thin.
- Each angle needs a name, the outside insight, 3 to 5 hooks, where to use them, and how it differs from the current voice.
- useOn must be exactly one of: hero, ad, email subject, product page.
- hooks are lines the founder could publish, not descriptions of a hook.
- Prefer angles the site is not already using.`;

const REPORT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    baseline: {
      type: "object",
      additionalProperties: false,
      properties: {
        product: { type: "string" },
        audience: { type: "string" },
        offer: { type: "string" },
        tactics: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            properties: {
              name: { type: "string" },
              detail: { type: "string" },
              evidenceId: { type: "string" },
            },
            required: ["name", "detail", "evidenceId"],
          },
        },
        voice: {
          type: "object",
          additionalProperties: false,
          properties: {
            summary: { type: "string" },
            traits: { type: "array", items: { type: "string" } },
            evidenceIds: { type: "array", items: { type: "string" } },
          },
          required: ["summary", "traits", "evidenceIds"],
        },
        currentHooks: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            properties: {
              text: { type: "string" },
              evidenceId: { type: "string" },
            },
            required: ["text", "evidenceId"],
          },
        },
        gaps: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            properties: {
              text: { type: "string" },
              evidenceIds: { type: "array", items: { type: "string" } },
            },
            required: ["text", "evidenceIds"],
          },
        },
      },
      required: ["product", "audience", "offer", "tactics", "voice", "currentHooks", "gaps"],
    },
    angles: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          name: { type: "string" },
          insight: { type: "string" },
          evidenceIds: { type: "array", items: { type: "string" } },
          hooks: { type: "array", items: { type: "string" } },
          useOn: { type: "string" },
          differs: { type: "string" },
        },
        required: ["name", "insight", "evidenceIds", "hooks", "useOn", "differs"],
      },
    },
  },
  required: ["baseline", "angles"],
};

export async function writeReport(evidence: Evidence[], correction?: string): Promise<unknown> {
  const apiKey = process.env.OPENAI_API_KEY?.trim() ?? "";
  if (apiKey === "") throw new Error("The report write is not connected.");
  const messages: { role: "system" | "user"; content: string }[] = [
    { role: "system", content: SYSTEM },
    {
      role: "user",
      content: JSON.stringify({
        sources: evidence.map((item) => ({
          id: item.id,
          kind: item.kind,
          title: item.title,
          url: item.url,
          excerpt: item.excerpt,
        })),
      }),
    },
  ];
  if (correction) {
    messages.push({
      role: "user",
      content: `The previous report was rejected: ${correction.slice(0, 300)}. Return a full corrected report. Cite only the given source ids.`,
    });
  }
  let response: Response;
  try {
    response = await fetch(OPENAI_URL, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4.1-mini",
        temperature: 0.3,
        max_completion_tokens: 4000,
        messages,
        response_format: {
          type: "json_schema",
          json_schema: { name: "hookify_report", strict: true, schema: REPORT_SCHEMA },
        },
      }),
      signal: AbortSignal.timeout(45_000),
    });
  } catch {
    throw new Error("The report write did not respond.");
  }
  if (!response.ok) {
    await response.body?.cancel();
    throw new Error("The report write failed.");
  }
  let body: unknown;
  try {
    body = (await response.json()) as unknown;
  } catch {
    throw new Error("The report write failed.");
  }
  const content = (body as { choices?: { message?: { content?: unknown } }[] }).choices?.[0]?.message?.content;
  if (typeof content !== "string") throw new Error("The report write failed.");
  try {
    return JSON.parse(content) as unknown;
  } catch {
    throw new Error("The report write failed.");
  }
}
