import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { isLocale } from "@/config/site";
import { getDictionary } from "@/i18n/dictionaries";
import { getCurrentUser } from "@/lib/auth/session";
import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/auth-forms";

export async function generateMetadata({ params }: PageProps<"/[lang]/register">): Promise<Metadata> {
  const { lang } = await params;
  return { title: isLocale(lang) ? getDictionary(lang).auth.registerTitle : undefined, robots: { index: false } };
}

export default async function RegisterPage({ params }: PageProps<"/[lang]/register">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  if (await getCurrentUser()) redirect(`/${lang}/account`);
  const t = getDictionary(lang).auth;
  return (
    <AuthShell title={t.registerTitle} subtitle={t.registerSubtitle}>
      <RegisterForm lang={lang} t={t} />
    </AuthShell>
  );
}
