import "server-only";

import { createHash } from "node:crypto";
import { sql } from "./db";
import { liveConfigured } from "./keys";
import { LIVE_SETUP_MESSAGE } from "./copy";
import type { Angle, Baseline, Evidence } from "./report";
import { SAMPLE_BRAND_URL, SAMPLE_COMPETITORS, sampleEvidence, sampleReport } from "./sample";

export type RunStatus = "reading" | "researching" | "synthesizing" | "ready" | "failed";

export type AuditRecord = {
  id: string;
  brandUrl: string;
  competitorUrls: string[];
  createdAt: string;
  sample: boolean;
};

export type RunRecord = {
  id: string;
  status: RunStatus;
  error: string | null;
  resumeStatus: "reading" | "researching" | "synthesizing" | null;
  baseline: Baseline | null;
  angles: Angle[] | null;
  evidence: Evidence[];
  sample: boolean;
  createdAt: string;
  finishedAt: string | null;
};

export type AuditListItem = {
  id: string;
  brandUrl: string;
  status: RunStatus;
  error: string | null;
  sample: boolean;
  createdAt: string;
};

type AuditRow = {
  id: string;
  brand_url: string;
  competitor_urls: unknown;
  created_at: unknown;
};

type RunRow = {
  id: string;
  status: string;
  error: string | null;
  resume_status: string | null;
  baseline: unknown;
  angles: unknown;
  evidence: unknown;
  sample: boolean | number;
  created_at: unknown;
  finished_at: unknown;
};

type ListRow = {
  id: string;
  brand_url: string;
  status: string;
  error: string | null;
  sample: boolean | number;
  created_at: unknown;
};

export function sampleAuditId(owner: string): string {
  return `sample-${createHash("sha256").update(owner).digest("hex").slice(0, 20)}`;
}

function sampleRunId(owner: string): string {
  return `${sampleAuditId(owner)}-run`;
}

export async function ensureSample(owner: string): Promise<void> {
  const id = sampleAuditId(owner);
  const evidence = sampleEvidence();
  const report = sampleReport();
  await sql(
    `insert into audits (id, owner_sub, brand_url, competitor_urls)
     values ($1, $2, $3, $4::jsonb)
     on conflict (id) do nothing`,
    [id, owner, SAMPLE_BRAND_URL, JSON.stringify(SAMPLE_COMPETITORS)],
  );
  await sql(
    `insert into audit_runs (
       id, audit_id, owner_sub, status, baseline, angles, evidence, sample, finished_at
     )
     values ($1, $2, $3, 'ready', $4::jsonb, $5::jsonb, $6::jsonb, true, now())
     on conflict (id) do nothing`,
    [
      sampleRunId(owner),
      id,
      owner,
      JSON.stringify(report.baseline),
      JSON.stringify(report.angles),
      JSON.stringify(evidence),
    ],
  );
}

export async function listAudits(owner: string): Promise<AuditListItem[]> {
  await ensureSample(owner);
  const rows = await sql<ListRow>(
    `select a.id, a.brand_url, r.status, r.error, r.sample, a.created_at
     from audits a
     join audit_runs r
       on r.id = (
         select id from audit_runs
         where audit_id = a.id and owner_sub = a.owner_sub
         order by created_at desc, id desc
         limit 1
       )
     where a.owner_sub = $1
     order by a.created_at desc`,
    [owner],
  );
  const items = rows.map((row) => ({
    id: row.id,
    brandUrl: row.brand_url,
    status: asStatus(row.status),
    error: row.error,
    sample: Boolean(row.sample),
    createdAt: asTime(row.created_at),
  }));
  const live = items.filter((item) => !item.sample);
  return live.length > 0 ? live : items.filter((item) => item.sample);
}

export async function getAudit(owner: string, id: string): Promise<AuditRecord | null> {
  await ensureSample(owner);
  const rows = await sql<AuditRow>(
    `select id, brand_url, competitor_urls, created_at from audits where id = $1 and owner_sub = $2`,
    [id, owner],
  );
  const row = rows[0];
  if (!row) return null;
  return {
    id: row.id,
    brandUrl: row.brand_url,
    competitorUrls: stringList(row.competitor_urls),
    createdAt: asTime(row.created_at),
    sample: row.id.startsWith("sample-"),
  };
}

export async function listRuns(owner: string, auditId: string): Promise<RunRecord[]> {
  const rows = await sql<RunRow>(
    `select id, status, error, resume_status, baseline, angles, evidence, sample, created_at, finished_at
     from audit_runs
     where audit_id = $1 and owner_sub = $2
     order by created_at desc, id desc`,
    [auditId, owner],
  );
  return rows.map(mapRun);
}

export async function createAudit(
  owner: string,
  brandUrl: string,
  competitorUrls: string[],
): Promise<{ ok: true; id: string; runId: string } | { ok: false; status: number; message: string }> {
  if (!liveConfigured()) return { ok: false, status: 400, message: LIVE_SETUP_MESSAGE };
  const recent = await recentRunCount(owner);
  if (recent >= 8) {
    return { ok: false, status: 429, message: "You can start 8 runs an hour. Try again later." };
  }
  const id = crypto.randomUUID();
  const runId = crypto.randomUUID();
  await sql(
    `with created as (
       insert into audits (id, owner_sub, brand_url, competitor_urls)
       values ($1, $2, $3, $4::jsonb)
       returning id
     )
     insert into audit_runs (id, audit_id, owner_sub, status, evidence, sample)
     select $5, created.id, $2, 'reading', '[]'::jsonb, false from created`,
    [id, owner, brandUrl, JSON.stringify(competitorUrls), runId],
  );
  return { ok: true, id, runId };
}

