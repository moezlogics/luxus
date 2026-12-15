/**
 * Helpers for per-locale content stored in the `translations` JSON column
 * ({ "ar": { "description": "...", ... } }).
 *
 * English is the source language and lives in the regular columns. Arabic
 * overrides are optional: anything missing falls back to English, and a page
 * is only offered to search engines in Arabic when its main fields exist in
 * Arabic (see INDEX_FIELDS).
 */

export const LOCALES = ["en", "ar"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

export function isLocale(value: unknown): value is Locale {
  return value === "en" || value === "ar";
}

type WithTranslations = { translations?: unknown } & Record<string, any>;

function arBlock(entity: WithTranslations | null | undefined): Record<string, unknown> | undefined {
  const t = entity?.translations;
  if (!t || typeof t !== "object") return undefined;
  const ar = (t as Record<string, unknown>).ar;
  return ar && typeof ar === "object" ? (ar as Record<string, unknown>) : undefined;
}

function hasValue(v: unknown): boolean {
  if (v === null || v === undefined) return false;
  if (typeof v === "string") return stripTags(v).trim().length > 0;
  if (Array.isArray(v)) return v.some(hasValue);
  if (typeof v === "object") return Object.keys(v as object).length > 0;
  return true;
}

function stripTags(s: string) {
  return s.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ");
}

/** The Arabic value of a field, or undefined when it was never translated. */
export function arabicValue<T = string>(entity: WithTranslations | null | undefined, field: string): T | undefined {
  const v = arBlock(entity)?.[field];
  return hasValue(v) ? (v as T) : undefined;
}

/** Field value for the locale, falling back to the English column. */
export function tr<T = string>(entity: WithTranslations | null | undefined, field: string, locale: Locale): T {
  if (locale === "ar") {
    const v = arabicValue<T>(entity, field);
    if (v !== undefined) return v;
  }
  return entity?.[field] as T;
}

/** Whether `field` shown in `locale` is actually in that language. */
export function isNative(entity: WithTranslations | null | undefined, field: string, locale: Locale): boolean {
  return locale === "en" || arabicValue(entity, field) !== undefined;
}

/**
 * Fields that must be translated before the Arabic URL of an entity is
 * indexable (self-canonical, in hreflang and in the sitemap). Until then the
 * Arabic URL still works for visitors but points search engines at English.
 */
export const INDEX_FIELDS = {
  car: ["description"],
  brand: ["description"],
  category: ["name", "description"],
  blog: ["title", "content"],
  page: ["title", "content"],
  metadata: ["title", "description"],
  testimonial: ["body"],
} as const;

export type TranslatableKind = keyof typeof INDEX_FIELDS;

export function isTranslated(kind: TranslatableKind, entity: WithTranslations | null | undefined): boolean {
  if (!entity) return false;
  return INDEX_FIELDS[kind].every((f) => arabicValue(entity, f) !== undefined);
}

/** Merge a partial Arabic block into an existing translations object. */
export function mergeTranslations(existing: unknown, ar: Record<string, unknown> | undefined): Record<string, unknown> {
  const base = existing && typeof existing === "object" ? { ...(existing as Record<string, unknown>) } : {};
  if (!ar) return base;
  const cleaned: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(ar)) {
    if (hasValue(v)) cleaned[k] = v;
  }
  base.ar = cleaned;
  return base;
}
