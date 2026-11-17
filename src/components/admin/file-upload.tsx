"use client";

import { useState } from "react";
import { parseRef } from "@/lib/storage/refs";
import { adminInput } from "./admin-form";

const EXT = { image: ["jpg", "jpeg", "png", "webp"], epub: ["epub"] };
const MAX = { image: 3, epub: 30 }; // MB, mirrored on the server

export const previewUrl = (value: string) => {
  const id = parseRef(value);
  return id ? `/api/media/${id}` : value;
};

async function call(action: string, init: RequestInit, query = "") {
  const res = await fetch(`/api/admin/upload?action=${action}${query}`, { credentials: "same-origin", ...init });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Upload failed.");
  return data;
}

/** The picker + progress + preview, controlled by the parent. */
export function UploadControl({
  label, kind, value, onChange, name, hint,
}: { label?: string; kind: "image" | "epub"; value: string; onChange: (v: string) => void; name?: string; hint?: string }) {
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");

  async function onFile(file: File | undefined) {
    if (!file) return;
    setError("");
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!EXT[kind].includes(ext)) return setError(`Please choose a ${EXT[kind].join("/").toUpperCase()} file.`);
    if (file.size > MAX[kind] * 1024 * 1024) return setError(`File is too large (max ${MAX[kind]} MB).`);
    try {
      setProgress(0);
      const { id, chunkBytes } = await call("init", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, filename: file.name, size: file.size }) });
      const total = Math.ceil(file.size / chunkBytes);
      for (let n = 0; n < total; n++) {
        const piece = file.slice(n * chunkBytes, (n + 1) * chunkBytes);
        await call("chunk", { method: "POST", headers: { "Content-Type": "application/octet-stream" }, body: piece }, `&id=${id}&n=${n}`);
        setProgress(Math.round(((n + 1) / total) * 100));
      }
      const done = await call("finalize", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
      onChange(done.ref);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setProgress(null);
    }
  }

  return (
    <div className="space-y-1.5">
      {label && <span className="text-sm text-muted">{label}</span>}
      <div className="flex flex-wrap items-start gap-3">
        {kind === "image" && value && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={previewUrl(value)} alt="" className="h-24 w-16 rounded border border-line object-cover" />
        )}
        <div className="min-w-0 flex-1 space-y-2">
          <input type="file" accept={kind === "epub" ? ".epub,application/epub+zip" : "image/jpeg,image/png,image/webp"} onChange={(e) => onFile(e.target.files?.[0])} className="block w-full text-sm text-muted file:mr-3 file:rounded-lg file:border file:border-line file:bg-surface file:px-3 file:py-1.5 file:text-ivory" />
          <input name={name} value={value} onChange={(e) => onChange(e.target.value)} readOnly={kind === "epub"} placeholder={kind === "image" ? "or paste an image URL" : "No file uploaded"} className={adminInput} aria-label={label ?? "File"} />
          {progress !== null && <div className="h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full bg-gold" style={{ width: `${progress}%` }} /></div>}
          {value && <button type="button" onClick={() => onChange("")} className="text-xs text-muted underline">Remove</button>}
          {error && <p role="alert" className="text-xs text-[#e58b7b]">{error}</p>}
          {hint && <p className="text-xs text-muted/70">{hint}</p>}
        </div>
      </div>
    </div>
  );
}

/** Uploads to the site's own database in 2 MB pieces and stores the reference in a form field. */
export function FileUpload({
  name, label, kind, initial, hint,
}: { name: string; label: string; kind: "image" | "epub"; initial: string; hint?: string }) {
  const [value, setValue] = useState(initial);
  return <UploadControl name={name} label={label} kind={kind} value={value} onChange={setValue} hint={hint} />;
}
