import assert from "node:assert/strict";
import { test } from "node:test";
import { validateReport } from "./report";
import { sampleEvidence, sampleReport } from "./sample";

test("accepts the sample report", () => {
  const result = validateReport(sampleReport(), sampleEvidence());
  assert.equal(result.ok, true);
});

test("rejects a report that cites an unknown source", () => {
  const evidence = sampleEvidence();
  const report = sampleReport();
  report.angles[0].evidenceIds = ["missing-source"];
  const result = validateReport(report, evidence);
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.error, /unknown source/);
});

test("rejects a gap that cites an unknown source", () => {
  const report = sampleReport();
  report.baseline.gaps[0].evidenceIds = ["w1", "nope"];
  const result = validateReport(report, sampleEvidence());
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.error, /unknown source/);
});
