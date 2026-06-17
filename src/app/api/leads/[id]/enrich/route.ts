import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth/rbac";
import { errorResponse, handleApiError, rateLimitResponse } from "@/lib/errors/ApiError";
import { isDatabaseConnectionError } from "@/lib/prisma";
import { checkRateLimit, RATE_LIMITS } from "@/lib/security/rateLimit";
import { EnrichmentLeadNotFoundError, EnrichmentService } from "@/services/EnrichmentService";

type Params = { params: { id: string } };

export async function POST(_request: Request, { params }: Params) {
  try {
    const session = await requirePermission("lead:enrich");

    const rateCheck = checkRateLimit(session.userId, RATE_LIMITS.ENRICHMENT);
    if (!rateCheck.allowed) {
      return rateLimitResponse((rateCheck.resetAt - Date.now()) / 1000);
    }

    const result = await EnrichmentService.enrichLead(params.id);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof EnrichmentLeadNotFoundError) {
      return errorResponse(error.message, 404, "NOT_FOUND");
    }
    if (isDatabaseConnectionError(error)) {
      return errorResponse("Falha na conexao com o banco.", 503, "DATABASE_ERROR");
    }
    return handleApiError(error, `/api/leads/${params.id}/enrich`, "POST");
  }
}
