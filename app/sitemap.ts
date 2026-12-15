import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { getAllCarSlugs, getBrandsWithCounts, getCategoriesWithCounts } from "@/lib/queries/catalog";
import { getAllCmsPages, getAllPostSlugs } from "@/lib/queries/content";
import { absoluteUrl, mediaUrl } from "@/lib/url";

export const revalidate = 3600;

type Entry = MetadataRoute.Sitemap[number];

/**
 * One URL per page. The language is a visitor setting kept in a cookie, so
 * each page appears once, as the URL Google crawls (English).
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [cars, brands, categories, posts, pages, metas] = await Promise.all([
    getAllCarSlugs(),
    getBrandsWithCounts(),
    getCategoriesWithCounts(),
    getAllPostSlugs(),
    getAllCmsPages(),
    prisma.metadata.findMany(),
  ]);

  const out: MetadataRoute.Sitemap = [];
  const add = (path: string, opts: { lastModified?: Date; images?: (string | null | undefined)[]; priority?: number }) => {
    const images = (opts.images || []).filter(Boolean).map((src) => absoluteUrl(mediaUrl(src)));
    const entry: Entry = {
      url: absoluteUrl(path),
      lastModified: opts.lastModified,
      priority: opts.priority,
      images: images.length ? images : undefined,
    };
    out.push(entry);
  };

  const meta = new Map(metas.map((m) => [m.page, m]));
  const listing = (key: string, path: string, priority: number) => {
    const m = meta.get(key);
    if (m?.noindex) return;
    add(path, { lastModified: m?.updatedAt, priority });
  };

  listing("HOME", "/", 1);
  listing("CARS", "/cars", 0.9);
  listing("BRANDS", "/brands", 0.7);
  listing("CATEGORIES", "/categories", 0.7);
  listing("RENT_WITH_DRIVER", "/car-with-driver", 0.8);
  listing("BLOGS", "/blog", 0.6);
  listing("CONTACT", "/company/contact", 0.5);

  for (const p of pages) {
    const path =
      p.systemKey === "about"
        ? "/company/about"
        : p.systemKey && ["privacy-policy", "terms-conditions", "terms-of-use"].includes(p.systemKey)
          ? `/legal/${p.systemKey}`
          : p.systemKey
            ? null
            : `/${p.slug}`;
    if (!path) continue;
    add(path, { lastModified: p.updatedAt, priority: path.startsWith("/legal") ? 0.2 : 0.5 });
  }

  for (const c of cars) {
    add(`/cars/${c.slug}`, { lastModified: c.updatedAt, images: c.images.map((i) => i.url), priority: 0.8 });
  }
  for (const b of brands) {
    add(`/brands/${b.slug}`, { lastModified: b.updatedAt, priority: 0.7 });
  }
  for (const c of categories) {
    add(`/categories/${c.slug}`, { lastModified: c.updatedAt, priority: 0.7 });
  }
  for (const p of posts) {
    add(`/blog/${p.slug}`, { lastModified: p.updatedAt, images: [p.cover], priority: 0.5 });
  }

  return out;
}
