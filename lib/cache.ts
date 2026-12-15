import "server-only";
import { revalidateTag } from "next/cache";

/**
 * Cache tags used by the public site. Every query in lib/queries is tagged
 * with one of these, and every admin write calls `invalidate()` with the
 * tags it touched.
 */
export const TAGS = {
  cars: "cars",
  brands: "brand",
  categories: "category",
  blog: "blog",
  pages: "pages",
  settings: "settings",
  contacts: "contact",
  faq: "faq",
  hero: "home-hero",
  sections: "home-sections",
  metadata: "metadata",
  testimonials: "testimonials",
  redirects: "redirects",
} as const;

export type CacheTag = (typeof TAGS)[keyof typeof TAGS];

/**
 * Expire tags immediately.
 *
 * Next 16's `revalidateTag(tag, "max")` is stale-while-revalidate: the next
 * visitor still gets the old (possibly 404) render. That is why freshly
 * published blog posts returned 404 until a second refresh. `{ expire: 0 }`
 * makes the very next request render fresh data.
 */
export function invalidate(...tags: CacheTag[]) {
  for (const tag of new Set(tags)) {
    revalidateTag(tag, { expire: 0 });
  }
}
