"use client";

import { useState } from "react";
import { adminBtnOutline, adminInput } from "./admin-form";
import { UploadControl } from "./file-upload";

export type Entry = { year: string; title: { bn: string; en: string }; description: { bn: string; en: string }; url: string; cover?: string };
const blank = (): Entry => ({ year: "", title: { bn: "", en: "" }, description: { bn: "", en: "" }, url: "", cover: "" });

/** Editable list of {year, title, description, url}; submitted as JSON in a hidden field. */
export function EntryListEditor({ name, label, initial, withCover = false }: { name: string; label: string; initial: Entry[]; withCover?: boolean }) {
  const [rows, setRows] = useState<Entry[]>(initial);
  const set = (i: number, patch: Partial<Entry>) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  return (
    <fieldset className="space-y-3 rounded-xl border border-line p-4">
      <legend className="px-2 text-sm text-gold-soft">{label}</legend>
      <input type="hidden" name={name} value={JSON.stringify(rows)} />
      {rows.length === 0 && <p className="text-sm text-muted">Nothing here yet. This section stays hidden on the public page until you add something.</p>}
      {rows.map((r, i) => (
        <div key={i} className="space-y-2 rounded-lg bg-bg/50 p-3">
          <div className="grid gap-2 md:grid-cols-[120px_1fr_1fr]">
            <input value={r.year} onChange={(e) => set(i, { year: e.target.value })} placeholder="Year / date" aria-label="Year" className={adminInput} />
            <input value={r.title.bn} onChange={(e) => set(i, { title: { ...r.title, bn: e.target.value } })} placeholder="Title (বাংলা)" aria-label="Title Bengali" className={adminInput} />
            <input value={r.title.en} onChange={(e) => set(i, { title: { ...r.title, en: e.target.value } })} placeholder="Title (English)" aria-label="Title English" className={adminInput} />
          </div>
          <div className="grid gap-2 md:grid-cols-2">
            <textarea rows={2} value={r.description.bn} onChange={(e) => set(i, { description: { ...r.description, bn: e.target.value } })} placeholder="Details (বাংলা)" aria-label="Details Bengali" className={adminInput} />
            <textarea rows={2} value={r.description.en} onChange={(e) => set(i, { description: { ...r.description, en: e.target.value } })} placeholder="Details (English)" aria-label="Details English" className={adminInput} />
          </div>
          {withCover && (
            <UploadControl kind="image" label="Cover picture (optional)" value={r.cover ?? ""} onChange={(v) => set(i, { cover: v })} hint="JPG, PNG or WebP, up to 3 MB. Portrait (2:3) looks best." />
          )}
          <div className="flex flex-wrap items-center gap-2">
            <input value={r.url} onChange={(e) => set(i, { url: e.target.value })} placeholder="Link (optional, https://…)" aria-label="Link" className={`${adminInput} flex-1`} />
            <button type="button" onClick={() => setRows((x) => x.filter((_, j) => j !== i))} className={adminBtnOutline}>Remove</button>
            <button type="button" disabled={i === 0} onClick={() => setRows((x) => { const n = [...x]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; return n; })} className={adminBtnOutline} aria-label="Move up">↑</button>
            <button type="button" disabled={i === rows.length - 1} onClick={() => setRows((x) => { const n = [...x]; [n[i + 1], n[i]] = [n[i], n[i + 1]]; return n; })} className={adminBtnOutline} aria-label="Move down">↓</button>
          </div>
        </div>
      ))}
      <button type="button" onClick={() => setRows((r) => [...r, blank()])} className={adminBtnOutline}>+ Add item</button>
    </fieldset>
  );
}
