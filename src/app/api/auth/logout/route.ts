import { NextResponse } from "next/server";
import { destroySession, getSession } from "@/lib/auth/session";
import { handleApiError } from "@/lib/errors/ApiError";
import { secureLogger } from "@/lib/security/logger";
import { AuditLogService } from "@/services/AuditLogService";

export async function POST() {
  try {
    const session = await getSession();

    if (session) {
      await AuditLogService.record({
        actor: session.email,
        action: "auth.logout",
        entityType: "User",
        entityId: session.userId
      });
      secureLogger.audit("User logged out", { userId: session.userId });
    }

    await destroySession();
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error, "/api/auth/logout", "POST");
  }
}
