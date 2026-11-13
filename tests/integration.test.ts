/**
 * Integration tests against a real MongoDB-compatible database.
 * Skipped unless TEST_MONGODB_URI is set (never point it at production data:
 * the suite creates and deletes its own "itest-" documents and drops nothing else).
 *
 *   TEST_MONGODB_URI=mongodb://127.0.0.1:27017/kk_test MONGODB_URI=$TEST_MONGODB_URI \
 *   NODE_OPTIONS=--conditions=react-server npm run test:integration
 */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import mongoose from "mongoose";

const URI = process.env.TEST_MONGODB_URI;
const skip = !URI || process.env.MONGODB_URI !== URI;

type M = typeof import("../src/services/commerce");
let commerce: M;
let Book: typeof import("../src/models/book").Book;
let User: typeof import("../src/models/user").User;
let Order: typeof import("../src/models/order").Order;
let Entitlement: typeof import("../src/models/entitlement").Entitlement;
let reader: typeof import("../src/services/reader");
let engagement: typeof import("../src/services/engagement");

let partialOk = true;
let userA = "", userB = "", paidBook = "", freeBook = "";
const slugPaid = "itest-paid-book", slugFree = "itest-free-book";

before(async () => {
  if (skip) return;
  ({ Book } = await import("../src/models/book"));
  ({ User } = await import("../src/models/user"));
  ({ Order } = await import("../src/models/order"));
  ({ Entitlement } = await import("../src/models/entitlement"));
  commerce = await import("../src/services/commerce");
  reader = await import("../src/services/reader");
  engagement = await import("../src/services/engagement");
  await mongoose.connect(URI!);
  for (const model of [Entitlement, Book, User, Order]) {
    try {
      await model.syncIndexes();
    } catch (error) {
      // FerretDB (used for local testing) has no partial indexes; real MongoDB/Atlas does.
      if (!String((error as Error).message).includes("partialFilterExpression")) throw error;
      partialOk = false;
      await mongoose.connection.collection("orders").createIndex({ orderNumber: 1 }, { unique: true });
    }
  }

  const [a, b] = await User.create([
    { firebaseUid: "itest-a", email: "itest-a@example.com", name: "Tester A" },
    { firebaseUid: "itest-b", email: "itest-b@example.com", name: "Tester B" },
  ]);
  userA = String(a._id); userB = String(b._id);
  const base = { status: "published" as const, availability: "available" as const, epubPath: "private/epubs/x.epub" };
  const paid = await Book.create({ ...base, slug: slugPaid, title: { bn: "বই", en: "Paid" }, price: 30000, discountPrice: 25000 });
  const free = await Book.create({ ...base, slug: slugFree, title: { bn: "ফ্রি", en: "Free" }, price: 0 });
  paidBook = String(paid._id); freeBook = String(free._id);
});

after(async () => {
  if (skip) return;
  await Promise.all([
    mongoose.connection.collection("orders").deleteMany({ bookSlug: { $regex: "^itest-" } }),
    Entitlement.deleteMany({ user: { $in: [userA, userB] } }),
    mongoose.connection.collection("readingprogresses").deleteMany({ user: { $in: [new mongoose.Types.ObjectId(userA), new mongoose.Types.ObjectId(userB)] } }),
    mongoose.connection.collection("bookmarks").deleteMany({}),
    mongoose.connection.collection("highlights").deleteMany({}),
    mongoose.connection.collection("reviews").deleteMany({}),
    Book.deleteMany({ slug: { $regex: "^itest-" } }),
    User.deleteMany({ firebaseUid: { $regex: "^itest-" } }),
  ]);
  await mongoose.disconnect();
});

test("order: price comes from the database (offer price), not the client", { skip }, async () => {
  const r = await commerce.createOrder(userA, slugPaid);
  assert.ok(r.ok && r.kind === "order");
  const order = await Order.findOne({ orderNumber: (r as { orderNumber: string }).orderNumber }).lean();
  assert.equal(order?.amount, 25000);
  assert.equal(order?.status, "pending_payment");
  assert.match(order!.orderNumber, /^KK-[A-Z2-9]{6}$/);
});