export async function createRun(
  owner: string,
  auditId: string,
): Promise<{ ok: true; runId: string } | { ok: false; status: number; message: string }> {
  const audit = await getAudit(owner, auditId);
  if (!audit) return { ok: false, status: 404, message: "That audit is not here." };
  if (audit.sample) {
    return {
      ok: false,
      status: 400,
      message: "The sample is stored data. Start a new audit to read a live site.",
    };
  }
  if (!liveConfigured()) return { ok: false, status: 400, message: LIVE_SETUP_MESSAGE };
  const runs = await listRuns(owner, auditId);
  const latest = runs[0];
  if (latest && latest.status !== "ready" && latest.status !== "failed") {
    return { ok: false, status: 409, message: "This audit is already running." };
  }
  const recent = await recentRunCount(owner);
  if (recent >= 8) {
    return { ok: false, status: 429, message: "You can start 8 runs an hour. Try again later." };
  }
  const runId = crypto.randomUUID();
  await sql(
    `insert into audit_runs (id, audit_id, owner_sub, status, evidence, sample)
     values ($1, $2, $3, 'reading', '[]'::jsonb, false)`,
    [runId, auditId, owner],
  );
  return { ok: true, runId };
}

export async function claimRun(
  owner: string,
  auditId: string,
  runId: string,
  fromStatus: RunStatus,
  toStatus: RunStatus,
): Promise<boolean> {
  const rows = await sql<{ id: string }>(
    `update audit_runs
     set claimed_at = now(), status = $4, error = null
     where id = $1 and audit_id = $5 and owner_sub = $2 and status = $3
       and (claimed_at is null or claimed_at < now() - interval '90 seconds')
     returning id`,
    [runId, owner, fromStatus, toStatus, auditId],
  );
  return rows.length > 0;
}

export async function saveRun(
  owner: string,
  runId: string,
  status: RunStatus,
  evidence: Evidence[],
  baseline: Baseline | null,
  angles: Angle[] | null,
): Promise<void> {
  await sql(
    `update audit_runs
     set status = $3,
         evidence = $4::jsonb,
         baseline = coalesce($5::jsonb, baseline),
         angles = coalesce($6::jsonb, angles),
         error = null,
         claimed_at = null,
         resume_status = null,
         finished_at = case when $3 = 'ready' then now() else finished_at end
     where id = $1 and owner_sub = $2`,
    [
      runId,
      owner,
      status,
      JSON.stringify(evidence),
      baseline ? JSON.stringify(baseline) : null,
      angles ? JSON.stringify(angles) : null,
    ],
  );
}

export async function failRun(
  owner: string,
  runId: string,
  message: string,
  resumeStatus: "reading" | "researching" | "synthesizing",
): Promise<void> {
  await sql(
    `update audit_runs
     set status = 'failed', error = $3, resume_status = $4, claimed_at = null
     where id = $1 and owner_sub = $2`,
    [runId, owner, message.slice(0, 240), resumeStatus],
  );
}

async function recentRunCount(owner: string): Promise<number> {
  const rows = await sql<{ n: number | string }>(
    `select count(*)::int as n from audit_runs
     where owner_sub = $1 and sample = false and created_at > now() - interval '1 hour'`,
    [owner],
  );
  return Number(rows[0]?.n ?? 0);
}

function mapRun(row: RunRow): RunRecord {
  return {
    id: row.id,
    status: asStatus(row.status),
    error: row.error,
    resumeStatus: asResume(row.resume_status),
    baseline: jsonValue<Baseline | null>(row.baseline, null),
    angles: jsonValue<Angle[] | null>(row.angles, null),
    evidence: evidenceList(row.evidence),
    sample: Boolean(row.sample),
    createdAt: asTime(row.created_at),
    finishedAt: row.finished_at == null ? null : asTime(row.finished_at),
  };
}

function asResume(value: string | null): "reading" | "researching" | "synthesizing" | null {
  if (value === "reading" || value === "researching" || value === "synthesizing") return value;
  return null;
}

function asStatus(value: string): RunStatus {
  if (
    value === "reading" ||
    value === "researching" ||
    value === "synthesizing" ||
    value === "ready" ||
    value === "failed"
  ) {
    return value;
  }
  return "failed";
}

function asTime(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string") return value;
  return "";
}

function jsonValue<T>(value: unknown, fallback: T): T {
  if (value == null) return fallback;
  if (typeof value === "string") {
    try {
      return JSON.parse(value) as T;
    } catch {
      return fallback;
    }
  }
  return value as T;
}

function stringList(value: unknown): string[] {
  const parsed = jsonValue<unknown>(value, []);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((item): item is string => typeof item === "string");
}

function evidenceList(value: unknown): Evidence[] {
  const parsed = jsonValue<unknown>(value, []);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter(
    (item): item is Evidence =>
      typeof item === "object" &&
      item !== null &&
      typeof (item as Evidence).id === "string" &&
      typeof (item as Evidence).excerpt === "string",
  );
}
