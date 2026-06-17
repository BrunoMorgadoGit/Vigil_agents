import { NextResponse } from "next/server";
import { verifyPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";
import { errorResponse, handleApiError, rateLimitResponse } from "@/lib/errors/ApiError";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, RATE_LIMITS } from "@/lib/security/rateLimit";
import { loginSchema } from "@/lib/validators/auth";
import { secureLogger } from "@/lib/security/logger";
import { AuditLogService } from "@/services/AuditLogService";

export async function POST(request: Request) {
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";

    const rateCheck = checkRateLimit(ip, RATE_LIMITS.LOGIN);
    if (!rateCheck.allowed) {
      secureLogger.warn("Login rate limit exceeded", { ip });
      return rateLimitResponse((rateCheck.resetAt - Date.now()) / 1000);
    }

    const body = await request.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse("E-mail ou senha invalidos.", 400, "VALIDATION_ERROR");
    }

    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email.toLowerCase() }
    });

    if (!user) {
      // Timing-safe: always hash even if user not found to prevent timing attacks
      await verifyPassword(parsed.data.password, "$2a$12$invalid.hash.placeholder.value");
      return errorResponse("Credenciais invalidas.", 401, "UNAUTHORIZED");
    }

    const valid = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) {
      secureLogger.warn("Failed login attempt", { userId: user.id });
      return errorResponse("Credenciais invalidas.", 401, "UNAUTHORIZED");
    }

    await createSession({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role
    });

    await AuditLogService.record({
      actor: user.email,
      action: "auth.login",
      entityType: "User",
      entityId: user.id,
      metadata: { role: user.role }
    });

    secureLogger.audit("User logged in", { userId: user.id, role: user.role });

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    return handleApiError(error, "/api/auth/login", "POST");
  }
}
