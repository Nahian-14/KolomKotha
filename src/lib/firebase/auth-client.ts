import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { clientAuth } from "./client";

export type AuthErrorKey =
  | "invalidCredential"
  | "emailInUse"
  | "weakPassword"
  | "tooMany"
  | "network"
  | "popupClosed"
  | "suspended"
  | "generic"
  | "unavailable";

/** Maps Firebase / server errors to our translated message keys. */
export function authErrorKey(error: unknown): AuthErrorKey {
  const code = (error as { code?: string; message?: string } | null)?.code ?? "";
  if (["auth/invalid-credential", "auth/wrong-password", "auth/user-not-found", "auth/invalid-email"].includes(code)) return "invalidCredential";
  if (code === "auth/email-already-in-use") return "emailInUse";
  if (code === "auth/weak-password") return "weakPassword";
  if (code === "auth/too-many-requests") return "tooMany";
  if (code === "auth/network-request-failed") return "network";
  if (["auth/popup-closed-by-user", "auth/cancelled-popup-request"].includes(code)) return "popupClosed";
  const message = (error as { message?: string } | null)?.message;
  if (message === "suspended") return "suspended";
  if (message === "unavailable") return "unavailable";
  return "generic";
}

/** Sends the Firebase ID token to our server, which sets the httpOnly session cookie. */
async function exchangeToken(user: User): Promise<void> {
  const idToken = await user.getIdToken(true);
  const res = await fetch("/api/auth/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  });
  if (res.ok) return;
  const body = (await res.json().catch(() => ({}))) as { error?: string };
  throw new Error(body.error ?? "generic");
}

export class EmailNotVerifiedError extends Error {
  constructor(public user: User) {
    super("email_not_verified");
  }
}

export async function signInWithEmail(email: string, password: string): Promise<void> {
  const { user } = await signInWithEmailAndPassword(clientAuth(), email, password);
  if (!user.emailVerified) throw new EmailNotVerifiedError(user);
  await exchangeToken(user);
}

export async function signInWithGoogle(): Promise<void> {
  const { user } = await signInWithPopup(clientAuth(), new GoogleAuthProvider());
  await exchangeToken(user);
}

export async function registerWithEmail(name: string, email: string, password: string, lang: string): Promise<void> {
  const { user } = await createUserWithEmailAndPassword(clientAuth(), email, password);
  await updateProfile(user, { displayName: name });
  await sendEmailVerification(user, { url: `${window.location.origin}/${lang}/login` });
  // Not signed in on our site until the email is verified.
  await signOut(clientAuth());
}

export async function resendVerification(user: User, lang: string): Promise<void> {
  await sendEmailVerification(user, { url: `${window.location.origin}/${lang}/login` });
}

export async function sendReset(email: string, lang: string): Promise<void> {
  await sendPasswordResetEmail(clientAuth(), email, { url: `${window.location.origin}/${lang}/login` });
}

export async function logout(): Promise<void> {
  await fetch("/api/auth/logout", { method: "POST" });
  await signOut(clientAuth()).catch(() => undefined);
}