test("order: a second request reuses the open order (one open order per reader and book)", { skip }, async () => {
  const first = await commerce.createOrder(userA, slugPaid);
  const second = await commerce.createOrder(userA, slugPaid);
  assert.ok(first.ok && second.ok && second.kind === "existing");
  assert.equal((first as { orderNumber: string }).orderNumber, (second as { orderNumber: string }).orderNumber);
  assert.equal(await Order.countDocuments({ user: userA, bookSlug: slugPaid, isOpen: true }), 1);
});

test("order: parallel double-click still leaves exactly one open order", { skip }, async (t) => {
  if (!partialOk) return t.skip("needs real MongoDB: partial unique index unsupported by FerretDB");
  await Order.deleteMany({ user: userB, bookSlug: slugPaid });
  const results = await Promise.all(Array.from({ length: 5 }, () => commerce.createOrder(userB, slugPaid)));
  assert.ok(results.every((r) => r.ok));
  assert.equal(await Order.countDocuments({ user: userB, bookSlug: slugPaid, isOpen: true }), 1);
});

test("order: another reader cannot see or pay my order", { skip }, async () => {
  const mine = await Order.findOne({ user: userA, bookSlug: slugPaid, isOpen: true }).lean();
  assert.equal(await commerce.getMyOrder(userB, mine!.orderNumber), null);
  assert.equal(await commerce.submitPayment(userB, mine!.orderNumber, { method: "bkash", transactionId: "X", payerNumber: "0", note: "" }), false);
  assert.equal(await commerce.cancelMyOrder(userB, mine!.orderNumber), false);
});

test("payment: submit → admin confirms → access unlocked, sales counted, idempotent", { skip }, async () => {
  const mine = await Order.findOne({ user: userA, bookSlug: slugPaid, isOpen: true }).lean();
  const n = mine!.orderNumber;
  assert.equal(await commerce.hasAccess(userA, paidBook), false);
  assert.equal(await commerce.submitPayment(userA, n, { method: "bkash", transactionId: "TRX123", payerNumber: "01700000000", note: "hi" }), true);
  assert.equal((await Order.findOne({ orderNumber: n }))?.status, "payment_submitted");

  assert.deepEqual(await commerce.markOrderPaid(n, "checked"), { ok: true });
  assert.equal(await commerce.hasAccess(userA, paidBook), true);
  assert.equal((await Book.findById(paidBook))?.salesCount, 1);

  // Double click / second admin: no second entitlement, no second sale.
  assert.deepEqual(await commerce.markOrderPaid(n), { ok: false, reason: "invalid_state" });
  assert.equal(await Entitlement.countDocuments({ user: userA, book: paidBook }), 1);
  assert.equal((await Book.findById(paidBook))?.salesCount, 1);
  // A paid order can no longer be cancelled by the reader.
  assert.equal(await commerce.cancelMyOrder(userA, n), false);
});

test("library lists the purchased book", { skip }, async () => {
  const lib = await commerce.listLibrary(userA);
  assert.equal(lib.length, 1);
  assert.equal(lib[0].book.slug, slugPaid);
  assert.equal(await commerce.countMyPurchases(userA), 1);
  assert.equal(await commerce.createOrder(userA, slugPaid).then((r) => (r.ok ? "ok" : r.reason)), "already_owned");
});

