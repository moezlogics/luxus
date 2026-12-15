import { NextRequest } from "next/server";
import { withAdmin } from "@/lib/middleware";
import { handleError, ok } from "@/lib/api-helpers";
import { AUTO_KINDS, pendingItems } from "@/lib/auto-arabic";

/**
 * GET /api/admin/translations/auto?kinds=car,carfaq   everything still to translate
 * GET /api/admin/translations/auto?car=<id>           one car, its features and FAQs
 *
 * The admin's browser translates the returned English and saves each item
 * with PUT /api/admin/translations/[kind]/[id] (body: { ar, auto }).
 */
export const GET = withAdmin(async (req: NextRequest) => {
  try {
    const sp = req.nextUrl.searchParams;
    const carId = sp.get("car") || undefined;
    const kinds = sp.get("kinds")?.split(",").filter(Boolean) ?? [...AUTO_KINDS];
    const items = await pendingItems(kinds, carId);
    return ok({ items });
  } catch (e) {
    return handleError(e, "list untranslated content");
  }
});
