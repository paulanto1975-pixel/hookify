export type EvidenceKind = "site" | "competitor" | "web";

export type Evidence = {
  id: string;
  kind: EvidenceKind;
  url: string;
  title: string;
  excerpt: string;
};

export type Tactic = { name: string; detail: string; evidenceId: string };
export type CurrentHook = { text: string; evidenceId: string };
export type Gap = { text: string; evidenceIds: string[] };

export type Voice = {
  summary: string;
  traits: string[];
  evidenceIds: string[];
};

export type Baseline = {
  product: string;
  audience: string;
  offer: string;
  tactics: Tactic[];
  voice: Voice;
  currentHooks: CurrentHook[];
  gaps: Gap[];
};

export type Angle = {
  name: string;
  insight: string;
  evidenceIds: string[];
  hooks: string[];
  useOn: "hero" | "ad" | "email subject" | "product page";
  differs: string;
};

export type Report = {
  baseline: Baseline;
  angles: Angle[];
};

export type Validation = { ok: true; report: Report } | { ok: false; error: string };

const USE_ON = new Map<string, Angle["useOn"]>([
  ["hero", "hero"],
  ["ad", "ad"],
  ["email subject", "email subject"],
  ["email", "email subject"],
  ["product page", "product page"],
  ["pdp", "product page"],
]);

export function validateReport(input: unknown, evidence: Evidence[]): Validation {
  const known = new Set(evidence.map((item) => item.id));
  if (!isRecord(input)) return fail("The report was not an object.");
  if (!isRecord(input.baseline)) return fail("The baseline was missing.");
  const baseline = input.baseline;
  const product = text(baseline.product, 500, "product");
  if (typeof product !== "string") return product;
  const audience = text(baseline.audience, 400, "audience");
  if (typeof audience !== "string") return audience;
  const offer = text(baseline.offer, 300, "offer");
  if (typeof offer !== "string") return offer;
  const tactics = tacticsOf(baseline.tactics, known);
  if (!Array.isArray(tactics)) return tactics;
  const voice = voiceOf(baseline.voice, known);
  if (!isVoice(voice)) return voice;
  const currentHooks = hooksOf(baseline.currentHooks, known);
  if (!Array.isArray(currentHooks)) return currentHooks;
  const gaps = gapsOf(baseline.gaps, known);
  if (!Array.isArray(gaps)) return gaps;
  const angles = anglesOf(input.angles, known);
  if (!Array.isArray(angles)) return angles;
  return {
    ok: true,
    report: {
      baseline: { product, audience, offer, tactics, voice, currentHooks, gaps },
      angles,
    },
  };
}

function tacticsOf(value: unknown, known: Set<string>): Tactic[] | Validation {
  if (!Array.isArray(value) || value.length > 8) return fail("Tactics were not a short list.");
  const tactics: Tactic[] = [];
  for (const [index, item] of value.entries()) {
    if (!isRecord(item)) return fail(`Tactic ${index + 1} was incomplete.`);
    const name = text(item.name, 60, `tactic ${index + 1}`);
    if (typeof name !== "string") return name;
    const detail = text(item.detail, 320, `tactic ${index + 1}`);
    if (typeof detail !== "string") return detail;
    const evidenceId = cite(item.evidenceId, known, `Tactic ${index + 1}`);
    if (typeof evidenceId !== "string") return evidenceId;
    tactics.push({ name, detail, evidenceId });
  }
  return tactics;
}

function voiceOf(value: unknown, known: Set<string>): Voice | Validation {
  if (!isRecord(value)) return fail("Voice was missing.");
  const summary = text(value.summary, 500, "voice");
  if (typeof summary !== "string") return summary;
  if (!Array.isArray(value.traits) || value.traits.length < 1 || value.traits.length > 6) {
    return fail("Voice needs a few traits.");
  }
  const traits: string[] = [];
  for (const trait of value.traits) {
    const clean = text(trait, 40, "voice trait");
    if (typeof clean !== "string") return clean;
    traits.push(clean);
  }
  const evidenceIds = citeList(value.evidenceIds, known, "Voice", 1);
  if (!Array.isArray(evidenceIds)) return evidenceIds;
  return { summary, traits, evidenceIds };
}

