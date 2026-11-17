/**
 * PLACEHOLDER CONTENT, for visual development only.
 *
 * Nothing here is real: no real author, biography, book, date or award.
 * It is used by `npm run seed` (to fill the database so the site can be
 * designed and tested) and by the optional USE_SAMPLE_DATA dev mode.
 * Every seeded document is flagged `isPlaceholder`, and `npm run seed:clear`
 * removes them all before the real content goes in.
 */
import type { ArticleType, Bilingual } from "@/types/content";

const b = (bn: string, en: string): Bilingual => ({ bn, en });
const empty = b("", "");

const NOTE = b(
  "এটি নমুনা লেখা। প্রকৃত তথ্য অ্যাডমিন ড্যাশবোর্ড থেকে যুক্ত হবে।",
  "This is placeholder text. Real information will be added from the admin dashboard.",
);

export const sampleCategories = [
  { slug: "novel", order: 1, name: b("উপন্যাস", "Novels"), description: NOTE },
  { slug: "short-stories", order: 2, name: b("গল্প", "Short stories"), description: NOTE },
  { slug: "poetry", order: 3, name: b("কবিতা", "Poetry"), description: NOTE },
  { slug: "essays", order: 4, name: b("প্রবন্ধ", "Essays"), description: NOTE },
];

type SampleBook = {
  slug: string;
  title: Bilingual;
  subtitle: Bilingual;
  category: string;
  language: "bn" | "en";
  price: number;
  discountPrice: number | null;
  publishedAt: string;
  pages: number;
  featured: boolean;
  salesCount: number;
  hasSample: boolean;
};

const bookBase = [
  ["sample-book-1", "নমুনা বই ১", "Sample Book 1", "novel", 29900, 24900, "2026-09-01", 240, true, 120],
  ["sample-book-2", "নমুনা বই ২", "Sample Book 2", "short-stories", 19900, null, "2026-08-10", 160, false, 95],
  ["sample-book-3", "নমুনা বই ৩", "Sample Book 3", "poetry", 14900, null, "2026-07-02", 96, false, 60],
  ["sample-book-4", "নমুনা বই ৪", "Sample Book 4", "essays", 22000, 18000, "2026-06-15", 180, false, 40],
  ["sample-book-5", "নমুনা বই ৫", "Sample Book 5", "novel", 32000, null, "2026-05-20", 310, false, 150],
  ["sample-book-6", "নমুনা বই ৬", "Sample Book 6", "short-stories", 17500, null, "2026-04-04", 128, false, 20],
  ["sample-book-7", "নমুনা বই ৭", "Sample Book 7", "novel", 27500, 22000, "2026-02-18", 264, false, 75],
  ["sample-book-8", "নমুনা বই ৮", "Sample Book 8", "poetry", 12000, null, "2025-12-01", 88, false, 10],
] as const;

export const sampleBooks: SampleBook[] = bookBase.map(
  ([slug, bn, en, category, price, discountPrice, publishedAt, pages, featured, salesCount], i) => ({
    slug,
    title: b(bn, en),
    subtitle: b("নমুনা উপশিরোনাম", "Sample subtitle"),
    category,
    language: "bn" as const,
    price,
    discountPrice,
    publishedAt,
    pages,
    featured,
    salesCount,
    hasSample: i % 2 === 0,
  }),
);

export const sampleBookText = {
  shortDescription: b(
    "নমুনা সংক্ষিপ্ত বিবরণ: এটি ডিজাইন যাচাইয়ের জন্য অস্থায়ী লেখা।",
    "Sample short description: placeholder text for design review.",
  ),
  description: b(
    "এটি একটি নমুনা বইয়ের বিস্তারিত বিবরণ। প্রকৃত বিবরণ অ্যাডমিন ড্যাশবোর্ড থেকে বাংলা ও ইংরেজি দুই ভাষাতেই যুক্ত করা যাবে।\n\nএই অংশে একাধিক অনুচ্ছেদ থাকতে পারে।",
    "This is the detailed description of a sample book. The real description will be added in both Bengali and English from the admin dashboard.\n\nThis section can contain several paragraphs.",
  ),
  publisher: "Sample Publisher (placeholder)",
};

