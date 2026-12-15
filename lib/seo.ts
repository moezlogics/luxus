import "server-only";
import type { Metadata } from "next";
import { getSiteSettings } from "@/lib/queries/site";
import { absoluteUrl, mediaUrl } from "@/lib/url";
import type { Locale } from "@/lib/i18n-content";

export type SeoInput = {
  locale: Locale;
  /** Locale-less path of the page, e.g. "/cars/bmw-x5-2024" */
  path: string;
  title: string;
  description?: string | null;
  keywords?: string | string[] | null;
  image?: string | null;
  /**
   * Kept for callers; no longer affects output. Each page has one URL and
   * crawlers always get English, so there is no Arabic URL to publish.
   */
  arabicReady?: boolean;
  /** Canonical path that intentionally differs from `path` (from the admin). */
  canonicalPath?: string | null;
  noindex?: boolean;
  type?: "website" | "article";
  publishedTime?: string;
  modifiedTime?: string;
};

const MAX_TITLE = 62;

export function plainText(html: string | null | undefined, max = 160): string {
  if (!html) return "";
  const text = html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return cut.slice(0, cut.lastIndexOf(" ") > 80 ? cut.lastIndexOf(" ") : cut.length).replace(/[,.;:\s]+$/, "") + "…";
}

export async function buildMetadata(input: SeoInput): Promise<Metadata> {
  const settings = await getSiteSettings();

  // One URL per page: the language is a visitor setting (cookie), so the
  // canonical is always the plain URL and no hreflang pair exists.
  const canonical = absoluteUrl(input.canonicalPath || input.path || "/");

  const suffix = settings.TITLE_SUFFIX || settings.SITE_NAME;
  const rawTitle = input.title.trim();
  const title =
    rawTitle.toLowerCase().includes(settings.SITE_NAME.toLowerCase()) || rawTitle.length + suffix.length + 3 > MAX_TITLE
      ? rawTitle
      : `${rawTitle} | ${suffix}`;

  const description = input.description ? plainText(input.description, 160) : undefined;
  const imageSrc = mediaUrl(input.image || settings.DEFAULT_OG_IMAGE || settings.logo);
  const image = absoluteUrl(imageSrc);
  const keywords = Array.isArray(input.keywords)
    ? input.keywords.filter(Boolean).join(", ")
    : input.keywords || undefined;

  const noindex = !!input.noindex;

  return {
    title: { absolute: title },
    description,
    keywords: keywords || undefined,
    alternates: { canonical },
    robots: noindex ? { index: false, follow: true } : { index: true, follow: true, "max-image-preview": "large" },
    openGraph: {
      type: input.type || "website",
      url: canonical,
      siteName: settings.SITE_NAME,
      title,
      description,
      locale: input.locale === "ar" ? "ar_AE" : "en_AE",
      images: [{ url: image }],
      ...(input.type === "article"
        ? { publishedTime: input.publishedTime, modifiedTime: input.modifiedTime }
        : {}),
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}
