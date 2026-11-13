import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/config/site";
import { getDictionary } from "@/i18n/dictionaries";
import { formatDate } from "@/lib/format";
import { absoluteUrl, pageAlternates } from "@/lib/seo";
import { getArticleBySlug } from "@/services/articles";
import { getAuthor } from "@/services/author";
import { t } from "@/types/content";
import { JsonLd } from "@/components/common/json-ld";
import { Paragraphs } from "@/components/common/paragraphs";
import { Container } from "@/components/ui/container";
import { OrnamentDivider } from "@/components/ui/ornament-divider";

export async function generateMetadata({ params }: PageProps<"/[lang]/journal/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLocale(lang)) return {};
  const article = await getArticleBySlug(slug);
  if (!article) return {};
  return {
    title: t(article.title, lang),
    description: t(article.excerpt, lang) || undefined,
    alternates: pageAlternates(lang, `/journal/${article.slug}`),
    openGraph: {
      type: "article",
      publishedTime: article.publishedAt ?? undefined,
      images: article.cover ? [{ url: absoluteUrl(article.cover) }] : undefined,
    },
  };
}

export default async function ArticlePage({ params }: PageProps<"/[lang]/journal/[slug]">) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();
  const article = await getArticleBySlug(slug);
  if (!article) notFound();

  const dict = getDictionary(lang);
  const author = await getAuthor();
  const title = t(article.title, lang);

  return (
    <Container className="max-w-3xl py-12 sm:py-16">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: title,
          datePublished: article.publishedAt ?? undefined,
          image: article.cover ? absoluteUrl(article.cover) : undefined,
          author: author ? { "@type": "Person", name: t(author.name, lang) } : undefined,
          inLanguage: lang,
        }}
      />
      <Link href={`/${lang}/journal`} className="text-sm text-muted hover:text-gold">
        ← {dict.journal.back}
      </Link>

      <article className="mt-8">
        <p className="text-sm text-gold">
          {dict.journal.type[article.type]}
          {article.publishedAt && <> · {formatDate(article.publishedAt, lang)}</>}
        </p>
        <h1 className="mt-3 text-3xl sm:text-5xl">{title}</h1>
        {author && <p className="mt-3 text-sm text-muted">{t(author.name, lang)}</p>}
        <OrnamentDivider className="my-7" />
        {article.cover && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={article.cover} alt="" className="mb-8 w-full rounded-[var(--radius)]" />
        )}
        <Paragraphs
          text={t(article.content, lang)}
          className="font-literary text-lg leading-loose text-ivory/90"
        />
      </article>
    </Container>
  );
}
