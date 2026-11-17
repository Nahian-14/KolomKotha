import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookOpen, CalendarDays, PenLine, Star, User, type LucideIcon } from "lucide-react";
import { isLocale, type Locale } from "@/config/site";
import { getDictionary } from "@/i18n/dictionaries";
import { absoluteUrl, pageAlternates } from "@/lib/seo";
import { safeUrl } from "@/lib/safe-url";
import { getAuthor, getSiteSettings } from "@/services/author";
import { listBooks } from "@/services/books";
import { t, type Bilingual } from "@/types/content";
import { EntryList } from "@/components/author/entry-list";
import { Timeline } from "@/components/author/timeline";
import { BookCard } from "@/components/books/book-card";
import { EmptyState } from "@/components/common/empty-state";
import { JsonLd } from "@/components/common/json-ld";
import { Paragraphs } from "@/components/common/paragraphs";
import { SectionHeading } from "@/components/common/section-heading";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { OrnamentDivider } from "@/components/ui/ornament-divider";

export async function generateMetadata({ params }: PageProps<"/[lang]/author">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const author = await getAuthor();
  return {
    title: author ? t(author.name, lang) : getDictionary(lang).nav.author,
    description: author ? t(author.intro, lang).slice(0, 160) || undefined : undefined,
    alternates: pageAlternates(lang, "/author"),
    openGraph: {
      type: "profile",
      images: author?.portrait ? [{ url: absoluteUrl(author.portrait) }] : undefined,
    },
  };
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-line/70 py-12">
      <h2 className="mb-6 text-2xl">{title}</h2>
      {children}
    </section>
  );
}

