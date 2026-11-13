"use client";

import { useActionState } from "react";
import { subscribeToNewsletter } from "@/app/actions/newsletter";
import { Button } from "@/components/ui/button";
import { initialFormState } from "@/types/forms";
import { useStampedAction } from "./use-stamped-action";
import { AntiSpamFields, FormStatus, inputClass, type FormMessages } from "./form-fields";

export function NewsletterForm({
  lang,
  labels,
  messages,
}: {
  lang: string;
  labels: { emailLabel: string; placeholder: string; submit: string; sending: string; success: string };
  messages: FormMessages;
}) {
  const [state, action, pending] = useActionState(useStampedAction(subscribeToNewsletter), initialFormState);
  const emailError = state.fields?.email;

  return (
    <form action={action} noValidate className="relative mx-auto w-full max-w-lg">
      <AntiSpamFields lang={lang} />
      <label htmlFor="newsletter-email" className="sr-only">
        {labels.emailLabel}
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          id="newsletter-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder={labels.placeholder}
          aria-invalid={emailError ? true : undefined}
          aria-describedby={emailError ? "newsletter-email-error" : undefined}
          className={inputClass}
        />
        <Button type="submit" disabled={pending} className="sm:shrink-0">
          {pending ? labels.sending : labels.submit}
        </Button>
      </div>
      {emailError && (
        <p id="newsletter-email-error" role="alert" className="mt-2 text-xs text-[#e58b7b]">
          {messages[emailError]}
        </p>
      )}
      <FormStatus state={state} success={labels.success} messages={messages} className="mt-3" />
    </form>
  );
}
