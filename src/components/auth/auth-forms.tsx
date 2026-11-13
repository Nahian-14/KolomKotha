"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { User } from "firebase/auth";
import { Button } from "@/components/ui/button";
import { Field, inputClass, type FormMessages } from "@/components/forms/form-fields";
import {
  authErrorKey,
  EmailNotVerifiedError,
  registerWithEmail,
  resendVerification,
  sendReset,
  signInWithEmail,
  signInWithGoogle,
} from "@/lib/firebase/auth-client";
import { isFirebaseClientConfigured } from "@/lib/firebase/client";
import type { Dictionary } from "@/i18n/dictionaries";

type AuthDict = Dictionary["auth"];
const emptyMessages = { required: "", invalidEmail: "", tooLong: "", rateLimited: "", serverError: "", unavailable: "" } satisfies FormMessages;

function Notice({ tone, children }: { tone: "error" | "ok"; children: React.ReactNode }) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-lg border px-4 py-3 text-sm ${
        tone === "error" ? "border-[#e58b7b]/40 bg-[#e58b7b]/10 text-[#e58b7b]" : "border-gold/40 bg-gold/10 text-gold-soft"
      }`}
    >
      {children}
    </p>
  );
}

function GoogleButton({ label, disabled, onClick }: { label: string; disabled: boolean; onClick: () => void }) {
  return (
    <Button type="button" variant="outline" className="w-full" disabled={disabled} onClick={onClick}>
      <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
        <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.9 2.4 30.4 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
        <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z" />
        <path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z" />
        <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
      </svg>
      {label}
    </Button>
  );
}

function useAuthRunner(t: AuthDict) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  async function run(task: () => Promise<void>) {
    setError(null);
    setPending(true);
    try {
      await task();
    } catch (e) {
      if (!(e instanceof EmailNotVerifiedError)) setError(t.errors[authErrorKey(e)]);
      else throw e;
    } finally {
      setPending(false);
    }
  }
  return { error, setError, pending, run };
}

export function LoginForm({ lang, next, t }: { lang: string; next: string; t: AuthDict }) {
  const router = useRouter();
  const { error, pending, run } = useAuthRunner(t);
  const [unverified, setUnverified] = useState<User | null>(null);
  const [resent, setResent] = useState(false);
  const configured = isFirebaseClientConfigured();

  function done() {
    router.push(next);
    router.refresh();
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setUnverified(null);
    try {
      await run(async () => {
        await signInWithEmail(String(form.get("email") ?? "").trim(), String(form.get("password") ?? ""));
        done();
      });
    } catch (err) {
      if (err instanceof EmailNotVerifiedError) setUnverified(err.user);
    }
  }

  return (
    <div className="space-y-5">
      {!configured && <Notice tone="error">{t.notConfigured}</Notice>}
      <GoogleButton label={t.google} disabled={pending || !configured} onClick={() => run(async () => { await signInWithGoogle(); done(); })} />
      <p className="text-center text-xs text-muted">{t.or}</p>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label={t.email} name="email" messages={emptyMessages}>
          <input id="email" name="email" type="email" autoComplete="email" required className={inputClass} />
        </Field>
        <Field label={t.password} name="password" messages={emptyMessages}>
          <input id="password" name="password" type="password" autoComplete="current-password" required className={inputClass} />
        </Field>
        {error && <Notice tone="error">{error}</Notice>}
        {unverified && (
          <div className="space-y-2">
            <Notice tone="error">{t.verifyRequired}</Notice>
            {resent ? (
              <Notice tone="ok">{t.resent}</Notice>
            ) : (
              <Button type="button" variant="ghost" size="sm" onClick={async () => { await resendVerification(unverified, lang).catch(() => undefined); setResent(true); }}>
                {t.resend}
              </Button>
            )}
          </div>
        )}
        <Button type="submit" className="w-full" disabled={pending || !configured}>{pending ? t.working : t.signIn}</Button>
      </form>
      <div className="flex justify-between text-sm">
        <Link href={`/${lang}/forgot-password`} className="text-muted hover:text-gold">{t.forgotLink}</Link>
        <Link href={`/${lang}/register`} className="text-gold hover:text-gold-soft">{t.noAccount} {t.signUp}</Link>
      </div>
    </div>
  );
}

export function RegisterForm({ lang, t }: { lang: string; t: AuthDict }) {
  const { error, setError, pending, run } = useAuthRunner(t);
  const [sent, setSent] = useState(false);
  const configured = isFirebaseClientConfigured();

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name") ?? "").trim();
    const email = String(f.get("email") ?? "").trim();
    const password = String(f.get("password") ?? "");
    if (!name || !email || !password) return setError(t.errors.required);
    if (password.length < 8) return setError(t.errors.weakPassword);
    if (password !== String(f.get("confirm") ?? "")) return setError(t.errors.passwordMismatch);
    await run(async () => {
      await registerWithEmail(name, email, password, lang);
      setSent(true);
    });
  }

  if (sent) {
    return (
      <div className="space-y-5">
        <Notice tone="ok">{t.verifySent}</Notice>
        <Link href={`/${lang}/login`} className="text-sm text-gold hover:text-gold-soft">{t.backToLogin}</Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {!configured && <Notice tone="error">{t.notConfigured}</Notice>}
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label={t.name} name="name" messages={emptyMessages}>
          <input id="name" name="name" autoComplete="name" required maxLength={120} className={inputClass} />
        </Field>
        <Field label={t.email} name="email" messages={emptyMessages}>
          <input id="email" name="email" type="email" autoComplete="email" required className={inputClass} />
        </Field>
        <Field label={t.password} name="password" messages={emptyMessages}>
          <input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} className={inputClass} />
          <p className="mt-1.5 text-xs text-muted">{t.passwordHint}</p>
        </Field>
        <Field label={t.confirmPassword} name="confirm" messages={emptyMessages}>
          <input id="confirm" name="confirm" type="password" autoComplete="new-password" required className={inputClass} />
        </Field>
        {error && <Notice tone="error">{error}</Notice>}
        <Button type="submit" className="w-full" disabled={pending || !configured}>{pending ? t.working : t.signUp}</Button>
      </form>
      <p className="text-center text-sm text-muted">
        {t.haveAccount} <Link href={`/${lang}/login`} className="text-gold hover:text-gold-soft">{t.signIn}</Link>
      </p>
    </div>
  );
}

export function ForgotForm({ lang, t }: { lang: string; t: AuthDict }) {
  const { error, pending, run } = useAuthRunner(t);
  const [sent, setSent] = useState(false);
  const configured = isFirebaseClientConfigured();

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
    if (!email) return;
    // Always show the same message so the form can't be used to discover which emails have accounts.
    await run(async () => {
      await sendReset(email, lang).catch((err) => {
        if (authErrorKey(err) !== "invalidCredential") throw err;
      });
      setSent(true);
    });
  }

  return (
    <div className="space-y-5">
      {!configured && <Notice tone="error">{t.notConfigured}</Notice>}
      {sent ? (
        <Notice tone="ok">{t.resetSent}</Notice>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field label={t.email} name="email" messages={emptyMessages}>
            <input id="email" name="email" type="email" autoComplete="email" required className={inputClass} />
          </Field>
          {error && <Notice tone="error">{error}</Notice>}
          <Button type="submit" className="w-full" disabled={pending || !configured}>{pending ? t.working : t.sendReset}</Button>
        </form>
      )}
      <Link href={`/${lang}/login`} className="text-sm text-gold hover:text-gold-soft">{t.backToLogin}</Link>
    </div>
  );
}
