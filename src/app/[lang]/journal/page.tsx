import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/config/site";
import { getDictionary } from "@/i18n/dictionaries";
import { pageAlternates } from "@/lib/seo";
import { listArticles } from "@/services/articles";
import type { ArticleType } from "@/types/content";
import { EmptyState } from "@/components/common/empty-state";
import { SectionHeading } from "@/components/common/section-heading";
import { ArticleCard } from "@/components/journal/article-card";
import { Container } from "@/components/ui/container";

const TYPES: ArticleType[] = ["essay", "interview", "news", "update"];

export async function generateMetadata({ params }: PageProps<"/[lang]/journal">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return { title: getDictionary(lang).journal.title, alternates: pageAlternates(lang, "/journal") };
}

export default async function JournalPage({
  params,
  searchParams,
}: PageProps<"/[lang]/journal">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = getDictionary(lang);

  const raw = (await searchParams).type;
  const rawType = Array.isArray(raw) ? raw[0] : raw;
  const type = TYPES.find((t) => t === rawType);
  const articles = await listArticles({ type });

  const tab = (active: boolean) =>
    `rounded-full border px-4 py-1.5 text-sm transition-colors ${
      active ? "border-gold bg-gold text-bg" : "border-line text-muted hover:border-gold hover:text-ivory"
    }`;

  return (
    <Container className="py-12 sm:py-16">
      <SectionHeading as="h1" title={dict.journal.title} />
      <p className="-mt-4 mb-8 text-muted">{dict.journal.subtitle}</p>

      <nav aria-label={dict.journal.title} className="mb-10 flex flex-wrap gap-2">
        <a href={`/${lang}/journal`} className={tab(!type)} aria-current={!type ? "page" : undefined}>
          {dict.journal.all}
        </a>
        {TYPES.map((tp) => (
          <a
            key={tp}
            href={`/${lang}/journal?type=${tp}`}
            className={tab(type === tp)}
            aria-current={type === tp ? "page" : undefined}
          >
            {dict.journal.type[tp]}
          </a>
        ))}
      </nav>

      {articles.length === 0 ? (
        <EmptyState title={dict.journal.empty} />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {articles.map((a) => <ArticleCard key={a.id} article={a} lang={lang} dict={dict} />)}
        </div>
      )}
    </Container>
  );
}
