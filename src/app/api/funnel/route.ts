import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth/rbac";
import { errorResponse, handleApiError } from "@/lib/errors/ApiError";
import { FunnelService } from "@/services/FunnelService";
import { funnelTransitionSchema } from "@/lib/validators/funnel";

export async function POST(request: Request) {
  try {
    const session = await requirePermission("funnel:advance");

    const body = await request.json();
    const parsed = funnelTransitionSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("Dados invalidos para transicao de funil.", 400, "VALIDATION_ERROR");
    }

    const lead = await FunnelService.advanceLead({
      leadId: parsed.data.leadId,
      nextStage: parsed.data.nextStage,
      reason: parsed.data.reason,
      actor: session.email
    });

    return NextResponse.json({ lead });
  } catch (error) {
    if (error instanceof Error && error.message.includes("Invalid transition")) {
      return errorResponse(error.message, 400, "VALIDATION_ERROR");
    }
    return handleApiError(error, "/api/funnel", "POST");
  }
}
