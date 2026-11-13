import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { connectToDatabase } from "@/lib/db/mongoose";
import { RateLimit } from "@/models/rate-limit";

/**
 * Fixed-window rate limiter backed by MongoDB (shared by all serverless
 * instances). Returns true if the call is allowed.
 */
export async function rateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<boolean> {
  await connectToDatabase();
  const bucket = Math.floor(Date.now() / (windowSeconds * 1000));
  const bucketKey = `${key}:${bucket}`;
  const expiresAt = new Date((bucket + 1) * windowSeconds * 1000 + 60_000);

  const bump = () =>
    RateLimit.findOneAndUpdate(
      { key: bucketKey },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt } },
      { upsert: true, returnDocument: "after" },
    );

  let doc;
  try {
    doc = await bump();
  } catch (error) {
    // Two requests created the bucket at the same instant: retry once.
    if ((error as { code?: number }).code !== 11000) throw error;
    doc = await bump();
  }
  return (doc?.count ?? 1) <= limit;
}

/** Best-effort client IP (behind Vercel's proxy the first x-forwarded-for entry). */
export async function getClientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

/** One-way salted hash so we never store raw IP addresses. */
export function hashIp(ip: string): string {
  return createHash("sha256")
    .update(`${process.env.AUTH_SECRET ?? "kolomkotha"}:${ip}`)
    .digest("hex")
    .slice(0, 32);
}
