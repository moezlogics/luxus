import "server-only";
import { unstable_cache } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { TAGS } from "@/lib/cache";

const BLOG_LIST_SELECT = {
  id: true,
  slug: true,
  title: true,
  info: true,
  cover: true,
  tags: true,
  createdAt: true,
  publishedAt: true,
  updatedAt: true,
  translations: true,
} satisfies Prisma.BlogSelect;

export const listBlogPosts = unstable_cache(
  async (page: number, perPage: number, q?: string) => {
    const where: Prisma.BlogWhereInput = { draft: false };
    if (q) {
      where.OR = [
        { title: { contains: q, mode: "insensitive" } },
        { info: { contains: q, mode: "insensitive" } },
        { tags: { has: q.toLowerCase() } },
      ];
    }
    const [posts, total] = await Promise.all([
      prisma.blog.findMany({
        where,
        select: BLOG_LIST_SELECT,
        orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
        skip: (page - 1) * perPage,
        take: perPage,
      }),
      prisma.blog.count({ where }),
    ]);
    return { posts, total, pages: Math.max(1, Math.ceil(total / perPage)) };
  },
  ["blog-list-v2"],
  { tags: [TAGS.blog], revalidate: 3600 },
);

export const getLatestPosts = unstable_cache(
  async (take: number) =>
    prisma.blog.findMany({
      where: { draft: false },
      select: BLOG_LIST_SELECT,
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      take,
    }),
  ["blog-latest-v2"],
  { tags: [TAGS.blog], revalidate: 3600 },
);

export const getBlogPost = unstable_cache(
  async (slug: string) => prisma.blog.findFirst({ where: { slug, draft: false } }),
  ["blog-post-v2"],
  { tags: [TAGS.blog], revalidate: 3600 },
);

export const getRelatedPosts = unstable_cache(
  async (slug: string, tags: string[]) => {
    const related = tags.length
      ? await prisma.blog.findMany({
          where: { draft: false, slug: { not: slug }, tags: { hasSome: tags } },
          select: BLOG_LIST_SELECT,
          orderBy: { createdAt: "desc" },
          take: 3,
        })
      : [];
    if (related.length < 3) {
      const extra = await prisma.blog.findMany({
        where: { draft: false, slug: { notIn: [slug, ...related.map((r) => r.slug)] } },
        select: BLOG_LIST_SELECT,
        orderBy: { createdAt: "desc" },
        take: 3 - related.length,
      });
      related.push(...extra);
    }
    return related;
  },
  ["blog-related-v2"],
  { tags: [TAGS.blog], revalidate: 3600 },
);

export const getAllPostSlugs = unstable_cache(
  async () =>
    prisma.blog.findMany({
      where: { draft: false },
      select: { slug: true, updatedAt: true, translations: true, cover: true },
    }),
  ["blog-slugs-v2"],
  { tags: [TAGS.blog], revalidate: 3600 },
);

export const getCmsPageBySlug = unstable_cache(
  async (slug: string) =>
    prisma.page.findFirst({ where: { slug, isPublished: true, deletedAt: null, systemKey: null } }),
  ["cms-page-slug-v2"],
  { tags: [TAGS.pages], revalidate: 3600 },
);

export const getSystemPage = unstable_cache(
  async (systemKey: string) => prisma.page.findFirst({ where: { systemKey, deletedAt: null } }),
  ["cms-page-system-v2"],
  { tags: [TAGS.pages], revalidate: 3600 },
);

export const getAllCmsPages = unstable_cache(
  async () =>
    prisma.page.findMany({
      where: { isPublished: true, deletedAt: null },
      select: { slug: true, systemKey: true, updatedAt: true, translations: true, title: true },
    }),
  ["cms-pages-all-v2"],
  { tags: [TAGS.pages], revalidate: 3600 },
);

export const getFaqs = unstable_cache(
  async () => prisma.faq.findMany({ where: { isEnabled: true }, orderBy: { createdAt: "asc" } }),
  ["faqs-v2"],
  { tags: [TAGS.faq], revalidate: 3600 },
);

export const getTestimonials = unstable_cache(
  async () =>
    prisma.testimonial.findMany({
      where: { isPublished: true },
      orderBy: [{ sortOrder: "asc" }, { reviewDate: "desc" }],
      include: { car: { select: { slug: true, name: true, model: true } } },
    }),
  ["testimonials-v2"],
  { tags: [TAGS.testimonials], revalidate: 3600 },
);

export const getHomeHero = unstable_cache(
  async () => prisma.homeHero.findFirst({ orderBy: { updatedAt: "desc" } }),
  ["home-hero-v2"],
  { tags: [TAGS.hero], revalidate: 3600 },
);

export const getHomeSections = unstable_cache(
  async () =>
    prisma.homePageSection.findMany({
      where: { isVisible: true, deletedAt: null },
      orderBy: { order: "asc" },
    }),
  ["home-sections-v2"],
  { tags: [TAGS.sections], revalidate: 3600 },
);
