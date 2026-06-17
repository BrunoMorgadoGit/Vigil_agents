import { NextResponse } from "next/server";
import { MeetingStatus } from "@prisma/client";
import { requirePermission } from "@/lib/auth/rbac";
import { errorResponse, handleApiError, rateLimitResponse } from "@/lib/errors/ApiError";
import { checkRateLimit, RATE_LIMITS } from "@/lib/security/rateLimit";
import { FUNNEL_STAGES } from "@/constants/funnel";
import { prisma } from "@/lib/prisma";
import { meetingCreateSchema } from "@/lib/validators/meeting";
import { AuditLogService } from "@/services/AuditLogService";
import { FunnelService } from "@/services/FunnelService";

export async function POST(request: Request) {
  try {
    const session = await requirePermission("meeting:create");

    const body = await request.json();
    const parsed = meetingCreateSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("Dados invalidos para reuniao.", 400, "VALIDATION_ERROR");
    }

    const lead = await prisma.lead.findUnique({ where: { id: parsed.data.leadId } });
    if (!lead) {
      return errorResponse("Lead nao encontrado.", 404, "NOT_FOUND");
    }

    const nextStage =
      parsed.data.status === "scheduled" ? FUNNEL_STAGES.MEETING_SCHEDULED : FUNNEL_STAGES.MEETING_REQUESTED;
    if (lead.funnelStage !== nextStage && !FunnelService.canTransition(lead.funnelStage, nextStage)) {
      return errorResponse(
        `Transicao invalida de ${lead.funnelStage} para ${nextStage}.`,
        400,
        "VALIDATION_ERROR"
      );
    }

    const existingActiveMeeting = await prisma.meeting.findFirst({
      where: { 
        leadId: parsed.data.leadId, 
        status: { in: [MeetingStatus.requested, MeetingStatus.scheduled] } 
      },
      orderBy: { createdAt: "desc" }
    });

    // IDEMPOTENCY: If trying to request a meeting and one already exists, just return it
    if (parsed.data.status === MeetingStatus.requested && existingActiveMeeting) {
      return NextResponse.json({ meeting: existingActiveMeeting });
    }

    let meeting;
    if (parsed.data.status === MeetingStatus.scheduled && existingActiveMeeting?.status === MeetingStatus.requested) {
      meeting = await prisma.meeting.update({
        where: { id: existingActiveMeeting.id },
        data: {
          status: MeetingStatus.scheduled,
          scheduledAt: parsed.data.scheduledAt ? new Date(parsed.data.scheduledAt) : null,
          notes: parsed.data.notes ?? existingActiveMeeting.notes
        }
      });
    } else {
      meeting = await prisma.meeting.create({
        data: {
          leadId: parsed.data.leadId,
          status: parsed.data.status,
          salesOwner: parsed.data.salesOwner,
          scheduledAt: parsed.data.scheduledAt ? new Date(parsed.data.scheduledAt) : null,
          notes: parsed.data.notes
        }
      });
    }

    let previousScore = lead.leadScore;
    let nextScore = lead.leadScore;

    if (lead.funnelStage !== nextStage) {
      const updatedLead = await FunnelService.advanceLead({
        leadId: parsed.data.leadId,
        nextStage,
        actor: session.email,
        reason: "meeting_status_updated"
      });
      nextScore = updatedLead.leadScore;
    }

    await AuditLogService.record({
      actor: session.email,
      action: existingActiveMeeting && parsed.data.status === MeetingStatus.scheduled ? "meeting.updated" : "meeting.created",
      entityType: "Lead",
      entityId: parsed.data.leadId,
      metadata: { 
        meetingId: meeting.id, 
        status: meeting.status,
        previousStage: lead.funnelStage,
        nextStage,
        previousScore,
        nextScore
      }
    });

    return NextResponse.json({ meeting }, { status: 201 });
  } catch (error) {
    return handleApiError(error, "/api/meetings", "POST");
  }
}
