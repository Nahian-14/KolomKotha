import { z } from "zod";

export const paymentSchema = z.object({
  orderNumber: z.string().regex(/^KK-[A-Z0-9]{6}$/),
  method: z.enum(["bkash", "nagad", "bank", "other"]),
  transactionId: z
    .string()
    .trim()
    .min(1, "required")
    .max(60, "tooLong")
    .regex(/^[A-Za-z0-9\-_/. ]+$/, "invalid"),
  payerNumber: z.string().trim().min(1, "required").max(40, "tooLong"),
  note: z.string().trim().max(500, "tooLong").optional().default(""),
});

export const reviewSchema = z.object({
  slug: z.string().min(1).max(120),
  rating: z.coerce.number().int().min(1, "required").max(5, "required"),
  text: z.string().trim().max(2000, "tooLong").optional().default(""),
});

export const profileSchema = z.object({
  name: z.string().trim().min(1, "required").max(120, "tooLong"),
  phone: z.string().trim().max(30, "tooLong").optional().default(""),
  locale: z.enum(["bn", "en"]),
});
