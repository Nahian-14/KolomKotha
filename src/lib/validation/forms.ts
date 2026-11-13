import { z } from "zod";
import type { FieldError } from "@/types/forms";

const email = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "required")
  .max(254, "tooLong")
  .pipe(z.email("invalidEmail"));

export const newsletterSchema = z.object({ email });

export const contactSchema = z.object({
  name: z.string().trim().min(1, "required").max(120, "tooLong"),
  email,
  subject: z.string().trim().max(200, "tooLong").optional().default(""),
  message: z.string().trim().min(1, "required").max(5000, "tooLong"),
});

/** Turns zod issues into { field: "required" | "invalidEmail" | "tooLong" }. */
export function fieldErrors(error: z.ZodError): Partial<Record<string, FieldError>> {
  const out: Partial<Record<string, FieldError>> = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? "form");
    if (out[field]) continue;
    const code = issue.message as FieldError;
    out[field] = ["required", "invalidEmail", "tooLong", "invalid"].includes(code) ? code : "required";
  }
  return out;
}
