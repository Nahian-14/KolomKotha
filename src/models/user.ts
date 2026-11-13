import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

/**
 * Account profile. Passwords are NOT stored here: Firebase Authentication
 * owns credentials. We keep the Firebase uid as the link.
 */
const userSchema = new Schema(
  {
    firebaseUid: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, default: "", trim: true, maxlength: 120 },
    phone: { type: String, default: "", trim: true, maxlength: 30 },
    emailVerified: { type: Boolean, default: false },
    /** Only ever set to "admin" by the server (ADMIN_BOOTSTRAP_EMAIL or the admin dashboard). */
    role: { type: String, enum: ["customer", "admin"], default: "customer" },
    status: { type: String, enum: ["active", "suspended"], default: "active" },
    locale: { type: String, enum: ["bn", "en"], default: "bn" },
    notifications: {
      newBooks: { type: Boolean, default: true },
      orderUpdates: { type: Boolean, default: true },
    },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true },
);

userSchema.index({ createdAt: -1 });

export type UserDoc = InferSchemaType<typeof userSchema>;

export const User: Model<UserDoc> =
  (mongoose.models.User as Model<UserDoc> | undefined) ??
  mongoose.model<UserDoc>("User", userSchema);
