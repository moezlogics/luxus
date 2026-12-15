import { NextRequest } from "next/server";
import { withAdmin } from "@/lib/middleware";
import { prisma } from "@/lib/prisma";
import { fail, handleError, ok, type IdContext } from "@/lib/api-helpers";
import { invalidate, TAGS } from "@/lib/cache";
import { RedirectSchema } from "../schema";

export function PUT(req: NextRequest, ctx: IdContext) {
  return withAdmin(async (r) => {
    try {
      const { id } = await ctx.params;
      const data = RedirectSchema.parse(await r.json());
      const chained = await prisma.redirect.findFirst({ where: { source: data.destination, isActive: true, id: { not: id } } });
      if (chained) return fail(400, "CHAIN", `${data.destination} is already redirected to ${chained.destination}.`);
      const row = await prisma.redirect.update({ where: { id }, data });
      invalidate(TAGS.redirects);
      return ok(row, "Redirect saved");
    } catch (e) {
      return handleError(e, "save redirect");
    }
  })(req);
}

export function DELETE(req: NextRequest, ctx: IdContext) {
  return withAdmin(async () => {
    try {
      const { id } = await ctx.params;
      await prisma.redirect.delete({ where: { id } });
      invalidate(TAGS.redirects);
      return ok(null, "Redirect deleted");
    } catch (e) {
      return handleError(e, "delete redirect");
    }
  })(req);
}
