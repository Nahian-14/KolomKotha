import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/config/site";
import { getDictionary } from "@/i18n/dictionaries";
import { pageAlternates } from "@/lib/seo";
import { safeUrl } from "@/lib/safe-url";
import { getAuthor, getSiteSettings } from "@/services/author";
import { SectionHeading } from "@/components/common/section-heading";
import { ContactForm } from "@/components/forms/contact-form";
import { Container } from "@/components/ui/container";

export async function generateMetadata({ params }: PageProps<"/[lang]/contact">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return { title: getDictionary(lang).contact.title, alternates: pageAlternates(lang, "/contact") };
}

export default async function ContactPage({ params }: PageProps<"/[lang]/contact">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = getDictionary(lang);
  const c = dict.contact;

  const [settings, author] = await Promise.all([getSiteSettings(), getAuthor()]);
  const email = settings.contactEmail || author?.contactEmail || "";
  const social = [
    ["Facebook", settings.social.facebook || author?.social.facebook],
    ["Instagram", settings.social.instagram || author?.social.instagram],
    ["YouTube", settings.social.youtube || author?.social.youtube],
    ["X / Twitter", settings.social.twitter || author?.social.twitter],
    ["LinkedIn", settings.social.linkedin || author?.social.linkedin],
  ]
    .map(([label, url]) => ({ label: label as string, url: safeUrl(url) }))
    .filter((l) => l.url);

  return (
    <Container className="py-12 sm:py-16">
      <SectionHeading as="h1" title={c.title} />
      <p className="-mt-4 mb-10 text-muted">{c.subtitle}</p>

      <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr]">
        <ContactForm lang={lang} labels={c} messages={dict.forms} />

        <aside className="rounded-[var(--radius)] border border-line bg-surface p-7 text-sm">
          <h2 className="text-lg">{c.details}</h2>
          {email || social.length > 0 ? (
            <div className="mt-5 space-y-5">
              {email && (
                <div>
                  <p className="text-muted">{c.emailUs}</p>
                  <a href={`mailto:${email}`} className="text-gold hover:text-gold-soft">{email}</a>
                </div>
              )}
              {social.length > 0 && (
                <div>
                  <p className="mb-2 text-muted">{c.followUs}</p>
                  <ul className="flex flex-wrap gap-2">
                    {social.map((s) => (
                      <li key={s.label}>
                        <a href={s.url} target="_blank" rel="noopener noreferrer"
                          className="inline-block rounded-full border border-line px-3 py-1 hover:border-gold">
                          {s.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <p className="mt-4 text-muted">{c.noDetails}</p>
          )}
        </aside>
      </div>
    </Container>
  );
}
