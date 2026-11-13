"use client";

import { useActionState, type ReactNode } from "react";
import type { AdminState } from "@/lib/admin/form";
import { cn } from "@/lib/utils/cn";

export const adminInput =
  "w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ivory placeholder:text-muted/60 focus:border-gold focus:outline-none";
export const adminBtn =
  "inline-flex h-10 items-center justify-center rounded-lg bg-gold px-5 text-sm font-medium text-bg hover:bg-gold-soft disabled:opacity-50";
export const adminBtnOutline =
  "inline-flex h-9 items-center justify-center rounded-lg border border-line px-4 text-sm hover:border-gold disabled:opacity-50";

/** Wraps a server action with pending/ok/error feedback. */
export function AdminForm({
  action, children, submitLabel = "Save", className,
}: {
  action: (prev: AdminState, fd: FormData) => Promise<AdminState>;
  children: ReactNode;
  submitLabel?: string;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {} as AdminState);
  return (
    <form action={formAction} className={cn("space-y-5", className)}>
      {children}
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pending} className={adminBtn}>{pending ? "Saving…" : submitLabel}</button>
        {state.error && <p role="alert" className="text-sm text-[#e58b7b]">{state.error}</p>}
        {state.ok && <p role="status" className="text-sm text-[#9fd6b5]">{state.message ?? "Saved."}</p>}
      </div>
    </form>
  );
}

/** Small POST button for row actions, with an optional confirmation prompt. */
export function ConfirmButton({
  action, fields, label, confirm, danger, className,
}: {
  action: (fd: FormData) => Promise<void>;
  fields: Record<string, string>;
  label: string;
  confirm?: string;
  danger?: boolean;
  className?: string;
}) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
      className="inline"
    >
      {Object.entries(fields).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <button type="submit" className={cn(adminBtnOutline, danger && "border-[#e58b7b]/50 text-[#e58b7b] hover:border-[#e58b7b]", className)}>{label}</button>
    </form>
  );
}

export function Label({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm text-muted">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted/70">{hint}</span>}
    </label>
  );
}

/** Bengali + English inputs side by side. Field names are `${name}_bn` / `${name}_en`. */
export function BiInput({
  label, name, value, area, rows = 4, required,
}: { label: string; name: string; value?: { bn: string; en: string }; area?: boolean; rows?: number; required?: boolean }) {
  const common = { required, className: adminInput };
  return (
    <fieldset className="space-y-1.5">
      <legend className="text-sm text-muted">{label}</legend>
      <div className="grid gap-3 md:grid-cols-2">
        {(["bn", "en"] as const).map((l) =>
          area ? (
            <textarea key={l} name={`${name}_${l}`} rows={rows} defaultValue={value?.[l] ?? ""} placeholder={l === "bn" ? "বাংলা" : "English"} aria-label={`${label} (${l})`} {...common} />
          ) : (
            <input key={l} name={`${name}_${l}`} defaultValue={value?.[l] ?? ""} placeholder={l === "bn" ? "বাংলা" : "English"} aria-label={`${label} (${l})`} {...common} />
          ),
        )}
      </div>
    </fieldset>
  );
}

/** A submit button (used with formAction) that asks for confirmation first. */
export function ConfirmSubmit({
  label, confirm, formAction, danger,
}: { label: string; confirm: string; formAction: (fd: FormData) => Promise<void>; danger?: boolean }) {
  return (
    <button
      type="submit"
      formAction={formAction}
      onClick={(e) => { if (!window.confirm(confirm)) e.preventDefault(); }}
      className={cn(adminBtnOutline, danger && "border-[#e58b7b]/50 text-[#e58b7b] hover:border-[#e58b7b]")}
    >
      {label}
    </button>
  );
}
