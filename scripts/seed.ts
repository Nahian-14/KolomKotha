/**
 * Fills the database with clearly-labelled PLACEHOLDER content so the site can
 * be designed and tested, or removes it again.
 *
 *   npm run seed         add placeholder content (safe to run repeatedly)
 *   npm run seed:clear   delete everything flagged isPlaceholder
 *
 * Real content is never touched: only documents with isPlaceholder=true are
 * ever deleted, and the author profile is not overwritten if a real one exists.
 */
import mongoose from "mongoose";
import {
  sampleArticles,
  sampleArticleText,
  sampleAuthor,
  sampleBooks,
  sampleBookText,
  sampleCategories,
} from "../src/data/sample-content";
import { Article } from "../src/models/article";
import { Author } from "../src/models/author";
import { Book } from "../src/models/book";
import { Category } from "../src/models/category";

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is missing. Add it to .env.local first.");
  }
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
  const host = mongoose.connection.host;
  console.log(`Connected to ${host} / database "${mongoose.connection.name}"`);

  if (process.argv.includes("--clear")) {
    const results = await Promise.all([
      Book.deleteMany({ isPlaceholder: true }),
      Category.deleteMany({ isPlaceholder: true }),
      Article.deleteMany({ isPlaceholder: true }),
      Author.deleteMany({ isPlaceholder: true }),
    ]);
    const [b, c, a, au] = results.map((r) => r.deletedCount);
    console.log(`Removed placeholder content: ${b} books, ${c} categories, ${a} articles, ${au} author profile.`);
    return;
  }

  // Make sure indexes (unique slugs, TTL, ...) exist before inserting.
  await Promise.all([Book.init(), Category.init(), Article.init(), Author.init()]);

  const categoryIds = new Map<string, mongoose.Types.ObjectId>();
  for (const c of sampleCategories) {
    const doc = await Category.findOneAndUpdate(
      { slug: c.slug },
      { $setOnInsert: { ...c, isPlaceholder: true } },
      { upsert: true, returnDocument: "after" },
    );
    categoryIds.set(c.slug, doc._id);
  }

  let booksAdded = 0;
  for (const b of sampleBooks) {
    if (await Book.exists({ slug: b.slug })) continue;
    // create() (not updateOne) so the price/discount validation hook runs.
    await Book.create({
      ...b,
      category: categoryIds.get(b.category),
      shortDescription: sampleBookText.shortDescription,
      description: sampleBookText.description,
      publisher: sampleBookText.publisher,
      publishedAt: new Date(b.publishedAt),
      status: "published",
      availability: "available",
      isPlaceholder: true,
    });
    booksAdded++;
  }

  let articlesAdded = 0;
  for (const a of sampleArticles) {
    if (await Article.exists({ slug: a.slug })) continue;
    await Article.create({
      ...a,
      ...sampleArticleText,
      publishedAt: new Date(a.publishedAt),
      status: "published",
      isPlaceholder: true,
    });
    articlesAdded++;
  }

  let authorNote = "kept the existing author profile";
  if (!(await Author.exists({}))) {
    await Author.create({ ...sampleAuthor, isPlaceholder: true });
    authorNote = "added a placeholder author profile";
  }

  console.log(
    `Done: ${categoryIds.size} categories, ${booksAdded} new books, ${articlesAdded} new articles; ${authorNote}.`,
  );
  console.log('Remove it all later with: npm run seed:clear');
}

main()
  .catch((error) => {
    console.error("Seed failed:", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
