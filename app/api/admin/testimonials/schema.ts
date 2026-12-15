import { z } from "zod";
import { mergeTranslations } from "@/lib/i18n-content";

export const TestimonialSchema = z.object({
  authorName: z.string().trim().min(1).max(120),
  authorAvatar: z.string().trim().max(500).optional().nullable(),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().max(200).optional().nullable(),
  body: z.string().trim().min(10).max(4000),
  source: z.string().trim().min(1).max(40).default("Google"),
  sourceUrl: z.string().trim().url().max(500).optional().nullable().or(z.literal("")),
  reviewDate: z.coerce.date(),
  carId: z.string().optional().nullable().or(z.literal("")),
  isPublished: z.boolean().default(true),
  sortOrder: z.coerce.number().int().default(0),
  ar: z.object({ title: z.string().optional(), body: z.string().optional() }).optional(),
});

export function testimonialData(input: z.infer<typeof TestimonialSchema>, existingTranslations?: unknown) {
  const { ar, carId, sourceUrl, authorAvatar, ...rest } = input;
  return {
    ...rest,
    carId: carId || null,
    sourceUrl: sourceUrl || null,
    authorAvatar: authorAvatar || null,
    translations: mergeTranslations(existingTranslations, ar) as object,
  };
}
