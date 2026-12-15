import { NextRequest } from "next/server";
import { withAdmin } from "@/lib/middleware";
import { prisma } from "@/lib/prisma";
import { handleError, ok } from "@/lib/api-helpers";
import { invalidate, TAGS } from "@/lib/cache";
import { TestimonialSchema, testimonialData } from "./schema";

export const GET = withAdmin(async () => {
  try {
    const rows = await prisma.testimonial.findMany({
      orderBy: [{ sortOrder: "asc" }, { reviewDate: "desc" }],
      include: { car: { select: { id: true, name: true, model: true } } },
    });
    return ok(rows);
  } catch (e) {
    return handleError(e, "load reviews");
  }
});

export const POST = withAdmin(async (req: NextRequest) => {
  try {
    const input = TestimonialSchema.parse(await req.json());
    const row = await prisma.testimonial.create({ data: testimonialData(input) });
    invalidate(TAGS.testimonials);
    return ok(row, "Review added", 201);
  } catch (e) {
    return handleError(e, "add review");
  }
});
