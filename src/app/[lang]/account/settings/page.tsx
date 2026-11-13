import { notFound } from "next/navigation";
import { isLocale } from "@/config/site";
import { getDictionary } from "@/i18n/dictionaries";
import { requireUser } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongoose";
import { User } from "@/models/user";
import { dbReady } from "@/services/commerce";
import { SettingsForm } from "@/components/account/settings-form";

export default async function SettingsPage({ params }: PageProps<"/[lang]/account/settings">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/account/settings`);
  const dict = getDictionary(lang);

  let profile = { phone: "", locale: user.locale as string, newBooks: true, orderUpdates: true };
  if (dbReady()) {
    await connectToDatabase();
    const doc = await User.findById(user.id).lean();
    if (doc) profile = { phone: doc.phone ?? "", locale: doc.locale ?? "bn", newBooks: doc.notifications?.newBooks ?? true, orderUpdates: doc.notifications?.orderUpdates ?? true };
  }

  return (
    <div className="max-w-xl">
      <h1 className="mb-8 text-3xl">{dict.settings.title}</h1>
      <SettingsForm lang={lang} labels={dict.settings} messages={dict.forms} user={{ name: user.name, email: user.email, ...profile }} />
    </div>
  );
}
