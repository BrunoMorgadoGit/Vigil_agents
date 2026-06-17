import { NextResponse } from "next/server";
import { AuthError } from "@/lib/auth/rbac";
import { secureLogger } from "@/lib/security/logger";

/**
 * Standardized API error codes.
 */
export type ErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMIT_EXCEEDED"
  | "DATABASE_ERROR"
  | "INTERNAL_ERROR";

/**
 * Standardized error response shape.
 */
export type ApiErrorResponse = {
  success: false;
  message: string;
  errorCode: ErrorCode;
};

/**
 * Custom API error that carries an HTTP status and error code.
 */
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly errorCode: ErrorCode
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/**
 * Build a standardized JSON error response.
 */
export function errorResponse(message: string, statusCode: number, errorCode: ErrorCode): NextResponse {
  const body: ApiErrorResponse = { success: false, message, errorCode };
  return NextResponse.json(body, { status: statusCode });
}

/**
 * Handle any thrown error and return a standardized response.
 * Logs the error securely without exposing sensitive data.
 */
export function handleApiError(error: unknown, route: string, method: string): NextResponse {
  if (error instanceof AuthError) {
    secureLogger.apiError({
      route,
      method,
      errorType: error.code,
      statusCode: error.status
    });
    return errorResponse(error.message, error.status, error.code);
  }

  if (error instanceof ApiError) {
    secureLogger.apiError({
      route,
      method,
      errorType: error.errorCode,
      statusCode: error.statusCode
    });
    return errorResponse(error.message, error.statusCode, error.errorCode);
  }

  secureLogger.apiError({
    route,
    method,
    errorType: "INTERNAL_ERROR",
    statusCode: 500
  });

  return errorResponse("An unexpected error occurred.", 500, "INTERNAL_ERROR");
}

/**
 * Build a rate limit exceeded response with Retry-After header.
 */
export function rateLimitResponse(retryAfterSeconds: number): NextResponse {
  const body: ApiErrorResponse = {
    success: false,
    message: "Too many requests. Please try again later.",
    errorCode: "RATE_LIMIT_EXCEEDED"
  };

  return NextResponse.json(body, {
    status: 429,
    headers: { "Retry-After": String(Math.ceil(retryAfterSeconds)) }
  });
}
