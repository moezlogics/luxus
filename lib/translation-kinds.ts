import "server-only";
import { prisma } from "@/lib/prisma";
import { TAGS, type CacheTag } from "@/lib/cache";
import { carDisplayName } from "@/lib/car";
import { arabicValue, INDEX_FIELDS, isTranslated, type TranslatableKind } from "@/lib/i18n-content";

export type FieldType = "text" | "textarea" | "html" | "tiptap" | "list";
export type FieldDef = { key: string; label: string; type: FieldType; source?: string; required?: boolean };

type KindDef = {
  label: string;
  indexKind?: TranslatableKind;
  tags: CacheTag[];
  fields: FieldDef[];
  list: () => Promise<{ id: string; label: string; translations: unknown; updatedAt: Date; url?: string; en: Record<string, unknown> }[]>;
  get: (id: string) => Promise<{ id: string; label: string; translations: unknown; url?: string; en: Record<string, unknown> } | null>;
  save: (id: string, translations: object) => Promise<unknown>;
};

const SEO = [
  { key: "seo_title", label: "SEO title (max ~60 characters)", type: "text" },
  { key: "seo_description", label: "Meta description (max ~155 characters)", type: "textarea" },
] satisfies FieldDef[];

function pick(row: Record<string, any>, fields: FieldDef[]) {
  const en: Record<string, unknown> = {};
  for (const f of fields) en[f.key] = row[f.source || f.key];
  return en;
}

const carFields: FieldDef[] = [
  { key: "description", label: "Description", type: "html", required: true },
  ...SEO,
  { key: "highlights", label: "Highlights (one per line)", type: "list" },
  { key: "requirements", label: "Rental requirements (one per line)", type: "list", source: "requirments" },
];

const brandFields: FieldDef[] = [{ key: "description", label: "Description", type: "html", required: true }, ...SEO];

const categoryFields: FieldDef[] = [
  { key: "name", label: "Name", type: "text", required: true },
  { key: "description", label: "Description", type: "html", required: true },
  ...SEO,
];

const blogFields: FieldDef[] = [
  { key: "title", label: "Title", type: "text", required: true },
  { key: "info", label: "Summary (shown on cards)", type: "textarea" },
  { key: "content", label: "Article", type: "tiptap", required: true },
  ...SEO,
];

const pageFields: FieldDef[] = [
  { key: "title", label: "Title", type: "text", required: true },
  { key: "excerpt", label: "Summary", type: "textarea" },
  { key: "content", label: "Content", type: "html", required: true },
  ...SEO,
];

const metaFields: FieldDef[] = [
  { key: "title", label: "Page title", type: "text", required: true },
  { key: "description", label: "Meta description", type: "textarea", required: true },
  { key: "keywords", label: "Keywords", type: "text" },
];

const testimonialFields: FieldDef[] = [
  { key: "title", label: "Headline", type: "text" },
  { key: "body", label: "Review text", type: "textarea", required: true },
];

const carFeatureFields: FieldDef[] = [
  { key: "title", label: "Feature", type: "text", required: true },
  { key: "tags", label: "Details (one per line)", type: "list" },
];

const carFaqFields: FieldDef[] = [
  { key: "question", label: "Question", type: "text", required: true },
  { key: "answer", label: "Answer", type: "html", required: true },
];

