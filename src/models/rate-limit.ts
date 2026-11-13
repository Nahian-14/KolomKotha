import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

/**
 * Fixed-window rate limit counters stored in MongoDB, so limits hold across
 * serverless instances (an in-memory counter would not). Documents delete
 * themselves via the TTL index on `expiresAt`.
 */
const rateLimitSchema = new Schema({
  key: { type: String, required: true, unique: true },
  count: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true },
});

rateLimitSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type RateLimitDoc = InferSchemaType<typeof rateLimitSchema>;

export const RateLimit: Model<RateLimitDoc> =
  (mongoose.models.RateLimit as Model<RateLimitDoc> | undefined) ??
  mongoose.model<RateLimitDoc>("RateLimit", rateLimitSchema);
