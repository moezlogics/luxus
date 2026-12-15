import "server-only";
import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { KINDS, type FieldDef } from "@/lib/translation-kinds";
import { arabicValue } from "@/lib/i18n-content";

/**
 * Work list for the free machine translation that runs in the admin's
 * browser (Chrome's built-in translator, see lib/browser-translator.ts).
 *
 * A field needs translating when it has English text and either
 *  - has no Arabic text yet, or
 *  - was machine-translated before (`translations.ar_auto[field]` holds a
 *    hash of the English it was made from) and the English has changed.
 * Arabic written or edited by a person has no `ar_auto` entry and is never
 * overwritten.
 */

/** Content types the bulk translator offers, in the order it works through them. */
export const AUTO_KINDS = ["car", "carfeature", "carfaq", "brand", "category", "page", "testimonial", "metadata", "blog"] as const;
const CAR_KINDS = ["car", "carfeature", "carfaq"] as const;

export type PendingField = { key: string; type: FieldDef["type"]; en: unknown; hash: string };
export type PendingItem = { kind: string; id: string; label: string; fields: PendingField[] };

export function sourceHash(value: unknown) {
  return createHash("sha1").update(JSON.stringify(value ?? null)).digest("hex").slice(0, 12);
}

function hasText(v: unknown): boolean {
  if (v == null) return false;
  if (typeof v === "string") return /[A-Za-z]/.test(v.replace(/<[^>]*>/g, " "));
  if (Array.isArray(v)) return v.some(hasText);
  if (typeof v === "object") return JSON.stringify(v).match(/"text":"[^"]*[A-Za-z]/) !== null;
  return false;
}

export function pendingFields(kind: string, row: { translations: unknown; en: Record<string, unknown> }): PendingField[] {
  const def = KINDS[kind];
  if (!def) return [];
  const t = (row.translations && typeof row.translations === "object" ? row.translations : {}) as Record<string, any>;
  const auto = (t.ar_auto ?? {}) as Record<string, string>;
  const entity = { translations: row.translations };
  const out: PendingField[] = [];
  for (const f of def.fields) {
    const en = row.en[f.key];
    if (!hasText(en)) continue;
    const hash = sourceHash(en);
    const translated = arabicValue(entity, f.key) !== undefined;
    if (!translated || (auto[f.key] && auto[f.key] !== hash)) out.push({ key: f.key, type: f.type, en, hash });
  }
  return out;
}

/** Items with at least one field to translate. `carId` limits the list to one car, its features and FAQs. */
export async function pendingItems(kinds: readonly string[], carId?: string): Promise<PendingItem[]> {
  let carUrl: string | undefined;
  if (carId) {
    const car = await prisma.car.findUnique({ where: { id: carId }, select: { slug: true } });
    if (!car) return [];
    carUrl = `/cars/${car.slug}`;
  }
  const wanted = carId ? CAR_KINDS.filter((k) => kinds.includes(k)) : AUTO_KINDS.filter((k) => kinds.includes(k));
  const items: PendingItem[] = [];
  for (const kind of wanted) {
    const def = KINDS[kind];
    let rows = await def.list();
    if (carUrl) rows = rows.filter((r) => r.url === carUrl);
    for (const listed of rows) {
      // Blog posts and pages are listed without their body; load it.
      const row = kind === "blog" || kind === "page" ? await def.get(listed.id) : listed;
      if (!row) continue;
      const fields = pendingFields(kind, row);
      if (fields.length) items.push({ kind, id: row.id, label: row.label, fields });
    }
  }
  return items;
}
