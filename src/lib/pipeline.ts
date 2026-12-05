import "server-only";

import {
  claimRun,
  failRun,
  getAudit,
  listRuns,
  saveRun,
  type RunStatus,
} from "./audits";
import { liveConfigured } from "./keys";
import { writeReport } from "./openai";
import type { Evidence } from "./report";
import { validateReport } from "./report";
import { searchQueries, titleFrom, trimExcerpt } from "./research";
import { extractPages, searchWeb } from "./tavily";
import { hostLabel, outsideResults, sameSite } from "./urls";

const NEXT: Record<"reading" | "researching" | "synthesizing", RunStatus> = {
  reading: "researching",
  researching: "synthesizing",
  synthesizing: "ready",
};

export async function advanceRun(owner: string, auditId: string, runId: string) {
  const audit = await getAudit(owner, auditId);
  if (!audit) return { http: 404, body: { message: "That audit is not here." } };
  if (audit.sample) return { http: 400, body: { message: "The sample audit is already saved." } };
  const runs = await listRuns(owner, auditId);
  const run = runs.find((item) => item.id === runId);
  if (!run) return { http: 404, body: { message: "That run is not here." } };
  if (run.status === "ready") return { http: 200, body: { status: run.status, error: null } };

  const step = run.status === "failed" ? run.resumeStatus : run.status;
  if (step !== "reading" && step !== "researching" && step !== "synthesizing") {
    return { http: 200, body: { status: "failed", error: run.error } };
  }
  const claimed = await claimRun(owner, auditId, runId, run.status, step);
  if (!claimed) {
    const again = (await listRuns(owner, auditId)).find((item) => item.id === runId);
    return { http: 409, body: { message: "This step is already running.", status: again?.status ?? step } };
  }

  try {
    if (!liveConfigured()) throw new Error("Tavily and OpenAI need to be connected before a live audit can run.");
    const current = (await listRuns(owner, auditId)).find((item) => item.id === runId);
    const evidence = current?.evidence ?? [];
    if (step === "reading") {
      const pages = await readStep(audit.brandUrl, audit.competitorUrls);
      await saveRun(owner, runId, NEXT.reading, pages, null, null);
      return { http: 200, body: { status: NEXT.reading, error: null } };
    }
    if (step === "researching") {
      const withWeb = await researchStep(audit.brandUrl, evidence);
      await saveRun(owner, runId, NEXT.researching, withWeb, null, null);
      return { http: 200, body: { status: NEXT.researching, error: null } };
    }
    const report = await writeStep(evidence);
    await saveRun(owner, runId, "ready", evidence, report.baseline, report.angles);
    return { http: 200, body: { status: "ready", error: null } };
  } catch (error) {
    const message = safeMessage(error);
    await failRun(owner, runId, message, step);
    return { http: 200, body: { status: "failed", error: message } };
  }
}

async function readStep(brandUrl: string, competitorUrls: string[]): Promise<Evidence[]> {
  const pages = await extractPages([brandUrl, ...competitorUrls]);
  const brand = matchPage(pages, brandUrl);
  if (!brand || !brand.content.trim()) throw new Error("Could not read the brand page.");
  const evidence: Evidence[] = [
    {
      id: "s1",
      kind: "site",
      url: brandUrl,
      title: titleFrom(brand.content, hostLabel(brandUrl)),
      excerpt: trimExcerpt(brand.content),
    },
  ];
  let count = 0;
  for (const competitor of competitorUrls) {
    const page = matchPage(pages, competitor);
    if (!page?.content.trim()) continue;
    count += 1;
    evidence.push({
      id: `c${count}`,
      kind: "competitor",
      url: competitor,
      title: titleFrom(page.content, hostLabel(competitor)),
      excerpt: trimExcerpt(page.content),
    });
  }
  return evidence;
}

async function researchStep(brandUrl: string, evidence: Evidence[]): Promise<Evidence[]> {
  const site = evidence.find((item) => item.kind === "site");
  if (!site) throw new Error("The brand page is missing. Retry the read.");
  const queries = searchQueries(hostLabel(brandUrl), `${site.title}. ${site.excerpt}`);
  const collected = [];
  let failures = 0;
  for (const query of queries) {
    try {
      collected.push(...(await searchWeb(query)));
    } catch {
      failures += 1;
    }
  }
  if (failures === queries.length) throw new Error("The web search did not respond.");
  const web = outsideResults(brandUrl, collected).map((item, index) => ({
    id: `w${index + 1}`,
    kind: "web" as const,
    url: item.url,
    title: item.title.trim().slice(0, 140) || hostLabel(item.url),
    excerpt: trimExcerpt(item.content),
  }));
  return [...evidence.filter((item) => item.kind !== "web"), ...web];
}

async function writeStep(evidence: Evidence[]) {
  if (!evidence.some((item) => item.kind === "site")) {
    throw new Error("The brand page is missing. Retry the read.");
  }
  let lastError = "The report did not cite the sources.";
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const raw = await writeReport(evidence, attempt === 0 ? undefined : lastError);
    const validated = validateReport(raw, evidence);
    if (validated.ok) return validated.report;
    lastError = validated.error;
  }
  throw new Error(lastError);
}

function matchPage(pages: { url: string; content: string }[], url: string) {
  const exact = pages.find((page) => sameLoose(page.url, url));
  if (exact) return exact;
  const host = hostLabel(url);
  return pages.find((page) => hostLabel(page.url) === host);
}

function sameLoose(a: string, b: string): boolean {
  if (sameSite(a, b) === false) return false;
  try {
    const left = new URL(a).pathname.replace(/\/$/, "");
    const right = new URL(b).pathname.replace(/\/$/, "");
    return left === right;
  } catch {
    return false;
  }
}

function safeMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : "The step failed.";
  if (/bearer|postgres:\/\/|database_url|api_key|secret/i.test(message)) return "The step failed.";
  return message.slice(0, 240);
}
