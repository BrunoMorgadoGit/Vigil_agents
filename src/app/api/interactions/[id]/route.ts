import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth/rbac";
import { errorResponse, handleApiError } from "@/lib/errors/ApiError";
import { prisma } from "@/lib/prisma";
import { interactionUpdateSchema } from "@/lib/validators/interaction";
import { AuditLogService } from "@/services/AuditLogService";
import { LeadScoringService } from "@/services/LeadScoringService";

type Params = { params: { id: string } };

export async function PATCH(request: Request, { params }: Params) {
  try {
    const session = await requirePermission("interaction:update");

    const body = await request.json();
    const parsed = interactionUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("Dados invalidos.", 400, "VALIDATION_ERROR");
    }

    const existing = await prisma.interaction.findUnique({ where: { id: params.id } });
    if (!existing) {
      return errorResponse("Interação não encontrada.", 404, "NOT_FOUND");
    }

    // IDEMPOTENCY: If same status, just return
    if (existing.status === parsed.data.status && existing.messageContent === parsed.data.messageContent) {
      return NextResponse.json({ interaction: existing });
    }

    const interaction = await prisma.interaction.update({
      where: { id: params.id },
      data: {
        status: parsed.data.status,
        messageContent: parsed.data.messageContent,
        openedAt: parsed.data.status === "opened" ? new Date() : undefined
      }
    });

    let leadForScore = null;
    // Update lead engagement points if interaction is sent
    if (parsed.data.status === "sent" && existing.status !== "sent") {
      leadForScore = await prisma.lead.findUnique({ 
        where: { id: interaction.leadId },
        include: { interactions: true, enrichment: true, meetings: true }
      });
      
      if (leadForScore) {
        const fitScore = LeadScoringService.calculateFitScore(leadForScore, leadForScore.enrichment);
        const engagementScore = LeadScoringService.calculateEngagementScore(leadForScore.funnelStage, leadForScore.interactions.length);
        const commercialScore = LeadScoringService.calculateCommercialScore(leadForScore.funnelStage, leadForScore.meetings);
        const nextLeadScore = LeadScoringService.calculatePriorityScore(fitScore, engagementScore, commercialScore);

        await prisma.lead.update({
          where: { id: leadForScore.id },
          data: { leadScore: nextLeadScore }
        });
        // Update local variable to reflect the change for audit log
        leadForScore.leadScore = nextLeadScore;
      }
    }

    await AuditLogService.record({
      actor: session.email,
      action: "interaction.updated",
      entityType: "Lead",
      entityId: interaction.leadId,
      metadata: { 
        interactionId: interaction.id, 
        previousStatus: existing.status, 
        nextStatus: interaction.status,
        previousScore: existing.leadId ? leadForScore?.leadScore : undefined, // Approximation or fetch if needed
        nextScore: leadForScore?.leadScore
      }
    });

    return NextResponse.json({ interaction });
  } catch (error) {
    return handleApiError(error, `/api/interactions/${params.id}`, "PATCH");
  }
}
