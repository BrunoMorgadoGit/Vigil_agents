import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth/rbac";
import { handleApiError, rateLimitResponse } from "@/lib/errors/ApiError";
import { isDatabaseConnectionError } from "@/lib/prisma";
import { checkRateLimit, RATE_LIMITS } from "@/lib/security/rateLimit";
import {
  AgentEventContextMissingError,
  AgentLeadNotFoundError,
  AgentOrchestrator,
  AgentCommunicationPhase
} from "@/services/AgentOrchestrator";
import { errorResponse } from "@/lib/errors/ApiError";

export async function createAgentDraftResponse(leadId: string, communicationPhase: AgentCommunicationPhase) {
  const session = await requirePermission("agent:generate");

  const rateCheck = checkRateLimit(session.userId, RATE_LIMITS.AGENT_GENERATION);
  if (!rateCheck.allowed) {
    return rateLimitResponse((rateCheck.resetAt - Date.now()) / 1000);
  }

  try {
    const result = await AgentOrchestrator.createDraftForLead({
      leadId,
      communicationPhase
    });

    return NextResponse.json({
      message: result.message,
      nextAction: result.nextAction,
      decision: result.decision,
      interaction: result.interaction,
      recommendation: result.recommendation,
      audit: result.audit
    });
  } catch (error) {
    if (error instanceof AgentLeadNotFoundError) {
      return errorResponse(error.message, 404, "NOT_FOUND");
    }

    if (error instanceof AgentEventContextMissingError) {
      return errorResponse(error.message, 409, "CONFLICT");
    }

    if (isDatabaseConnectionError(error)) {
      return errorResponse("Falha na conexao com o banco.", 503, "DATABASE_ERROR");
    }

    return handleApiError(error, "/api/agent", "POST");
  }
}
