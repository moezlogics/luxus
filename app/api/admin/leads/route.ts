import { NextRequest } from "next/server";
import { LeadStatus, Prisma } from "@prisma/client";
import { withAdmin } from "@/lib/middleware";
import { prisma } from "@/lib/prisma";
import { handleError, ok } from "@/lib/api-helpers";

export const GET = withAdmin(async (req: NextRequest) => {
  try {
    const sp = req.nextUrl.searchParams;
    const status = sp.get("status");
    const q = sp.get("q")?.trim();
    const page = Math.max(1, Number(sp.get("page")) || 1);
    const perPage = 30;
    const where: Prisma.LeadWhereInput = {};
    if (status && status in LeadStatus) where.status = status as LeadStatus;
    if (q) {
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { phone: { contains: q } },
        { email: { contains: q, mode: "insensitive" } },
      ];
    }
    const [leads, total, grouped] = await Promise.all([
      prisma.lead.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * perPage,
        take: perPage,
        include: { car: { select: { id: true, name: true, model: true, slug: true } } },
      }),
      prisma.lead.count({ where }),
      prisma.lead.groupBy({ by: ["status"], _count: true }),
    ]);
    const counts = Object.fromEntries(grouped.map((g) => [g.status, g._count]));
    return ok({ leads, total, page, pages: Math.max(1, Math.ceil(total / perPage)), counts });
  } catch (e) {
    return handleError(e, "load leads");
  }
});