export const KINDS: Record<string, KindDef> = {
  car: {
    label: "Cars",
    indexKind: "car",
    tags: [TAGS.cars],
    fields: carFields,
    list: async () =>
      (await prisma.car.findMany({ where: { deletedAt: null }, orderBy: { name: "asc" } })).map((c) => ({
        id: c.id,
        label: carDisplayName(c),
        translations: c.translations,
        updatedAt: c.updatedAt,
        url: `/cars/${c.slug}`,
        en: pick(c, carFields),
      })),
    get: async (id) => {
      const c = await prisma.car.findUnique({ where: { id } });
      return c && { id: c.id, label: carDisplayName(c), translations: c.translations, url: `/cars/${c.slug}`, en: pick(c, carFields) };
    },
    save: (id, translations) => prisma.car.update({ where: { id }, data: { translations } }),
  },
  carfaq: {
    label: "Car FAQs",
    tags: [TAGS.cars],
    fields: carFaqFields,
    list: async () =>
      (await prisma.carFaq.findMany({ include: { car: true }, orderBy: { createdAt: "asc" } }))
        .filter((f) => !f.car.deletedAt)
        .map((f) => ({
          id: f.id,
          label: `${carDisplayName(f.car)} · ${f.question}`,
          translations: f.translations,
          updatedAt: f.updatedAt,
          url: `/cars/${f.car.slug}`,
          en: pick(f, carFaqFields),
        })),
    get: async (id) => {
      const f = await prisma.carFaq.findUnique({ where: { id }, include: { car: true } });
      return f && { id: f.id, label: `${carDisplayName(f.car)} · ${f.question}`, translations: f.translations, url: `/cars/${f.car.slug}`, en: pick(f, carFaqFields) };
    },
    save: (id, translations) => prisma.carFaq.update({ where: { id }, data: { translations } }),
  },
  carfeature: {
    label: "Car features",
    tags: [TAGS.cars],
    fields: carFeatureFields,
    list: async () =>
      (await prisma.carFeature.findMany({ include: { car: true }, orderBy: { createdAt: "asc" } }))
        .filter((f) => !f.car.deletedAt)
        .map((f) => ({
          id: f.id,
          label: `${carDisplayName(f.car)} · ${f.title}`,
          translations: f.translations,
          updatedAt: f.updatedAt,
          url: `/cars/${f.car.slug}`,
          en: pick(f, carFeatureFields),
        })),
    get: async (id) => {
      const f = await prisma.carFeature.findUnique({ where: { id }, include: { car: true } });
      return f && { id: f.id, label: `${carDisplayName(f.car)} · ${f.title}`, translations: f.translations, url: `/cars/${f.car.slug}`, en: pick(f, carFeatureFields) };
    },
    save: (id, translations) => prisma.carFeature.update({ where: { id }, data: { translations } }),
  },
  brand: {
    label: "Brands",
    indexKind: "brand",
    tags: [TAGS.brands],
    fields: brandFields,
    list: async () =>
      (await prisma.carBrand.findMany({ where: { deletedAt: null }, orderBy: { name: "asc" } })).map((b) => ({
        id: b.id,
        label: b.name,
        translations: b.translations,
        updatedAt: b.updatedAt,
        url: `/brands/${b.slug}`,
        en: pick(b, brandFields),
      })),
    get: async (id) => {
      const b = await prisma.carBrand.findUnique({ where: { id } });
      return b && { id: b.id, label: b.name, translations: b.translations, url: `/brands/${b.slug}`, en: pick(b, brandFields) };
    },
    save: (id, translations) => prisma.carBrand.update({ where: { id }, data: { translations } }),
  },
  category: {
    label: "Categories",
    indexKind: "category",
    tags: [TAGS.categories],
    fields: categoryFields,
    list: async () =>
      (await prisma.carCategory.findMany({ where: { deletedAt: null }, orderBy: { name: "asc" } })).map((c) => ({
        id: c.id,
        label: c.name,
        translations: c.translations,
        updatedAt: c.updatedAt,
        url: `/categories/${c.slug}`,
        en: pick(c, categoryFields),
      })),
    get: async (id) => {
      const c = await prisma.carCategory.findUnique({ where: { id } });
      return c && { id: c.id, label: c.name, translations: c.translations, url: `/categories/${c.slug}`, en: pick(c, categoryFields) };
    },
    save: (id, translations) => prisma.carCategory.update({ where: { id }, data: { translations } }),
  },
  blog: {
    label: "Blog posts",
    indexKind: "blog",
    tags: [TAGS.blog],
    fields: blogFields,
    list: async () =>
      (await prisma.blog.findMany({ orderBy: { createdAt: "desc" } })).map((b) => ({
        id: b.id,
        label: b.title,
        translations: b.translations,
        updatedAt: b.updatedAt,
        url: `/blog/${b.slug}`,
        en: { title: b.title, info: b.info, seo_title: b.seo_title, seo_description: b.seo_description },
      })),
    get: async (id) => {
      const b = await prisma.blog.findUnique({ where: { id } });
      return b && { id: b.id, label: b.title, translations: b.translations, url: `/blog/${b.slug}`, en: pick(b, blogFields) };
    },
    save: (id, translations) => prisma.blog.update({ where: { id }, data: { translations } }),
  },
  page: {
    label: "Pages",
    indexKind: "page",
    tags: [TAGS.pages],
    fields: pageFields,
    list: async () =>
      (await prisma.page.findMany({ where: { deletedAt: null }, orderBy: { title: "asc" } })).map((p) => ({
        id: p.id,
        label: p.title,
        translations: p.translations,
        updatedAt: p.updatedAt,
        en: { title: p.title, excerpt: p.excerpt, seo_title: p.seo_title, seo_description: p.seo_description },
      })),
    get: async (id) => {
      const p = await prisma.page.findUnique({ where: { id } });
      return p && { id: p.id, label: p.title, translations: p.translations, en: pick(p, pageFields) };
    },
    save: (id, translations) => prisma.page.update({ where: { id }, data: { translations } }),
  },
  metadata: {
    label: "Page titles & descriptions",
    indexKind: "metadata",
    tags: [TAGS.metadata],
    fields: metaFields,
    list: async () =>
      (await prisma.metadata.findMany({ orderBy: { page: "asc" } })).map((m) => ({
        id: m.id,
        label: m.page,
        translations: m.translations,
        updatedAt: m.updatedAt,
        en: pick(m, metaFields),
      })),
    get: async (id) => {
      const m = await prisma.metadata.findUnique({ where: { id } });
      return m && { id: m.id, label: m.page, translations: m.translations, en: pick(m, metaFields) };
    },
    save: (id, translations) => prisma.metadata.update({ where: { id }, data: { translations } }),
  },
  testimonial: {
    label: "Reviews",
    indexKind: "testimonial",
    tags: [TAGS.testimonials],
    fields: testimonialFields,
    list: async () =>
      (await prisma.testimonial.findMany({ orderBy: { sortOrder: "asc" } })).map((t) => ({
        id: t.id,
        label: t.authorName,
        translations: t.translations,
        updatedAt: t.updatedAt,
        en: pick(t, testimonialFields),
      })),
    get: async (id) => {
      const t = await prisma.testimonial.findUnique({ where: { id } });
      return t && { id: t.id, label: t.authorName, translations: t.translations, en: pick(t, testimonialFields) };
    },
    save: (id, translations) => prisma.testimonial.update({ where: { id }, data: { translations } }),
  },
};

export function translationStatus(kind: string, row: { translations: unknown }): "done" | "partial" | "missing" {
  const def = KINDS[kind];
  const entity = { translations: row.translations } as Record<string, unknown>;
  const required = def.indexKind ? INDEX_FIELDS[def.indexKind] : def.fields.filter((f) => f.required).map((f) => f.key);
  const done = def.indexKind ? isTranslated(def.indexKind, entity) : required.every((k) => arabicValue(entity, k) !== undefined);
  if (done) return "done";
  return def.fields.some((f) => arabicValue(entity, f.key) !== undefined) ? "partial" : "missing";
}
