"use client";

import { useActionState } from "react";
import { submitReviewAction } from "@/app/actions/engagement";
import { Button } from "@/components/ui/button";
import { Field, FormStatus, inputClass, type FormMessages } from "@/components/forms/form-fields";
import { initialFormState } from "@/types/forms";

export function ReviewForm({
  lang, slug, labels, messages, defaults,
}: {
  lang: string;
  slug: string;
  labels: { write: string; rating: string; text: string; submit: string; thanks: string };
  messages: FormMessages;
  defaults: { rating: number; text: string };
}) {
  const [state, action, pending] = useActionState(submitReviewAction, initialFormState);
  const f = state.fields ?? {};
  return (
    <form action={action} noValidate className="mt-6 max-w-xl space-y-4">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="slug" value={slug} />
      <h3 className="text-lg">{labels.write}</h3>
      <Field label={labels.rating} name="rating" error={f.rating} messages={messages}>
        <select id="rating" name="rating" defaultValue={defaults.rating || 5} className={inputClass}>
          {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{"★".repeat(n)}</option>)}
        </select>
      </Field>
      <Field label={labels.text} name="text" error={f.text} messages={messages}>
        <textarea id="text" name="text" rows={4} maxLength={1500} defaultValue={defaults.text} className={inputClass} />
      </Field>
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={pending}>{labels.submit}</Button>
        <FormStatus state={state} success={labels.thanks} messages={messages} />
      </div>
    </form>
  );
}
