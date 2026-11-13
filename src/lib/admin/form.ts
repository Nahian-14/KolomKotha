import "server-only";
import type { Bilingual } from "@/types/content";

export type AdminState = { ok?: boolean; error?: string; message?: string };

export const text = (fd: FormData, name: string, max = 5000) => String(fd.get(name) ?? "").trim().slice(0, max);
export const bi = (fd: FormData, name: string, max = 5000): Bilingual => ({ bn: text(fd, `${name}_bn`, max), en: text(fd, `${name}_en`, max) });
export const flag = (fd: FormData, name: string) => fd.get(name) === "on";

/** "249.50" (taka) → 24950 (poisha). Returns null for invalid input. */
export function toMinor(input: string): number | null {
  const v = input.trim().replace(/,/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(v)) return null;
  return Math.round(Number(v) * 100);
}
export const fromMinor = (n: number | null | undefined) => (n == null ? "" : (n / 100).toFixed(2).replace(/\.00$/, ""));

export function toSlug(input: string): string {
  return input.trim().toLowerCase().replace(/[^a-z0-9ঀ-৿]+/g, "-").replace(/^-+|-+$/g, "");
}

export const isHttpUrl = (v: string) => {
  try {
    const u = new URL(v);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
};

/** Mongo duplicate-key error → friendly text. */
export const isDuplicate = (e: unknown) => (e as { code?: number })?.code === 11000;
export const errMsg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong");
