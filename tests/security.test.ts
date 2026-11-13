import assert from "node:assert/strict";
import { test } from "node:test";
import { safeNext } from "../src/lib/auth/safe-next";
import { isSameOrigin } from "../src/lib/auth/origin";
import { devFakeUser } from "../src/lib/auth/dev-user";
import { csvSafe } from "../src/lib/admin/csv";
import { parseRef } from "../src/lib/storage/refs";
import { toMinor, toSlug } from "../src/lib/admin/form";

const env = (vars: Record<string, string | undefined>, fn: () => void) => {
  const saved = { ...process.env };
  Object.assign(process.env, vars);
  for (const k of Object.keys(vars)) if (vars[k] === undefined) delete process.env[k];
  try { fn(); } finally { process.env = saved; }
};

test("safeNext blocks open redirects", () => {
  assert.equal(safeNext("/bn/library", "/"), "/bn/library");
  for (const bad of ["https://evil.com", "//evil.com", "/\\evil.com", "javascript:alert(1)", "/a\r\nb", ""]) assert.equal(safeNext(bad, "/x"), "/x");
});

test("DEV_FAKE_USER is ignored outside development or without sample mode", () => {
  env({ NODE_ENV: "production", USE_SAMPLE_DATA: "true", DEV_FAKE_USER: "admin" }, () => assert.equal(devFakeUser(), null));
  env({ NODE_ENV: "test", USE_SAMPLE_DATA: "true", DEV_FAKE_USER: "admin" }, () => assert.equal(devFakeUser(), null));
  env({ NODE_ENV: "development", USE_SAMPLE_DATA: undefined, DEV_FAKE_USER: "admin" }, () => assert.equal(devFakeUser(), null));
  env({ NODE_ENV: "development", USE_SAMPLE_DATA: "true", DEV_FAKE_USER: "root" }, () => assert.equal(devFakeUser(), null));
  env({ NODE_ENV: "development", USE_SAMPLE_DATA: "true", DEV_FAKE_USER: "customer" }, () => assert.equal(devFakeUser()?.role, "customer"));
});

test("isSameOrigin requires a matching Origin header", () => {
  const req = (h: Record<string, string>) => new Request("http://site.test/api/x", { method: "POST", headers: h });
  assert.equal(isSameOrigin(req({ host: "site.test", origin: "http://site.test" })), true);
  assert.equal(isSameOrigin(req({ host: "site.test", origin: "http://evil.test" })), false);
  assert.equal(isSameOrigin(req({ host: "site.test" })), false);
});

test("only db:<24 hex> references are accepted for stored files", () => {
  assert.equal(parseRef("db:0123456789abcdef01234567"), "0123456789abcdef01234567");
  for (const bad of ["public/covers/a.jpg", "db:../etc/passwd", "db:xyz", "db:0123456789abcdef0123456", "https://x.com/a.epub", "", "db:0123456789ABCDEF01234567"]) assert.equal(parseRef(bad), null);
});

test("CSV cells cannot start spreadsheet formulas", () => {
  assert.equal(csvSafe("=1+1"), "'=1+1");
  assert.equal(csvSafe("+cmd"), "'+cmd");
  assert.equal(csvSafe('a"b'), 'a"b');
});

test("money parsing: taka to poisha", () => {
  assert.equal(toMinor("249.50"), 24950);
  assert.equal(toMinor("1,200"), 120000);
  assert.equal(toMinor("0"), 0);
  for (const bad of ["", "-5", "1.234", "abc", "1e3"]) assert.equal(toMinor(bad), null);
  assert.equal(toSlug("My Book!"), "my-book");
});
