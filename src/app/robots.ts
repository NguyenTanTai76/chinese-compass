import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-url";
export default function robots(): MetadataRoute.Robots {
  const origin = siteUrl();
  return { rules: { userAgent: "*", allow: ["/$", "/privacy$", "/status$", "/_next/static/", "/icon-512.png", "/sitemap.xml"], disallow: "/" },
    ...(origin ? { sitemap: `${origin}/sitemap.xml` } : {}) };
}
