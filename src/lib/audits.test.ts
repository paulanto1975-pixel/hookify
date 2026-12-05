import assert from "node:assert/strict";
import { test } from "node:test";
import { createAudit, createRun, getAudit, listAudits, sampleAuditId } from "./audits";

const ownerA = "production:user:a";
const ownerB = "production:user:b";

test("keeps one viewer's audits away from another", async () => {
  delete process.env.TAVILY_API_KEY;
  delete process.env.OPENAI_API_KEY;
  const listed = await listAudits(ownerA);
  assert.equal(listed.length, 1);
  assert.equal(listed[0]?.sample, true);
  assert.equal(listed[0]?.id, sampleAuditId(ownerA));

  const hidden = await getAudit(ownerB, sampleAuditId(ownerA));
  assert.equal(hidden, null);
  const own = await getAudit(ownerA, sampleAuditId(ownerA));
  assert.equal(own?.brandUrl, "https://northline.example/");
});

test("refuses a live audit until both services are connected", async () => {
  delete process.env.TAVILY_API_KEY;
  delete process.env.OPENAI_API_KEY;
  const result = await createAudit(ownerA, "https://example.com/", []);
  assert.equal(result.ok, false);
});

test("stops a viewer after eight runs in an hour", async () => {
  process.env.TAVILY_API_KEY = "test-not-a-real-key";
  process.env.OPENAI_API_KEY = "test-not-a-real-key";
  const owner = "production:user:capped";
  for (let index = 0; index < 8; index += 1) {
    const created = await createAudit(owner, `https://shop-${index}.example/`, []);
    assert.equal(created.ok, true);
  }
  const blocked = await createAudit(owner, "https://shop-extra.example/", []);
  assert.equal(blocked.ok, false);
  if (!blocked.ok) assert.equal(blocked.status, 429);
  delete process.env.TAVILY_API_KEY;
  delete process.env.OPENAI_API_KEY;
});

test("does not start a live run from the sample", async () => {
  process.env.TAVILY_API_KEY = "test-not-a-real-key";
  process.env.OPENAI_API_KEY = "test-not-a-real-key";
  const result = await createRun(ownerA, sampleAuditId(ownerA));
  assert.equal(result.ok, false);
  delete process.env.TAVILY_API_KEY;
  delete process.env.OPENAI_API_KEY;
});
