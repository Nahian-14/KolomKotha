import assert from "node:assert/strict";
import { test } from "node:test";
import { Book } from "../src/models/book";
import { safeUrl } from "../src/lib/safe-url";
import { escapeRegex, parseBookQuery } from "../src/lib/validation/book-query";
import { contactSchema, fieldErrors, newsletterSchema } from "../src/lib/validation/forms";
import { formatCurrency } from "../src/lib/format";
import { t } from "../src/types/content";

const validBook = {
  slug: "my-book",
  title: { bn: "বই", en: "Book" },
  price: 25000,
};

test("book: effectivePrice follows discountPrice", async () => {
  const b = new Book({ ...validBook, discountPrice: 20000 });
  await b.validate();
  assert.equal(b.effectivePrice, 20000);
  const c = new Book(validBook);
  await c.validate();
  assert.equal(c.effectivePrice, 25000);
});

test("book: rejects discount >= price, fractional money and bad slugs", async () => {
  await assert.rejects(new Book({ ...validBook, discountPrice: 25000 }).validate());
  await assert.rejects(new Book({ ...validBook, price: 249.5 }).validate());
  await assert.rejects(new Book({ ...validBook, slug: "Bad Slug!" }).validate());
});

test("book: accepts Bengali slugs", async () => {
  await new Book({ ...validBook, slug: "আমার-বই" }).validate();
});

test("book query: bad input falls back to safe defaults", () => {
  const q = parseBookQuery({ sort: "hack", page: "-5", language: "fr", q: "x".repeat(500) });
  assert.equal(q.sort, "newest");
  assert.equal(q.page, 1);
  assert.equal(q.q, undefined);
});

test("book query: good input is kept", () => {
  const q = parseBookQuery({ q: " গল্প ", category: "novel", language: "bn", sort: "price_asc", page: "3" });
  assert.deepEqual(
    { q: q.q, category: q.category, language: q.language, sort: q.sort, page: q.page },
    { q: "গল্প", category: "novel", language: "bn", sort: "price_asc", page: 3 },
  );
});

test("regex escaping neutralises injection", () => {
  const re = new RegExp(escapeRegex("a.*(b|c)+$"));
  assert.ok(re.test("xa.*(b|c)+$y"));
  assert.ok(!re.test("aXXXb"));
});

test("safeUrl allows only http(s)", () => {
  assert.equal(safeUrl("https://example.com/a"), "https://example.com/a");
  assert.equal(safeUrl("javascript:alert(1)"), "");
  assert.equal(safeUrl("data:text/html,hi"), "");
  assert.equal(safeUrl("not a url"), "");
  assert.equal(safeUrl(""), "");
});

test("forms: newsletter and contact validation", () => {
  assert.equal(newsletterSchema.safeParse({ email: " A@B.com " }).data?.email, "a@b.com");
  const bad = newsletterSchema.safeParse({ email: "nope" });
  assert.ok(!bad.success && fieldErrors(bad.error).email === "invalidEmail");
  const empty = contactSchema.safeParse({ name: "", email: "a@b.com", message: "" });
  assert.ok(!empty.success);
  if (!empty.success) {
    const f = fieldErrors(empty.error);
    assert.equal(f.name, "required");
    assert.equal(f.message, "required");
  }
  assert.ok(!contactSchema.safeParse({ name: "a", email: "a@b.com", message: "x".repeat(5001) }).success);
});

test("money is formatted from integer minor units", () => {
  assert.match(formatCurrency(24900, "en"), /249/);
  assert.match(formatCurrency(24950, "en"), /249\.50/);
  assert.match(formatCurrency(24900, "bn"), /২৪৯/);
});

test("t() falls back to the other language when empty", () => {
  assert.equal(t({ bn: "", en: "Hello" }, "bn"), "Hello");
  assert.equal(t({ bn: "হ্যালো", en: "Hello" }, "bn"), "হ্যালো");
  assert.equal(t(undefined, "en"), "");
});
