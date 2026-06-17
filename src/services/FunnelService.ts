import { FunnelStage } from "@prisma/client";
import { ALLOWED_FUNNEL_TRANSITIONS, FUNNEL_AUDIT_ACTIONS, FUNNEL_STAGES } from "@/constants/funnel";
import { prisma } from "@/lib/prisma";
import { LeadScoringService } from "@/services/LeadScoringService";
import { AdvanceLeadInput, FunnelScoreImpact, FunnelTransition } from "@/types/funnel";

export class FunnelTransitionError extends Error {
  constructor(transition: FunnelTransition) {
    super(`Invalid transition from ${transition.from} to ${transition.to}`);
    this.name = "FunnelTransitionError";
  }
}

function clampPercentage(value: number) {
  return Math.max(0, Math.min(100, value));
}

export class FunnelService {
  static canTransition(from: FunnelStage, to: FunnelStage) {
    const allowedTransitions = ALLOWED_FUNNEL_TRANSITIONS[from] as readonly FunnelStage[];
    return allowedTransitions.includes(to);
  }

  static validateTransition(from: FunnelStage, to: FunnelStage) {
    const transition = { from, to };
    if (!this.canTransition(from, to)) {
      throw new FunnelTransitionError(transition);
    }

    return transition;
  }

  static calculateScoreImpact(input: {
    currentStage: FunnelStage;
    nextStage: FunnelStage;
    leadScore: number;
    currentNoShowRisk: number;
    hasReply: boolean;
  }): FunnelScoreImpact {
    const scoreDeltaByStage: Partial<Record<FunnelStage, number>> = {
      [FUNNEL_STAGES.ENRICHED]: 5,
      [FUNNEL_STAGES.CONFIRMED]: 8,
      [FUNNEL_STAGES.ATTENDED]: 15,
      [FUNNEL_STAGES.NO_SHOW]: -10,
      [FUNNEL_STAGES.POST_EVENT_FOLLOWUP]: 3,
      [FUNNEL_STAGES.MEETING_REQUESTED]: 12,
      [FUNNEL_STAGES.MEETING_SCHEDULED]: 10,
      [FUNNEL_STAGES.DISQUALIFIED]: -30
    };

    const scoreDelta = scoreDeltaByStage[input.nextStage] ?? 0;
    const adjustedLeadScore = clampPercentage(input.leadScore + scoreDelta);
    const confirmed = input.nextStage === FUNNEL_STAGES.CONFIRMED || input.currentStage === FUNNEL_STAGES.CONFIRMED;

    const estimatedRisk = LeadScoringService.estimateNoShowRisk({
      currentRisk: input.currentNoShowRisk,
      leadScore: adjustedLeadScore,
      confirmed,
      hasReply: input.hasReply
    });

    const noShowRiskByStage: Partial<Record<FunnelStage, number>> = {
      [FUNNEL_STAGES.ATTENDED]: 0,
      [FUNNEL_STAGES.NO_SHOW]: 100,
      [FUNNEL_STAGES.HIGH_NO_SHOW_RISK]: Math.max(70, estimatedRisk),
      [FUNNEL_STAGES.MEETING_REQUESTED]: 0,
      [FUNNEL_STAGES.MEETING_SCHEDULED]: 0,
      [FUNNEL_STAGES.DISQUALIFIED]: 0
    };

    return {
      scoreDelta,
      noShowRisk: clampPercentage(noShowRiskByStage[input.nextStage] ?? estimatedRisk)
    };
  }

  static async advanceLead(input: AdvanceLeadInput) {
    return prisma.$transaction(async (tx) => {
      const lead = await tx.lead.findUnique({
        where: { id: input.leadId },
        include: { interactions: true, enrichment: true, meetings: true }
      });
      if (!lead) throw new Error("Lead não encontrado");

      // Idempotência: Evita processamento se o lead já estiver no estágio alvo
      if (lead.funnelStage === input.nextStage) {
        return lead;
      }

      this.validateTransition(lead.funnelStage, input.nextStage);
      
      const fitScore = LeadScoringService.calculateFitScore(lead, lead.enrichment);
      const engagementScore = LeadScoringService.calculateEngagementScore(input.nextStage, lead.interactions.length);
      const commercialScore = LeadScoringService.calculateCommercialScore(input.nextStage, lead.meetings);
      
      const nextLeadScore = LeadScoringService.calculatePriorityScore(fitScore, engagementScore, commercialScore);

      const hasReply = lead.interactions.some((interaction) => Boolean(interaction.repliedAt));
      const confirmed = input.nextStage === FUNNEL_STAGES.CONFIRMED || 
                       ([FUNNEL_STAGES.ATTENDED, FUNNEL_STAGES.POST_EVENT_FOLLOWUP, FUNNEL_STAGES.MEETING_REQUESTED, FUNNEL_STAGES.MEETING_SCHEDULED] as FunnelStage[]).includes(input.nextStage);

      const noShowRisk = LeadScoringService.estimateNoShowRisk({
        currentRisk: lead.noShowRisk,
        leadScore: nextLeadScore,
        confirmed,
        hasReply,
        stage: input.nextStage
      });

      const updated = await tx.lead.update({
        where: { id: input.leadId },
        data: {
          funnelStage: input.nextStage,
          noShowRisk,
          leadScore: nextLeadScore
        }
      });

      await tx.auditLog.create({
        data: {
          actor: input.actor ?? "system",
          action: FUNNEL_AUDIT_ACTIONS.STAGE_CHANGED,
          entityType: "Lead",
          entityId: input.leadId,
          metadata: {
            previousStage: lead.funnelStage,
            nextStage: input.nextStage,
            reason: input.reason ?? "manual_transition",
            previousScore: lead.leadScore,
            nextScore: nextLeadScore,
            fitScore,
            engagementScore,
            commercialScore,
            previousNoShowRisk: lead.noShowRisk,
            nextNoShowRisk: noShowRisk
          }
        }
      });

      return updated;
    });
  }

  static assertRequiredDemoTransitions() {
    const requiredTransitions: FunnelTransition[] = [
      { from: FUNNEL_STAGES.NEW_LEAD, to: FUNNEL_STAGES.ENRICHMENT_PENDING },
      { from: FUNNEL_STAGES.ENRICHED, to: FUNNEL_STAGES.PRE_EVENT_SEQUENCE },
      { from: FUNNEL_STAGES.CONFIRMED, to: FUNNEL_STAGES.ATTENDED },
      { from: FUNNEL_STAGES.ATTENDED, to: FUNNEL_STAGES.POST_EVENT_FOLLOWUP },
      { from: FUNNEL_STAGES.POST_EVENT_FOLLOWUP, to: FUNNEL_STAGES.MEETING_REQUESTED },
      { from: FUNNEL_STAGES.MEETING_REQUESTED, to: FUNNEL_STAGES.MEETING_SCHEDULED }
    ];

    return requiredTransitions.map((transition) => {
      this.validateTransition(transition.from, transition.to);
      return {
        ...transition,
        valid: true
      }
    });
  }
}
