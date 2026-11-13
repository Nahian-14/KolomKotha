import type { SessionUser } from "./types";

/**
 * DEVELOPMENT-ONLY helper so the signed-in screens can be previewed without a
 * Firebase project: set DEV_FAKE_USER=customer|admin together with
 * USE_SAMPLE_DATA=true. It is hard-disabled unless NODE_ENV is "development".
 */
export function devFakeUser(): SessionUser | null {
  if (process.env.NODE_ENV !== "development") return null;
  if (process.env.USE_SAMPLE_DATA !== "true") return null;
  const kind = process.env.DEV_FAKE_USER;
  if (kind !== "customer" && kind !== "admin") return null;
  return {
    id: "000000000000000000000001",
    uid: "dev-user",
    email: `dev-${kind}@example.com`,
    name: kind === "admin" ? "Dev Admin" : "Dev Reader",
    role: kind,
    locale: "bn",
    emailVerified: true,
  };
}