function hooksOf(value: unknown, known: Set<string>): CurrentHook[] | Validation {
  if (!Array.isArray(value) || value.length < 1 || value.length > 8) {
    return fail("Current hooks need at least one line from the site.");
  }
  const hooks: CurrentHook[] = [];
  for (const [index, item] of value.entries()) {
    if (!isRecord(item)) return fail(`Current hook ${index + 1} was incomplete.`);
    const line = text(item.text, 200, `current hook ${index + 1}`);
    if (typeof line !== "string") return line;
    const evidenceId = cite(item.evidenceId, known, `Current hook ${index + 1}`);
    if (typeof evidenceId !== "string") return evidenceId;
    hooks.push({ text: line, evidenceId });
  }
  return hooks;
}

function gapsOf(value: unknown, known: Set<string>): Gap[] | Validation {
  if (!Array.isArray(value) || value.length > 6) return fail("Gaps were not a short list.");
  const gaps: Gap[] = [];
  for (const [index, item] of value.entries()) {
    if (!isRecord(item)) return fail(`Gap ${index + 1} was incomplete.`);
    const line = text(item.text, 360, `gap ${index + 1}`);
    if (typeof line !== "string") return line;
    const evidenceIds = citeList(item.evidenceIds, known, `Gap ${index + 1}`, 1);
    if (!Array.isArray(evidenceIds)) return evidenceIds;
    gaps.push({ text: line, evidenceIds });
  }
  return gaps;
}

function anglesOf(value: unknown, known: Set<string>): Angle[] | Validation {
  if (!Array.isArray(value) || value.length > 6) return fail("Use at most six angles.");
  const angles: Angle[] = [];
  for (const [index, item] of value.entries()) {
    if (!isRecord(item)) return fail(`Angle ${index + 1} was incomplete.`);
    const name = text(item.name, 70, `angle ${index + 1}`);
    if (typeof name !== "string") return name;
    const insight = text(item.insight, 420, `angle ${index + 1} insight`);
    if (typeof insight !== "string") return insight;
    const differs = text(item.differs, 360, `angle ${index + 1} contrast`);
    if (typeof differs !== "string") return differs;
    const useOn = USE_ON.get(typeof item.useOn === "string" ? item.useOn.trim().toLowerCase() : "");
    if (!useOn) return fail(`Angle ${index + 1} needs a place to use it.`);
    const evidenceIds = citeList(item.evidenceIds, known, `Angle ${index + 1}`, 1);
    if (!Array.isArray(evidenceIds)) return evidenceIds;
    if (!Array.isArray(item.hooks) || item.hooks.length < 3 || item.hooks.length > 5) {
      return fail(`Angle ${index + 1} needs three to five hooks.`);
    }
    const hooks: string[] = [];
    for (const hook of item.hooks) {
      const line = text(hook, 200, `angle ${index + 1} hook`);
      if (typeof line !== "string") return line;
      hooks.push(line);
    }
    angles.push({ name, insight, evidenceIds, hooks, useOn, differs });
  }
  return angles;
}

function cite(value: unknown, known: Set<string>, label: string): string | Validation {
  if (typeof value !== "string" || !known.has(value)) return fail(`${label} cites an unknown source.`);
  return value;
}

function citeList(value: unknown, known: Set<string>, label: string, min: number): string[] | Validation {
  if (!Array.isArray(value)) return fail(`${label} cites an unknown source.`);
  const ids: string[] = [];
  for (const item of value) {
    if (typeof item !== "string" || !known.has(item)) return fail(`${label} cites an unknown source.`);
    if (!ids.includes(item)) ids.push(item);
  }
  if (ids.length < min) return fail(`${label} cites an unknown source.`);
  return ids;
}

function text(value: unknown, max: number, label: string): string | Validation {
  if (typeof value !== "string") return fail(`The ${label} was missing.`);
  const trimmed = value.trim();
  if (trimmed === "" || trimmed.length > max) return fail(`The ${label} was the wrong length.`);
  return trimmed;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isVoice(value: Voice | Validation): value is Voice {
  return !("ok" in value);
}

function fail(error: string): Validation {
  return { ok: false, error };
}
