import { NextRequest, NextResponse } from "next/server";
import { verifyRefreshToken, generateTokenPair } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { successResponse, errorResponse } from "@/lib/utils";

const invalid = () =>
  NextResponse.json(errorResponse("INVALID_TOKEN", "Invalid or expired refresh token"), { status: 401 });

/**
 * New token pair for a valid refresh token, but only while the account still
 * exists and is active. Tokens are built from the database row, not copied
 * from the old token, so a changed role applies and the old expiry is dropped.
 */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const refreshToken = typeof body?.refreshToken === "string" ? body.refreshToken : "";
  if (!refreshToken) {
    return NextResponse.json(errorResponse("MISSING_TOKEN", "Refresh token is required"), { status: 400 });
  }

  let userId: string;
  try {
    userId = verifyRefreshToken(refreshToken).userId;
  } catch {
    return invalid();
  }

  try {
    const user = await prisma.user.findFirst({
      where: { id: userId, deletedAt: null, isActive: true },
      select: { id: true, email: true, role: true },
    });
    if (!user) return invalid();
    const tokens = generateTokenPair({ userId: user.id, email: user.email, role: user.role });
    return NextResponse.json(successResponse(tokens, "Token refreshed successfully"));
  } catch (error) {
    console.error("Refresh error:", error);
    return NextResponse.json(errorResponse("INTERNAL_ERROR", "Could not refresh the session"), { status: 500 });
  }
}
