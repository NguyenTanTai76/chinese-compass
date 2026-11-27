import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-url";
export default function sitemap(): MetadataRoute.Sitemap {
  const origin = siteUrl();
  return origin ? ["/", "/privacy", "/status"].map(path => ({ url: origin + path })) : [];
}
