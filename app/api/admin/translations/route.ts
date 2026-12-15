import { NextRequest } from "next/server";
import { withAdmin } from "@/lib/middleware";
import { fail, handleError, ok } from "@/lib/api-helpers";
import { KINDS, translationStatus } from "@/lib/translation-kinds";
import { plainText } from "@/lib/seo";

export const GET = withAdmin(async (req: NextRequest) => {
  try {
    const kind = req.nextUrl.searchParams.get("kind");
    if (!kind) {
      const summary = await Promise.all(
        Object.entries(KINDS).map(async ([key, def]) => {
          const rows = await def.list();
          const statuses = rows.map((r) => translationStatus(key, r));
          return {
            kind: key,
            label: def.label,
            total: rows.length,
            done: statuses.filter((s) => s === "done").length,
            partial: statuses.filter((s) => s === "partial").length,
          };
        }),
      );
      return ok(summary);
    }
    const def = KINDS[kind];
    if (!def) return fail(404, "NOT_FOUND", "Unknown content type");
    const rows = await def.list();
    return ok({
      kind,
      label: def.label,
      items: rows.map((r) => ({
        id: r.id,
        label: r.label,
        url: r.url,
        updatedAt: r.updatedAt,
        status: translationStatus(kind, r),
        preview: plainText(String(r.en.description ?? r.en.info ?? r.en.excerpt ?? r.en.body ?? r.en.title ?? ""), 110),
      })),
    });
  } catch (e) {
    return handleError(e, "load translations");
  }
});