const entry = (year: string, title: Bilingual, description: Bilingual = NOTE) => ({
  year,
  title,
  description,
  url: "",
  cover: null as string | null,
});

export const sampleAuthor = {
  name: b("নমুনা লেখক", "Sample Author"),
  portrait: "",
  intro: NOTE,
  bio: b(
    "এটি লেখকের জীবনী অংশের নমুনা লেখা। প্রকৃত জীবনী অ্যাডমিন ড্যাশবোর্ড থেকে যুক্ত হবে।\n\nএখানে একাধিক অনুচ্ছেদ থাকতে পারে।",
    "This is placeholder text for the author's biography. The real biography will be added from the admin dashboard.\n\nThere can be several paragraphs here.",
  ),
  birth: b("[নমুনা: জন্মতথ্য]", "[Placeholder: birth details]"),
  death: empty,
  profession: b("লেখক", "Author"),
  languages: b("বাংলা", "Bengali"),
  knownFor: b("[নমুনা]", "[Placeholder]"),
  writingJourney: NOTE,
  philosophy: NOTE,
  education: [entry("[নমুনা]", b("শিক্ষাপ্রতিষ্ঠানের নাম", "Institution name"))],
  career: [entry("[নমুনা]", b("পদ ও প্রতিষ্ঠান", "Role and organisation"))],
  achievements: [entry("[নমুনা]", b("অর্জনের শিরোনাম", "Achievement title"))],
  awards: [entry("[নমুনা]", b("পুরস্কারের নাম", "Award name"))],
  timeline: [
    entry("[নমুনা ১]", b("প্রথম মাইলফলক", "First milestone")),
    entry("[নমুনা ২]", b("দ্বিতীয় মাইলফলক", "Second milestone")),
    entry("[নমুনা ৩]", b("তৃতীয় মাইলফলক", "Third milestone")),
  ],
  otherWorks: [entry("[নমুনা]", b("অন্যান্য সাহিত্যকর্ম", "Other literary work"))],
  interviews: [entry("[নমুনা]", b("সাক্ষাৎকারের শিরোনাম", "Interview title"))],
  social: { facebook: "", instagram: "", youtube: "", twitter: "", linkedin: "", website: "" },
  contactEmail: "",
  contactPhone: "",
};

type SampleArticle = {
  slug: string;
  title: Bilingual;
  type: ArticleType;
  publishedAt: string;
};

export const sampleArticles: SampleArticle[] = [
  { slug: "sample-essay", type: "essay", publishedAt: "2026-10-20", title: b("নমুনা প্রবন্ধ", "Sample essay") },
  { slug: "sample-interview", type: "interview", publishedAt: "2026-09-25", title: b("নমুনা সাক্ষাৎকার", "Sample interview") },
  { slug: "sample-news", type: "news", publishedAt: "2026-09-02", title: b("নমুনা সংবাদ", "Sample news") },
  { slug: "sample-update", type: "update", publishedAt: "2026-08-14", title: b("নমুনা সাহিত্য-সংবাদ", "Sample literary update") },
];

export const sampleArticleText = {
  excerpt: b(
    "নমুনা সারসংক্ষেপ: এটি ডিজাইন যাচাইয়ের জন্য অস্থায়ী লেখা।",
    "Sample excerpt: placeholder text for design review.",
  ),
  content: b(
    "এটি একটি নমুনা লেখা। প্রকৃত লেখা অ্যাডমিন ড্যাশবোর্ড থেকে যুক্ত হবে।\n\nএটি দ্বিতীয় অনুচ্ছেদ। এখানে ডিজাইনে অনুচ্ছেদের ব্যবধান কেমন দেখায় তা যাচাই করা যাবে।",
    "This is sample writing. Real articles will be added from the admin dashboard.\n\nThis is the second paragraph, used to check paragraph spacing in the design.",
  ),
};

export const sampleSettings = {
  contactEmail: "",
  social: sampleAuthor.social,
  heroHeadline: empty,
  heroSubheadline: empty,
  payment: { bkashNumber: "", nagadNumber: "", bankDetails: "", instructions: empty },
  downloadLimit: 5,
};
