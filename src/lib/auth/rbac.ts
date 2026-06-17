import type { UserRole } from "@prisma/client";
import { getSession, type SessionPayload } from "@/lib/auth/session";

/**
 * Permission matrix for each role.
 * ADMIN can do everything.
 * SALES can operate leads, messages, and meetings.
 * VIEWER can only read dashboard and leads data.
 */
const ROLE_PERMISSIONS: Record<UserRole, Set<Permission>> = {
  ADMIN: new Set([
    "lead:read",
    "lead:create",
    "lead:update",
    "lead:delete",
    "lead:enrich",
    "interaction:read",
    "interaction:update",
    "agent:generate",
    "funnel:advance",
    "meeting:read",
    "meeting:create",
    "dashboard:read",
    "user:manage"
  ]),
  SALES: new Set([
    "lead:read",
    "lead:create",
    "lead:update",
    "lead:enrich",
    "interaction:read",
    "interaction:update",
    "agent:generate",
    "funnel:advance",
    "meeting:read",
    "meeting:create",
    "dashboard:read"
  ]),
  VIEWER: new Set(["lead:read", "interaction:read", "meeting:read", "dashboard:read"])
};

export type Permission =
  | "lead:read"
  | "lead:create"
  | "lead:update"
  | "lead:delete"
  | "lead:enrich"
  | "interaction:read"
  | "interaction:update"
  | "agent:generate"
  | "funnel:advance"
  | "meeting:read"
  | "meeting:create"
  | "dashboard:read"
  | "user:manage";

/**
 * Check if a role has a specific permission.
 */
export function hasPermission(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.has(permission) ?? false;
}

/**
 * Require authentication. Returns session or throws.
 */
export async function requireAuth(): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) {
    throw new AuthError("Authentication required.", "UNAUTHORIZED", 401);
  }
  return session;
}

/**
 * Require authentication AND a specific permission.
 */
export async function requirePermission(permission: Permission): Promise<SessionPayload> {
  const session = await requireAuth();
  if (!hasPermission(session.role, permission)) {
    throw new AuthError("Insufficient permissions.", "FORBIDDEN", 403);
  }
  return session;
}

/**
 * Custom error for auth failures with HTTP status.
 */
export class AuthError extends Error {
  constructor(
    message: string,
    public readonly code: "UNAUTHORIZED" | "FORBIDDEN",
    public readonly status: number
  ) {
    super(message);
    this.name = "AuthError";
  }
}
