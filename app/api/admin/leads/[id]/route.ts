import { NextRequest } from "next/server";
import { z } from "zod";
import { LeadStatus } from "@prisma/client";
import { withAdmin } from "@/lib/middleware";
import { prisma } from "@/lib/prisma";
import { handleError, ok, type IdContext } from "@/lib/api-helpers";

const Patch = z.object({
  status: z.nativeEnum(LeadStatus).optional(),
  notes: z.string().max(4000).nullable().optional(),
});

export function PATCH(req: NextRequest, ctx: IdContext) {
  return withAdmin(async (r) => {
    try {
      const { id } = await ctx.params;
      const data = Patch.parse(await r.json());
      return ok(await prisma.lead.update({ where: { id }, data }));
    } catch (e) {
      return handleError(e, "update lead");
    }
  })(req);
}

export function DELETE(req: NextRequest, ctx: IdContext) {
  return withAdmin(async () => {
    try {
      const { id } = await ctx.params;
      await prisma.lead.delete({ where: { id } });
      return ok(null, "Deleted");
    } catch (e) {
      return handleError(e, "delete lead");
    }
  })(req);
}
