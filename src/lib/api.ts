import { NextResponse } from "next/server";
import { ZodError } from "zod";

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status = 400,
    public readonly code = "ERROR",
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function ok<T>(data: T, status = 200, meta?: Record<string, unknown>) {
  return NextResponse.json(
    meta ? { ok: true, data, meta } : { ok: true, data },
    { status },
  );
}

export function fail(message: string, status = 400, code = "ERROR") {
  return NextResponse.json(
    { ok: false, error: { code, message } },
    { status },
  );
}

export function handleError(error: unknown) {
  if (error instanceof ApiError) {
    return fail(error.message, error.status, error.code);
  }
  if (error instanceof ZodError) {
    const first = error.issues[0];
    return fail(first?.message ?? "Invalid input", 400, "VALIDATION");
  }
  if (error && typeof error === "object" && "code" in error && (error as { code: unknown }).code === 11000) {
    return fail("That value is already in use.", 409, "CONFLICT");
  }
  if (error && typeof error === "object" && "name" in error && (error as { name: unknown }).name === "ValidationError") {
    return fail("The record did not pass validation.", 400, "VALIDATION");
  }
  if (error && typeof error === "object" && "name" in error && (error as { name: unknown }).name === "CastError") {
    return fail("Invalid identifier.", 400, "VALIDATION");
  }
  if (
    error &&
    typeof error === "object" &&
    "name" in error &&
    ((error as { name: unknown }).name === "MongoServerSelectionError" ||
      (error as { name: unknown }).name === "MongoNetworkError")
  ) {
    return fail("Database is unavailable. Check that MongoDB is running.", 503, "UNAVAILABLE");
  }
  console.error("[api] unexpected error:", error);
  return fail("Something went wrong. Please try again.", 500, "INTERNAL");
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new ApiError("Request body must be valid JSON.", 400, "VALIDATION");
  }
}
