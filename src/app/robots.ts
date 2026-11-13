import type { MetadataRoute } from "next";
import { locales, siteConfig } from "@/config/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: [
          "/api/",
          ...locales.flatMap((l) =>
            ["admin", "account", "library", "read", "checkout", "cart"].map((p) => `/${l}/${p}`),
          ),
        ] }],
    sitemap: `${siteConfig.url}/sitemap.xml`,
  };
}
