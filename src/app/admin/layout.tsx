import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/playfair-display";
import "@fontsource-variable/noto-serif-bengali";
import "@fontsource/noto-sans-bengali/400.css";
import "@fontsource/noto-sans-bengali/500.css";
import "../globals.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { default: "Admin | Kolomkotha", template: "%s | Admin" }, robots: { index: false, follow: false } };
export const viewport: Viewport = { themeColor: "#171719", colorScheme: "dark" };

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
