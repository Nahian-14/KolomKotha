"use client";

import { useActionState, useState } from "react";
import { updateProfileAction } from "@/app/actions/account";
import { Button } from "@/components/ui/button";
import { Field, FormStatus, inputClass, type FormMessages } from "@/components/forms/form-fields";
import { initialFormState } from "@/types/forms";
import { resetPasswordFor } from "./reset-password";

type Labels = {
  name: string; phone: string; language: string; email: string; notifications: string;
  notifNewBooks: string; notifOrders: string; save: string; saving: string; saved: string;
  security: string; resetPassword: string; resetSent: string; googleNote: string;
};

export function SettingsForm({
  lang, labels, messages, user,
}: {
  lang: string;
  labels: Labels;
  messages: FormMessages;
  user: { name: string; email: string; phone: string; locale: string; newBooks: boolean; orderUpdates: boolean };
}) {
  const [state, action, pending] = useActionState(updateProfileAction, initialFormState);
  const [resetDone, setResetDone] = useState(false);
  const f = state.fields ?? {};

  return (
    <div className="space-y-10">
      <form action={action} noValidate className="space-y-5">
        <input type="hidden" name="lang" value={lang} />
        <Field label={labels.email} name="email" messages={messages}>
          <input id="email" value={user.email} readOnly disabled className={`${inputClass} opacity-60`} />
        </Field>
        <Field label={labels.name} name="name" error={f.name} messages={messages}>
          <input id="name" name="name" required maxLength={120} defaultValue={user.name} className={inputClass} />
        </Field>
        <Field label={labels.phone} name="phone" error={f.phone} messages={messages}>
          <input id="phone" name="phone" maxLength={30} inputMode="tel" defaultValue={user.phone} className={inputClass} />
        </Field>
        <Field label={labels.language} name="locale" messages={messages}>
          <select id="locale" name="locale" defaultValue={user.locale} className={inputClass}>
            <option value="bn">বাংলা</option>
            <option value="en">English</option>
          </select>
        </Field>
        <fieldset className="space-y-3">
          <legend className="mb-1 text-sm text-muted">{labels.notifications}</legend>
          <label className="flex items-center gap-3 text-sm">
            <input type="checkbox" name="newBooks" defaultChecked={user.newBooks} className="h-4 w-4 accent-[#b69a6a]" /> {labels.notifNewBooks}
          </label>
          <label className="flex items-center gap-3 text-sm">
            <input type="checkbox" name="orderUpdates" defaultChecked={user.orderUpdates} className="h-4 w-4 accent-[#b69a6a]" /> {labels.notifOrders}
          </label>
        </fieldset>
        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" disabled={pending}>{pending ? labels.saving : labels.save}</Button>
          <FormStatus state={state} success={labels.saved} messages={messages} />
        </div>
      </form>

      <section className="border-t border-line pt-8">
        <h2 className="text-lg">{labels.security}</h2>
        <p className="mt-2 text-xs text-muted">{labels.googleNote}</p>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <Button
            type="button"
            variant="outline"
            onClick={async () => {
              await resetPasswordFor(user.email, lang).catch(() => undefined);
              setResetDone(true);
            }}
          >
            {labels.resetPassword}
          </Button>
          {resetDone && <p role="status" className="text-sm text-gold-soft">{labels.resetSent}</p>}
        </div>
      </section>
    </div>
  );
}
