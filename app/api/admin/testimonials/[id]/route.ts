import { NextRequest } from "next/server";
import { withAdmin } from "@/lib/middleware";
import { prisma } from "@/lib/prisma";
import { fail, handleError, ok, type IdContext } from "@/lib/api-helpers";
import { invalidate, TAGS } from "@/lib/cache";
import { TestimonialSchema, testimonialData } from "../schema";

export function PUT(req: NextRequest, ctx: IdContext) {
  return withAdmin(async (r) => {
    try {
      const { id } = await ctx.params;
      const existing = await prisma.testimonial.findUnique({ where: { id } });
      if (!existing) return fail(404, "NOT_FOUND", "Review not found");
      const input = TestimonialSchema.parse(await r.json());
      const row = await prisma.testimonial.update({ where: { id }, data: testimonialData(input, existing.translations) });
      invalidate(TAGS.testimonials);
      return ok(row, "Review saved");
    } catch (e) {
      return handleError(e, "save review");
    }
  })(req);
}

export function DELETE(req: NextRequest, ctx: IdContext) {
  return withAdmin(async () => {
    try {
      const { id } = await ctx.params;
      await prisma.testimonial.delete({ where: { id } });
      invalidate(TAGS.testimonials);
      return ok(null, "Review deleted");
    } catch (e) {
      return handleError(e, "delete review");
    }
  })(req);
}
