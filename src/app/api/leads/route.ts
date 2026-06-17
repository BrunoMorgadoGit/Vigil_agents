import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth/rbac";
import { errorResponse, handleApiError, rateLimitResponse } from "@/lib/errors/ApiError";
import { getDatabaseErrorMessage, isDatabaseConnectionError, prisma } from "@/lib/prisma";
import { checkRateLimit, RATE_LIMITS } from "@/lib/security/rateLimit";
import { secureLogger } from "@/lib/security/logger";
import { leadCaptureSchema } from "@/lib/validators/lead";
import { AuditLogService } from "@/services/AuditLogService";
import { FUNNEL_STAGES } from "@/constants/funnel";

export async function GET() {
  try {
    await requirePermission("lead:read");

    const leads = await prisma.lead.findMany({
      include: {
        enrichment: true,
        decisions: { orderBy: { createdAt: "desc" }, take: 1 }
      },
      orderBy: { createdAt: "desc" }
    });

    return NextResponse.json({ leads });
  } catch (error) {
    return handleApiError(error, "/api/leads", "GET");
  }
}

export async function POST(request: Request) {
  try {
    // Lead capture is a public form, but rate-limited
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    const rateCheck = checkRateLimit(ip, RATE_LIMITS.LEAD_FORM);
    if (!rateCheck.allowed) {
      return rateLimitResponse((rateCheck.resetAt - Date.now()) / 1000);
    }

    const body = await request.json();
    const parsed = leadCaptureSchema.safeParse(body);

    if (!parsed.success) {
      secureLogger.warn("Lead form validation error", { error: parsed.error.format() });
      return errorResponse("Dados do lead invalidos. Verifique os campos.", 400, "VALIDATION_ERROR");
    }

    const event = await prisma.event.findFirst({ orderBy: { eventDate: "desc" } });
    if (!event) {
      return errorResponse("Nenhum evento ativo encontrado. Execute o seed.", 409, "CONFLICT");
    }

    const lead = await prisma.lead.create({
      data: {
        eventId: event.id,
        name: parsed.data.name,
        email: parsed.data.email.toLowerCase(),
        phone: parsed.data.phone || null,
        jobTitle: parsed.data.jobTitle,
        companyName: parsed.data.companyName,
        linkedinUrl: parsed.data.linkedinUrl || null,
        interestArea: parsed.data.interestArea,
        consentStatus: parsed.data.consentStatus,
        source: "event_landing_page",
        funnelStage: FUNNEL_STAGES.NEW_LEAD
      }
    });

    await AuditLogService.record({
      actor: "public_form",
      action: "lead.captured",
      entityType: "Lead",
      entityId: lead.id,
      metadata: {
        consentStatus: lead.consentStatus,
        purpose: "event_registration_and_b2b_followup"
      }
    });

    return NextResponse.json({ lead }, { status: 201 });
  } catch (error) {
    if (isDatabaseConnectionError(error)) {
      return errorResponse("Falha na conexao com o banco.", 503, "DATABASE_ERROR");
    }
    return handleApiError(error, "/api/leads", "POST");
  }
}
