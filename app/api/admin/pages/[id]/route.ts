import { NextRequest, NextResponse } from "next/server";
import { withAdmin, AuthenticatedRequest } from "@/lib/middleware";
import { prisma } from "@/lib/prisma";
import { updatePageSchema } from "@/lib/validations";
import { successResponse, errorResponse } from "@/lib/utils";
import { invalidate, TAGS } from "@/lib/cache";

type Ctx = { params: Promise<{ id: string }> };

// Next 16 passes `params` as a Promise. The previous handlers read
// `params.id` synchronously, so every edit/delete targeted `undefined`.
async function getPage(_req: AuthenticatedRequest, { params }: Ctx) {
  const { id } = await params;
  const page = await prisma.page.findFirst({ where: { id, deletedAt: null } });
  if (!page) return NextResponse.json(errorResponse("NOT_FOUND", "Page not found"), { status: 404 });
  return NextResponse.json(successResponse(page));
}

async function updatePage(req: AuthenticatedRequest, { params }: Ctx) {
  const { id } = await params;
  try {
    const existing = await prisma.page.findFirst({ where: { id, deletedAt: null } });
    if (!existing) return NextResponse.json(errorResponse("NOT_FOUND", "Page not found"), { status: 404 });

    const body = await req.json();
    const data = updatePageSchema.parse(body);
    // System pages (About, Privacy...) live on fixed URLs: keep their slug.
    if (existing.systemKey) delete (data as { slug?: string }).slug;

    const page = await prisma.page.update({ where: { id }, data });
    invalidate(TAGS.pages);
    return NextResponse.json(successResponse(page, "Page updated successfully"));
  } catch (error: any) {
    if (error.name === "ZodError") {
      return NextResponse.json(errorResponse("VALIDATION_ERROR", error.errors[0]?.message || "Validation failed"), {
        status: 400,
      });
    }
    if (error.code === "P2002") {
      return NextResponse.json(errorResponse("DUPLICATE", "Another page already uses this slug"), { status: 409 });
    }
    console.error("Update page error:", error);
    return NextResponse.json(errorResponse("INTERNAL_ERROR", "Failed to update page"), { status: 500 });
  }
}

async function deletePage(_req: AuthenticatedRequest, { params }: Ctx) {
  const { id } = await params;
  const existing = await prisma.page.findFirst({ where: { id, deletedAt: null } });
  if (!existing) return NextResponse.json(errorResponse("NOT_FOUND", "Page not found"), { status: 404 });
  if (existing.systemKey) {
    return NextResponse.json(
      errorResponse("FORBIDDEN", "This page is linked from the footer and cannot be deleted. Edit its content instead."),
      { status: 400 },
    );
  }
  await prisma.page.update({ where: { id }, data: { deletedAt: new Date() } });
  invalidate(TAGS.pages);
  return NextResponse.json(successResponse(null, "Page deleted successfully"));
}

export function GET(req: NextRequest, ctx: Ctx) {
  return withAdmin((r) => getPage(r, ctx))(req);
}
export function PATCH(req: NextRequest, ctx: Ctx) {
  return withAdmin((r) => updatePage(r, ctx))(req);
}
export function DELETE(req: NextRequest, ctx: Ctx) {
  return withAdmin((r) => deletePage(r, ctx))(req);
}
