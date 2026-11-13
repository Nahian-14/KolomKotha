"use client";

import { cn } from "@/lib/utils/cn";
import type { FieldError, FormState } from "@/types/forms";

export type FormMessages = {
  required: string;
  invalidEmail: string;
  tooLong: string;
  invalid?: string;
  rateLimited: string;
  serverError: string;
  unavailable: string;
};

/** Hidden anti-spam inputs: the language and an invisible honeypot field. */
export function AntiSpamFields({ lang }: { lang: string }) {
  return (
    <>
      <input type="hidden" name="lang" value={lang} readOnly />
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Company
          <input type="text" name="company" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>
    </>
  );
}

export const inputClass =
  "w-full rounded-lg border border-line bg-bg px-4 py-2.5 text-sm text-ivory placeholder:text-muted/70 focus:border-gold focus:outline-none";

export function Field({
  label,
  name,
  error,
  messages,
  children,
}: {
  label: string;
  name: string;
  error?: FieldError;
  messages: FormMessages;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block text-sm text-muted">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${name}-error`} role="alert" className="mt-1.5 text-xs text-[#e58b7b]">
          {messages[error] ?? messages.required}
        </p>
      )}
    </div>
  );
}

export function FormStatus({
  state,
  success,
  messages,
  className,
}: {
  state: FormState;
  success: string;
  messages: FormMessages;
  className?: string;
}) {
  if (state.status === "success") {
    return (
      <p role="status" className={cn("text-sm text-gold-soft", className)}>
        {success}
      </p>
    );
  }
  if (state.status === "error" && state.error && state.error !== "invalid") {
    return (
      <p role="alert" className={cn("text-sm text-[#e58b7b]", className)}>
        {messages[state.error]}
      </p>
    );
  }
  return null;
}
