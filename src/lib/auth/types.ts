import type { Locale } from "@/config/site";

/** The signed-in person, as seen by server code. Never includes secrets. */
export type SessionUser = {
  id: string;
  uid: string;
  email: string;
  name: string;
  role: "customer" | "admin";
  locale: Locale;
  emailVerified: boolean;
};
