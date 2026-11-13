import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components is intentionally left off for now. It forces every
  // database/session read into <Suspense> or `use cache`, which adds friction
  // for the auth, cart and admin phases. Revisit once the app is feature-complete.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Keep the Firebase Admin SDK out of the bundle (it uses Node-only modules).
  serverExternalPackages: ["firebase-admin", "@google-cloud/storage"],
  images: {
    remotePatterns: [],
  },
};

export default nextConfig;
