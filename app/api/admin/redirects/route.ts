import { NextRequest } from "next/server";
import { withAdmin } from "@/lib/middleware";
import { prisma } from "@/lib/prisma";
import { fail, handleError, ok } from "@/lib/api-helpers";
import { invalidate, TAGS } from "@/lib/cache";
import { RedirectSchema } from "./schema";

export const GET = withAdmin(async () => {
  try {
    return ok(await prisma.redirect.findMany({ orderBy: [{ isActive: "desc" }, { updatedAt: "desc" }] }));
  } catch (e) {
    return handleError(e, "load redirects");
  }
});

export const POST = withAdmin(async (req: NextRequest) => {
  try {
    const data = RedirectSchema.parse(await req.json());
    // Avoid chains/loops: a destination must not itself be redirected.
    const chained = await prisma.redirect.findFirst({ where: { source: data.destination, isActive: true } });
    if (chained) return fail(400, "CHAIN", `${data.destination} is already redirected to ${chained.destination}. Point straight there instead.`);
    const row = await prisma.redirect.create({ data });
    // Update older rules that pointed at the new source so they skip a hop.
    await prisma.redirect.updateMany({ where: { destination: data.source }, data: { destination: data.destination } });
    invalidate(TAGS.redirects);
    return ok(row, "Redirect created (live within a minute)", 201);
  } catch (e) {
    return handleError(e, "create redirect");
  }
});
