import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/url";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Filtered and searched listings are canonicalised to the clean list;
        // keeping crawlers out saves crawl budget for real pages.
        disallow: ["/admin", "/api/", "/*?*q=", "/*?*sort=", "/*?*maxPrice=", "/*?*seats="],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
