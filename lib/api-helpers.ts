import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";

export function ok<T>(data: T, message?: string, status = 200) {
  return NextResponse.json({ success: true, data, message }, { status });
}

export function fail(status: number, error: string, message: string) {
  return NextResponse.json({ success: false, error, message }, { status });
}

/** Turns thrown errors into consistent JSON responses. */
export function handleError(error: unknown, context: string) {
  if (error instanceof ZodError) {
    const first = error.errors[0];
    return fail(400, "VALIDATION_ERROR", first ? `${first.path.join(".") || "input"}: ${first.message}` : "Invalid input");
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") return fail(409, "DUPLICATE", "A record with this value already exists");
    if (error.code === "P2025") return fail(404, "NOT_FOUND", "Record not found");
  }
  console.error(`[${context}]`, error);
  return fail(500, "INTERNAL_ERROR", `Failed to ${context}`);
}

export type IdContext = { params: Promise<{ id: string }> };