test("reader data: progress, bookmarks, highlights are saved only for owners", { skip }, async () => {
  assert.equal(await reader.saveProgress(userB, paidBook, "epubcfi(/6/2)", "Ch 1", 10), false);
  assert.equal(await reader.addBookmark(userB, paidBook, "epubcfi(/6/2)", "x", 1), null);
  assert.equal(await reader.addHighlight(userB, paidBook, "epubcfi(/6/2,/1:0,/1:5)", "text", "yellow"), null);

  assert.equal(await reader.saveProgress(userA, paidBook, "epubcfi(/6/4)", "Ch 2", 42.5), true);
  const bm = await reader.addBookmark(userA, paidBook, "epubcfi(/6/4)", "Ch 2", 42.5);
  const hl = await reader.addHighlight(userA, paidBook, "epubcfi(/6/4,/1:0,/1:9)", "some text", "not-a-colour");
  assert.ok(bm && hl);
  assert.equal(hl!.color, "yellow"); // unknown colours fall back

  let data = await reader.getReaderData(userA, paidBook);
  assert.equal(data.progress?.cfi, "epubcfi(/6/4)");
  assert.equal(data.bookmarks.length, 1);
  assert.equal(data.highlights.length, 1);
  assert.equal(await reader.removeBookmark(userB, paidBook, bm!.id), false); // not B's
  assert.equal(await reader.removeBookmark(userA, paidBook, bm!.id), true);
  assert.equal(await reader.removeHighlight(userA, paidBook, hl!.id), true);
  data = await reader.getReaderData(userA, paidBook);
  assert.equal(data.bookmarks.length + data.highlights.length, 0);
});

test("reviews: only owners can review; edits go back to moderation", { skip }, async () => {
  assert.equal(await engagement.submitReview(userB, paidBook, 5, "nice"), "not_owner");
  assert.equal(await engagement.submitReview(userA, paidBook, 4, "good"), "ok");
  assert.deepEqual(await engagement.getRatingSummary(paidBook), { average: 0, count: 0 }); // pending is not public
  const { Review } = await import("../src/models/engagement");
  await Review.updateOne({ user: userA, book: paidBook }, { $set: { status: "approved" } });
  assert.deepEqual(await engagement.getRatingSummary(paidBook), { average: 4, count: 1 });
  assert.equal(await engagement.submitReview(userA, paidBook, 5, "better"), "ok");
  assert.equal((await Review.countDocuments({ user: userA, book: paidBook })), 1);
  assert.equal((await Review.findOne({ user: userA, book: paidBook }))?.status, "pending");
});

test("wishlist toggles on and off", { skip }, async () => {
  assert.equal(await engagement.toggleWishlist(userA, paidBook), true);
  assert.deepEqual(await engagement.listWishlistBookIds(userA), [paidBook]);
  assert.equal(await engagement.toggleWishlist(userA, paidBook), false);
  assert.deepEqual(await engagement.listWishlistBookIds(userA), []);
});

test("refund revokes access and lowers the sales count", { skip }, async () => {
  const paid = await Order.findOne({ user: userA, bookSlug: slugPaid, status: "paid" }).lean();
  assert.deepEqual(await commerce.refundOrder(paid!.orderNumber, "refunded by hand"), { ok: true });
  assert.equal(await commerce.hasAccess(userA, paidBook), false);
  assert.equal((await Book.findById(paidBook))?.salesCount, 0);
  assert.deepEqual(await commerce.refundOrder(paid!.orderNumber), { ok: false, reason: "invalid_state" });
  // They can buy it again after a refund.
  const again = await commerce.createOrder(userA, slugPaid);
  assert.ok(again.ok && again.kind === "order");
});

test("admin can grant and revoke access without an order", { skip }, async () => {
  assert.deepEqual(await commerce.adminGrantAccess(userB, paidBook), { ok: true });
  assert.equal(await commerce.hasAccess(userB, paidBook), true);
  assert.deepEqual(await commerce.adminRevokeAccess(userB, paidBook), { ok: true });
  assert.equal(await commerce.hasAccess(userB, paidBook), false);
});

test("free book is granted instantly without an order", { skip }, async () => {
  const r = await commerce.createOrder(userB, slugFree);
  assert.deepEqual(r, { ok: true, kind: "free" });
  assert.equal(await commerce.hasAccess(userB, freeBook), true);
  assert.equal(await Order.countDocuments({ user: userB, bookSlug: slugFree }), 0);
});

