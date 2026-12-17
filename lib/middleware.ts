import { NextRequest, NextResponse } from "next/server";
import { verifyAccessToken, extractTokenFromHeader, JWTPayload } from "./auth";
import { UserRole } from "@prisma/client";
import { prisma } from "./prisma";
import { errorResponse } from "./utils";

export interface AuthenticatedRequest extends NextRequest {
  user?: JWTPayload;
}

class AuthError extends Error {}

/**
 * Checks the Bearer token, then the account itself: a token only works while
 * its user still exists, is active and is not deleted. Role and email come
 * from the database, so removing or demoting an admin takes effect at once
 * instead of when their token expires.
 */
export async function authenticate(request: NextRequest): Promise<JWTPayload> {
  const token = extractTokenFromHeader(request.headers.get("authorization"));
  if (!token) throw new AuthError("No token provided");

  let payload: JWTPayload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    throw new AuthError("Invalid or expired token");
  }

  const user = await prisma.user.findFirst({
    where: { id: payload.userId, deletedAt: null },
    select: { id: true, email: true, role: true, isActive: true },
  });
  // Same message as an expired token: the admin client (lib/api.ts) signs out on it.
  if (!user || !user.isActive) throw new AuthError("Invalid or expired token");
  return { userId: user.id, email: user.email, role: user.role };
}

type Handler = (req: AuthenticatedRequest, context?: any) => Promise<NextResponse>;

/** Runs the auth check, then the handler. Handler errors are a 500, never a 401. */
function guard(handler: Handler, allowed?: UserRole[]) {
  return async (req: NextRequest, context?: any) => {
    let user: JWTPayload;
    try {
      user = await authenticate(req);
    } catch (error) {
      const message = error instanceof AuthError ? error.message : "Authentication required";
      if (!(error instanceof AuthError)) console.error("Auth check failed:", error);
      return NextResponse.json(errorResponse("UNAUTHORIZED", message), { status: 401 });
    }

    if (allowed && !allowed.includes(user.role)) {
      const message = allowed.length === 1 ? "Super admin access required" : "Admin access required";
      return NextResponse.json(errorResponse("FORBIDDEN", message), { status: 403 });
    }

    (req as AuthenticatedRequest).user = user;
    try {
      return await handler(req as AuthenticatedRequest, context);
    } catch (error) {
      console.error("Unhandled API error:", error);
      return NextResponse.json(errorResponse("INTERNAL_ERROR", "Something went wrong. Please try again."), { status: 500 });
    }
  };
}

/** Any signed-in, active account. */
export function withAuth(handler: Handler) {
  return guard(handler);
}

/** Active ADMIN or SUPER_ADMIN accounts. */
export function withAdmin(handler: Handler) {
  return guard(handler, [UserRole.ADMIN, UserRole.SUPER_ADMIN]);
}

/** Active SUPER_ADMIN accounts. */
export function withSuperAdmin(handler: Handler) {
  return guard(handler, [UserRole.SUPER_ADMIN]);
}
