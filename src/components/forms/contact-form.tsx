"use client";

import { useActionState } from "react";
import { sendContactMessage } from "@/app/actions/contact";
import { Button } from "@/components/ui/button";
import { initialFormState } from "@/types/forms";
import { useStampedAction } from "./use-stamped-action";
import { AntiSpamFields, Field, FormStatus, inputClass, type FormMessages } from "./form-fields";

export function ContactForm({
  lang,
  labels,
  messages,
}: {
  lang: string;
  labels: {
    name: string;
    email: string;
    subject: string;
    message: string;
    submit: string;
    sending: string;
    success: string;
  };
  messages: FormMessages;
}) {
  const [state, action, pending] = useActionState(useStampedAction(sendContactMessage), initialFormState);
  const f = state.fields ?? {};
  const aria = (name: string) => ({
    "aria-invalid": f[name] ? true : undefined,
    "aria-describedby": f[name] ? `${name}-error` : undefined,
  });

  return (
    <form action={action} noValidate className="relative space-y-5">
      <AntiSpamFields lang={lang} />
      <Field label={labels.name} name="name" error={f.name} messages={messages}>
        <input id="name" name="name" autoComplete="name" required maxLength={120} className={inputClass} {...aria("name")} />
      </Field>
      <Field label={labels.email} name="email" error={f.email} messages={messages}>
        <input id="email" name="email" type="email" autoComplete="email" required maxLength={254} className={inputClass} {...aria("email")} />
      </Field>
      <Field label={labels.subject} name="subject" error={f.subject} messages={messages}>
        <input id="subject" name="subject" maxLength={200} className={inputClass} {...aria("subject")} />
      </Field>
      <Field label={labels.message} name="message" error={f.message} messages={messages}>
        <textarea id="message" name="message" rows={6} required maxLength={5000} className={inputClass} {...aria("message")} />
      </Field>
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={pending}>
          {pending ? labels.sending : labels.submit}
        </Button>
        <FormStatus state={state} success={labels.success} messages={messages} />
      </div>
    </form>
  );
}
