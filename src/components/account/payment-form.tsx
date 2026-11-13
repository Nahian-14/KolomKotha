"use client";

import { useActionState } from "react";
import { submitPaymentAction } from "@/app/actions/orders";
import { Button } from "@/components/ui/button";
import { Field, FormStatus, inputClass, type FormMessages } from "@/components/forms/form-fields";
import { initialFormState } from "@/types/forms";

export type PaymentLabels = {
  method: string;
  methods: { bkash: string; nagad: string; bank: string; other: string };
  trxId: string;
  payerNumber: string;
  note: string;
  submit: string;
  submitting: string;
  submitted: string;
};

export function PaymentForm({
  lang,
  orderNumber,
  labels,
  messages,
  defaults,
}: {
  lang: string;
  orderNumber: string;
  labels: PaymentLabels;
  messages: FormMessages;
  defaults: { method: string; transactionId: string; payerNumber: string; note: string };
}) {
  const [state, action, pending] = useActionState(submitPaymentAction, initialFormState);
  const f = state.fields ?? {};
  const aria = (n: string) => ({ "aria-invalid": f[n] ? true : undefined, "aria-describedby": f[n] ? `${n}-error` : undefined });

  return (
    <form action={action} noValidate className="space-y-5">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="orderNumber" value={orderNumber} />
      <Field label={labels.method} name="method" error={f.method} messages={messages}>
        <select id="method" name="method" defaultValue={defaults.method || "bkash"} className={inputClass} {...aria("method")}>
          {(Object.keys(labels.methods) as (keyof typeof labels.methods)[]).map((k) => (
            <option key={k} value={k}>{labels.methods[k]}</option>
          ))}
        </select>
      </Field>
      <Field label={labels.trxId} name="transactionId" error={f.transactionId} messages={messages}>
        <input id="transactionId" name="transactionId" required maxLength={60} defaultValue={defaults.transactionId} className={inputClass} {...aria("transactionId")} />
      </Field>
      <Field label={labels.payerNumber} name="payerNumber" error={f.payerNumber} messages={messages}>
        <input id="payerNumber" name="payerNumber" required maxLength={40} inputMode="tel" defaultValue={defaults.payerNumber} className={inputClass} {...aria("payerNumber")} />
      </Field>
      <Field label={labels.note} name="note" error={f.note} messages={messages}>
        <textarea id="note" name="note" rows={3} maxLength={500} defaultValue={defaults.note} className={inputClass} {...aria("note")} />
      </Field>
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={pending}>{pending ? labels.submitting : labels.submit}</Button>
        <FormStatus state={state} success={labels.submitted} messages={messages} />
      </div>
    </form>
  );
}
