import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getDictionary } from "@/i18n/dictionaries";
import { LoginForm } from "@/components/auth/auth-forms";

export const metadata = { title: "Sign in" };

export default async function AdminLoginPage() {
  const user = await getCurrentUser();
  if (user?.role === "admin") redirect("/admin");
  const t = getDictionary("en").auth;
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-16">
      <h1 className="text-3xl">Admin sign in</h1>
      <p className="mb-8 mt-2 text-sm text-muted">Only the site administrator can use this area.</p>
      {user && <p className="mb-6 rounded-lg border border-line p-3 text-sm text-muted">You are signed in as {user.email}, which is not an administrator account. Sign in with the admin account below.</p>}
      <LoginForm lang="en" next="/admin" t={t} />
    </main>
  );
}
