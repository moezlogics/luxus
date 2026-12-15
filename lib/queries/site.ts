import "server-only";
import { unstable_cache } from "next/cache";
import { ContactType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { TAGS } from "@/lib/cache";
import { parseSettings, type SiteSettings } from "@/lib/settings";

export const getSiteSettings = unstable_cache(
  async (): Promise<SiteSettings> => {
    const rows = await prisma.keyValuePair.findMany({ where: { deletedAt: null } });
    const map: Record<string, string> = {};
    for (const r of rows) map[r.key] = r.value;
    return parseSettings(map);
  },
  ["site-settings-v3"],
  { tags: [TAGS.settings], revalidate: 3600 },
);

export type ContactInfo = {
  phone: string | null;
  phoneLabel: string | null;
  whatsapp: string | null;
  email: string | null;
  all: { id: string; title: string; value: string; type: ContactType }[];
};

export const getContactInfo = unstable_cache(
  async (): Promise<ContactInfo> => {
    const rows = await prisma.contact.findMany({ where: { enabled: true }, orderBy: { createdAt: "asc" } });
    const first = (t: ContactType) => rows.find((r) => r.type === t);
    return {
      phone: first(ContactType.PHONE)?.value ?? null,
      phoneLabel: first(ContactType.PHONE)?.title ?? null,
      whatsapp: first(ContactType.WHATSAPP)?.value ?? null,
      email: first(ContactType.EMAIL)?.value ?? null,
      all: rows.map((r) => ({ id: r.id, title: r.title, value: r.value, type: r.type })),
    };
  },
  ["contact-info-v2"],
  { tags: [TAGS.contacts], revalidate: 3600 },
);

export const getPageMeta = unstable_cache(
  async (page: string) => prisma.metadata.findUnique({ where: { page: page.toUpperCase() } }),
  ["page-meta-v2"],
  { tags: [TAGS.metadata], revalidate: 3600 },
);

export const getActiveRedirect = unstable_cache(
  async (source: string) => prisma.redirect.findFirst({ where: { source, isActive: true } }),
  ["redirect-by-source"],
  { tags: [TAGS.redirects], revalidate: 3600 },
);

export async function recordRedirectHit(id: string) {
  try {
    await prisma.redirect.update({ where: { id }, data: { hits: { increment: 1 }, lastHitAt: new Date() } });
  } catch {
    // Counting hits must never break a redirect.
  }
}
