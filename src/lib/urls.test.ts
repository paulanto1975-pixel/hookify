import assert from "node:assert/strict";
import { test } from "node:test";
import { checkPublicHttpsUrl, outsideResults, sameSite } from "./urls";

test("accepts a public https url and drops the hash", () => {
  const result = checkPublicHttpsUrl("https://example.com/path?q=1#frag");
  assert.equal(result.ok, true);
  if (result.ok) assert.equal(result.url, "https://example.com/path?q=1");
});

test("rejects http, credentials, localhost, and private addresses", () => {
  const rejected = [
    "http://example.com",
    "https://user:pass@example.com/path",
    "https://localhost/admin",
    "https://127.0.0.1/",
    "https://10.1.2.3/secret",
    "https://192.168.1.20/",
    "https://172.16.0.4/",
    "https://169.254.169.254/",
    "https://100.64.0.5/",
    "https://[::1]/",
    "https://printer.local/",
    "https://2130706433/",
    "not a url",
  ];
  for (const input of rejected) {
    const result = checkPublicHttpsUrl(input);
    assert.equal(result.ok, false, input);
  }
});

test("treats www as the same site and keeps outside https results", () => {
  assert.equal(sameSite("https://www.northline.example/a", "https://northline.example/b"), true);
  const kept = outsideResults("https://northline.example/", [
    { url: "https://northline.example/journal", title: "Own", content: "skip" },
    { url: "http://reviews.example/post", title: "Insecure", content: "skip" },
    { url: "https://127.0.0.1/hidden", title: "Private", content: "skip" },
    { url: "https://reviews.example/post", title: "Reviews", content: "chips" },
    { url: "https://reviews.example/post", title: "Duplicate", content: "again" },
  ]);
  assert.deepEqual(
    kept.map((item) => item.url),
    ["https://reviews.example/post"],
  );
});