export default async function AuthorPage({ params }: PageProps<"/[lang]/author">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = getDictionary(lang);
  const a = dict.author;

  const [author, settings, books] = await Promise.all([
    getAuthor(),
    getSiteSettings(),
    listBooks({ sort: "newest", page: 1, pageSize: 24 }),
  ]);

  if (!author) {
    return (
      <Container className="py-20">
        <EmptyState title={a.emptyTitle} hint={a.emptyBody} />
      </Container>
    );
  }

  const other: Locale = lang === "bn" ? "en" : "bn";
  const name = t(author.name, lang);
  const secondaryName = author.name[other].trim();

  // Only facts the admin has actually provided are shown, in this order.
  const facts: { icon: LucideIcon; label: string; value: Bilingual }[] = [
    { icon: User, label: a.born, value: author.birth },
    { icon: CalendarDays, label: a.died, value: author.death },
    { icon: PenLine, label: a.profession, value: author.profession },
    { icon: BookOpen, label: a.language, value: author.languages },
    { icon: Star, label: a.knownFor, value: author.knownFor },
  ].filter((f) => t(f.value, lang));

  const email = settings.contactEmail || author.contactEmail;
  const social = { ...settings.social };
  for (const key of Object.keys(author.social) as (keyof typeof social)[]) {
    if (!social[key]) social[key] = author.social[key];
  }
  const socialLinks = (
    [
      ["Facebook", social.facebook],
      ["Instagram", social.instagram],
      ["YouTube", social.youtube],
      ["X / Twitter", social.twitter],
      ["LinkedIn", social.linkedin],
      [lang === "bn" ? "ওয়েবসাইট" : "Website", social.website],
    ] as const
  )
    .map(([label, url]) => ({ label, url: safeUrl(url) }))
    .filter((l) => l.url);

  const bioText = t(author.bio, lang);
  const hasContact = Boolean(email || author.contactPhone);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Person",
          name,
          alternateName: secondaryName || undefined,
          image: author.portrait ? absoluteUrl(author.portrait) : undefined,
          description: t(author.intro, lang) || undefined,
          jobTitle: t(author.profession, lang) || undefined,
          sameAs: socialLinks.map((l) => l.url),
        }}
      />

      {/* Hero: portrait on one side, introduction on the other (stacked on mobile) */}
      <section className="py-12 sm:py-16">
        <Container className="grid items-start gap-10 md:grid-cols-[minmax(0,400px)_1fr] lg:gap-16">
          <div className="mx-auto w-full max-w-[400px]">
            {author.portrait ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={author.portrait}
                alt={a.portraitAlt}
                loading="eager"
                className="aspect-[4/5] w-full rounded-[var(--radius)] object-cover shadow-xl shadow-black/40"
              />
            ) : (
              <div
                role="img"
                aria-label={a.portraitAlt}
                className="flex aspect-[4/5] w-full items-center justify-center rounded-[var(--radius)] bg-gradient-to-b from-[#2d2a26] to-[#1c1b1a] ring-1 ring-line"
              >
                <span className="font-heading text-8xl text-gold/50">{name.slice(0, 1)}</span>
              </div>
            )}
          </div>

          <div>
            <p className="text-sm text-gold">{a.label}</p>
            <h1 className="mt-2 text-4xl sm:text-5xl">{name}</h1>
            {secondaryName && (
              <p lang={other} className="mt-2 font-heading text-xl text-muted">
                {secondaryName}
              </p>
            )}
            <OrnamentDivider className="my-6" />

            {t(author.intro, lang) && (
              <Paragraphs text={t(author.intro, lang)} className="max-w-2xl text-ivory/90" />
            )}

            {facts.length > 0 && (
              <dl className="mt-8 space-y-5">
                {facts.map(({ icon: Icon, label, value }) => (
                  <div key={label} className="flex gap-4">
                    <Icon size={20} strokeWidth={1.6} className="mt-1 shrink-0 text-gold" aria-hidden="true" />
                    <div>
                      <dt className="text-sm">{label}</dt>
                      <dd className="text-sm text-muted">{t(value, lang)}</dd>
                    </div>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </Container>
      </section>

      {/* Detail sections: each appears only if it has content. */}
      <Container className="max-w-4xl">
        {bioText && (
          <Section title={a.biography}>
            <Paragraphs text={bioText} className="text-muted" />
          </Section>
        )}
        {author.education.length > 0 && (
          <Section title={a.education}>
            <EntryList entries={author.education} lang={lang} linkLabel={a.viewLink} />
          </Section>
        )}
        {author.career.length > 0 && (
          <Section title={a.career}>
            <EntryList entries={author.career} lang={lang} linkLabel={a.viewLink} />
          </Section>
        )}
        {t(author.writingJourney, lang) && (
          <Section title={a.writingJourney}>
            <Paragraphs text={t(author.writingJourney, lang)} className="text-muted" />
          </Section>
        )}
        {t(author.philosophy, lang) && (
          <Section title={a.philosophy}>
            <Paragraphs text={t(author.philosophy, lang)} className="font-literary text-lg leading-loose" />
          </Section>
        )}
        {author.achievements.length > 0 && (
          <Section title={a.achievements}>
            <EntryList entries={author.achievements} lang={lang} linkLabel={a.viewLink} />
          </Section>
        )}
        {author.awards.length > 0 && (
          <Section title={a.awards}>
            <EntryList entries={author.awards} lang={lang} linkLabel={a.viewLink} />
          </Section>
        )}
        {author.timeline.length > 0 && (
          <Section title={a.timeline}>
            <Timeline entries={author.timeline} lang={lang} />
          </Section>
        )}
      </Container>

      {/* Published books */}
      {books.items.length > 0 && (
        <section className="border-t border-line/70 bg-surface/40 py-16">
          <Container>
            <SectionHeading title={a.publishedBooks} align="center" />
            <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
              {books.items.map((b) => <BookCard key={b.id} book={b} lang={lang} dict={dict} />)}
            </div>
          </Container>
        </section>
      )}

      <Container className="max-w-4xl">
        {author.otherWorks.length > 0 && (
          <Section title={a.otherWorks}>
            <EntryList entries={author.otherWorks} lang={lang} linkLabel={a.viewLink} showCovers />
          </Section>
        )}
        {author.interviews.length > 0 && (
          <Section title={a.interviews}>
            <EntryList entries={author.interviews} lang={lang} linkLabel={a.viewLink} />
          </Section>
        )}
        {socialLinks.length > 0 && (
          <Section title={a.social}>
            <ul className="flex flex-wrap gap-3">
              {socialLinks.map((l) => (
                <li key={l.label}>
                  <a
                    href={l.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block rounded-full border border-line px-4 py-1.5 text-sm text-muted transition-colors hover:border-gold hover:text-ivory"
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </Section>
        )}
        <Section title={a.contact}>
          {hasContact && (
            <ul className="mb-6 space-y-1 text-sm text-muted">
              {email && <li><a href={`mailto:${email}`} className="hover:text-gold">{email}</a></li>}
              {author.contactPhone && <li dir="ltr" className="text-start">{author.contactPhone}</li>}
            </ul>
          )}
          <ButtonLink href={`/${lang}/contact`}>{a.sendMessage}</ButtonLink>
        </Section>
      </Container>
    </>
  );
}

