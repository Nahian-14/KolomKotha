import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const subscriberSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    locale: { type: String, enum: ["bn", "en"], default: "bn" },
    status: { type: String, enum: ["active", "unsubscribed"], default: "active" },
  },
  { timestamps: true },
);

export type SubscriberDoc = InferSchemaType<typeof subscriberSchema>;

export const Subscriber: Model<SubscriberDoc> =
  (mongoose.models.Subscriber as Model<SubscriberDoc> | undefined) ??
  mongoose.model<SubscriberDoc>("Subscriber", subscriberSchema);