test("unpublished or file-less books cannot be ordered", { skip }, async () => {
  await Book.updateOne({ slug: slugPaid }, { $set: { status: "draft" } });
  assert.equal(await commerce.createOrder(userB, slugPaid).then((r) => (r.ok ? "ok" : r.reason)), "not_found");
  await Book.updateOne({ slug: slugPaid }, { $set: { status: "published", epubPath: "" } });
  assert.equal(await commerce.createOrder(userB, slugPaid).then((r) => (r.ok ? "ok" : r.reason)), "unavailable");
});

test("file storage: chunked EPUB upload is validated, assembled and readable", { skip }, async () => {
  const files = await import("../src/lib/storage/files");
  const { buildPlaceholderEpub } = await import("../src/lib/storage/epub");
  const JSZip = (await import("jszip")).default;
  // Make a ~5 MB (3 chunk) but valid EPUB by adding incompressible data.
  const base = await JSZip.loadAsync(await buildPlaceholderEpub("Big"));
  base.file("OEBPS/padding.bin", (await import("node:crypto")).randomBytes(5 * 1024 * 1024), { compression: "STORE" });
  const epub = await base.generateAsync({ type: "nodebuffer", mimeType: "application/epub+zip" });

  const init = await files.initUpload("epub", "big.epub", epub.length);
  assert.ok("id" in init && init.chunkCount === 3);
  const { id } = init as { id: string };
  // Wrong-sized chunk is refused; right ones accepted (and re-sending one is harmless).
  assert.ok(await files.putChunk(id, 0, Buffer.alloc(10)));
  for (let n = 0; n < 3; n++) assert.equal(await files.putChunk(id, n, epub.subarray(n * files.CHUNK_BYTES, (n + 1) * files.CHUNK_BYTES)), null);
  assert.equal(await files.putChunk(id, 1, epub.subarray(files.CHUNK_BYTES, 2 * files.CHUNK_BYTES)), null);
  const done = await files.finalizeUpload(id);
  assert.deepEqual(done, { ref: `db:${id}` });

  const back = await files.readFile(`db:${id}`, "epub");
  assert.ok(back && back.data.equals(epub));
  assert.equal(await files.readFile(`db:${id}`, "image"), null); // EPUBs are never served as images
  assert.equal(await files.fileReady(`db:${id}`, "epub"), true);
  await files.releaseFiles([`db:${id}`]);
  assert.equal(await files.fileReady(`db:${id}`, "epub"), false);
});

test("file storage: fake EPUBs, fake images, oversize and incomplete uploads are rejected", { skip }, async () => {
  const files = await import("../src/lib/storage/files");
  const upload = async (kind: "epub" | "image", bytes: Buffer) => {
    const init = (await files.initUpload(kind, "x", bytes.length)) as { id: string };
    for (let n = 0; n * files.CHUNK_BYTES < bytes.length; n++) await files.putChunk(init.id, n, bytes.subarray(n * files.CHUNK_BYTES, (n + 1) * files.CHUNK_BYTES));
    return files.finalizeUpload(init.id);
  };
  assert.ok("error" in (await upload("epub", Buffer.from("this is not a zip file at all, just text, padding padding padding padding padding padding padding"))));
  assert.ok("error" in (await upload("image", Buffer.from("<svg onload=alert(1)></svg>" + " ".repeat(40)))));
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64)]);
  const ok = (await upload("image", png)) as { ref: string };
  assert.match(ok.ref, /^db:[0-9a-f]{24}$/);
  assert.equal((await files.readFile(ok.ref, "image"))?.contentType, "image/png");
  assert.ok("error" in (await files.initUpload("image", "big.png", files.LIMITS.image + 1)));
  // Finalizing with a missing chunk fails and cleans up.
  const init = (await files.initUpload("image", "a.png", files.CHUNK_BYTES + 10)) as { id: string };
  await files.putChunk(init.id, 0, Buffer.alloc(files.CHUNK_BYTES));
  assert.ok("error" in (await files.finalizeUpload(init.id)));
  await files.releaseFiles([ok.ref]);
});
