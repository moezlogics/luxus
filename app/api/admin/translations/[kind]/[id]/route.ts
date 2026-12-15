import { NextRequest } from "next/server";
import { z } from "zod";
import { withAdmin } from "@/lib/middleware";
import { fail, handleError, ok } from "@/lib/api-helpers";
import { invalidate } from "@/lib/cache";
import { KINDS, translationStatus } from "@/lib/translation-kinds";
import { mergeTranslations } from "@/lib/i18n-content";

type Ctx = { params: Promise<{ kind: string; id: string }> };

export function GET(req: NextRequest, ctx: Ctx) {
  return withAdmin(async () => {
    try {
      const { kind, id } = await ctx.params;
      const def = KINDS[kind];
      if (!def) return fail(404, "NOT_FOUND", "Unknown content type");
      const row = await def.get(id);
      if (!row) return fail(404, "NOT_FOUND", "Item not found");
      const ar = ((row.translations as any)?.ar ?? {}) as Record<string, unknown>;
      return ok({
        id: row.id,
        label: row.label,
        url: row.url,
        status: translationStatus(kind, row),
        fields: def.fields.map((f) => ({ ...f, en: row.en[f.key] ?? null, ar: ar[f.key] ?? null })),
      });
    } catch (e) {
      return handleError(e, "load translation");
    }
  })(req);
}

const Body = z.object({
  ar: z.record(z.unknown()),
  /**
   * Present when the text comes from the automatic translator: field -> hash
   * of the English it was translated from. Those fields are merged into the
   * existing Arabic and marked as machine-made, so they are refreshed when
   * the English changes. Arabic an editor wrote is never replaced this way.
   */
  auto: z.record(z.string()).optional(),
});

const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

export function PUT(req: NextRequest, ctx: Ctx) {
  return withAdmin(async (r) => {
    try {
      const { kind, id } = await ctx.params;
      const def = KINDS[kind];
      if (!def) return fail(404, "NOT_FOUND", "Unknown content type");
      const row = await def.get(id);
      if (!row) return fail(404, "NOT_FOUND", "Item not found");
      const { ar, auto } = Body.parse(await r.json());
      const allowed = new Set(def.fields.map((f) => f.key));
      const clean: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(ar)) {
        if (!allowed.has(k)) continue;
        const field = def.fields.find((f) => f.key === k)!;
        if (field.type === "list") {
          clean[k] = (Array.isArray(v) ? v : String(v ?? "").split("\n")).map((s) => String(s).trim()).filter(Boolean);
        } else if (field.type === "tiptap") {
          // Editor sends the editor's JSON; the automatic translator sends HTML.
          clean[k] = v && typeof v === "object" ? v : typeof v === "string" && v.trim() ? v.trim() : undefined;
        } else {
          clean[k] = typeof v === "string" ? v.trim() : undefined;
        }
      }
      const existing = (row.translations && typeof row.translations === "object" ? row.translations : {}) as Record<string, any>;
      const prevAr = (existing.ar ?? {}) as Record<string, unknown>;
      const marks = { ...((existing.ar_auto ?? {}) as Record<string, string>) };
      let nextAr: Record<string, unknown>;
      if (auto) {
        nextAr = { ...prevAr };
        for (const [k, v] of Object.entries(clean)) {
          const editorText = prevAr[k] !== undefined && prevAr[k] !== "" && !marks[k];
          if (editorText || v === undefined || !auto[k]) continue;
          nextAr[k] = v;
          marks[k] = auto[k];
        }
      } else {
        nextAr = clean;
        // Anything the editor changed is now theirs.
        for (const k of Object.keys(marks)) if (!same(clean[k], prevAr[k])) delete marks[k];
      }
      const translations: Record<string, unknown> = mergeTranslations(existing, nextAr);
      translations.ar_auto = marks;
      await def.save(id, translations);
      invalidate(...def.tags);
      return ok({ status: translationStatus(kind, { translations }) }, auto ? "Arabic added" : "Arabic version saved");
    } catch (e) {
      return handleError(e, "save translation");
    }
  })(req);
}
