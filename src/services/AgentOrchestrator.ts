import {
  AgentDecision,
  Event,
  Interaction,
  InteractionChannel,
  InteractionPhase,
  InteractionStatus,
  Lead,
  LeadEnrichment,
  Prisma
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { LLMGateway } from "@/lib/llm/LLMGateway";
import { CommunicationService } from "@/services/CommunicationService";
import { FunnelService } from "@/services/FunnelService";
import { AgentRecommendation, LLMGenerationResult } from "@/types/agent";

export const AGENT_COMMUNICATION_PHASES = {
  PRE_EVENT: "PRE_EVENT",
  POST_EVENT: "POST_EVENT"
} as const;

export type AgentCommunicationPhase =
  (typeof AGENT_COMMUNICATION_PHASES)[keyof typeof AGENT_COMMUNICATION_PHASES];

type LeadWithContext = Lead & {
  enrichment: LeadEnrichment | null;
  interactions: Interaction[];
  event: Event | null;
};

type OrchestratorContext = {
  lead: Lead;
  enrichment: LeadEnrichment | null;
  interactions: Interaction[];
  currentStage: Lead["funnelStage"];
  event: Event;
  communicationPhase: AgentCommunicationPhase;
};

type AgentOrchestratorResult = {
  message: string;
  nextAction: string;
  recommendation: AgentRecommendation;
  decision: AgentDecision;
  interaction: Interaction;
  audit: {
    modelUsed: string;
    promptVersion: string;
    provider: string;
    usedFallback: boolean;
  };
};

const interactionChannelByAgentChannel: Record<AgentRecommendation["channel"], InteractionChannel> = {
  email: InteractionChannel.email,
  whatsapp: InteractionChannel.whatsapp,
  dashboard: InteractionChannel.dashboard
};

export class AgentLeadNotFoundError extends Error {
  constructor(leadId: string) {
    super(`Lead not found: ${leadId}`);
    this.name = "AgentLeadNotFoundError";
  }
}

export class AgentEventContextMissingError extends Error {
  constructor(leadId: string) {
    super(`Lead is not associated with an event: ${leadId}`);
    this.name = "AgentEventContextMissingError";
  }
}

function clampPercentage(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function buildCommunicationDraft(context: OrchestratorContext) {
  if (context.communicationPhase === AGENT_COMMUNICATION_PHASES.POST_EVENT) {
    return CommunicationService.generatePostEventMessage({
      lead: context.lead,
      enrichment: context.enrichment,
      event: context.event
    });
  }

  return CommunicationService.generatePreEventMessage({
    lead: context.lead,
    enrichment: context.enrichment,
    event: context.event
  });
}

function buildFallbackRecommendation(context: OrchestratorContext, message: string): AgentRecommendation {
  const executive = /(ciso|cto|cio|diretor|director|head|chief|vp)/i.test(context.lead.jobTitle);
  const postEvent = context.communicationPhase === AGENT_COMMUNICATION_PHASES.POST_EVENT;

  return {
    next_action: postEvent
      ? "Criar rascunho de follow-up comercial com CTA para reuniao"
      : executive
        ? "Criar rascunho executivo para confirmar presenca"
        : "Criar rascunho de nutricao pre-evento",
    channel: "email",
    priority: executive || context.lead.noShowRisk > 65 ? "high" : "medium",
    lead_score_delta: postEvent ? 6 : executive ? 8 : 4,
    no_show_risk: clampPercentage(context.lead.noShowRisk - (postEvent ? 0 : executive ? 8 : 4)),
    personalization_angle: `${context.lead.jobTitle} em ${context.lead.companyName}, interesse em ${context.lead.interestArea}${context.enrichment?.industry ? `, setor ${context.enrichment.industry}` : ""}`,
    message,
    reasoning_summary:
      "Recomendacao baseada em etapa do funil, senioridade, interesse declarado e contexto comercial do evento."
  };
}

function serializeStructuredContext(context: OrchestratorContext) {
  return {
    communication_phase: context.communicationPhase,
    event: {
      id: context.event.id,
      name: context.event.name,
      description: context.event.description,
      event_date: context.event.eventDate.toISOString(),
      location: context.event.location,
      audience_segment: context.event.audienceSegment,
      status: context.event.status
    },
    lead: {
      id: context.lead.id,
      name: context.lead.name,
      email_domain: context.lead.email.split("@")[1] ?? null,
      job_title: context.lead.jobTitle,
      company_name: context.lead.companyName,
      interest_area: context.lead.interestArea,
      funnel_stage: context.currentStage,
      lead_score: context.lead.leadScore,
      no_show_risk: context.lead.noShowRisk,
      source: context.lead.source,
      consent_status: context.lead.consentStatus
    },
    enrichment: context.enrichment
      ? {
          industry: context.enrichment.industry,
          company_size: context.enrichment.companySize,
          seniority_level: context.enrichment.seniorityLevel,
          security_signals: context.enrichment.securitySignals,
          confidence_score: context.enrichment.confidenceScore,
          enrichment_source: context.enrichment.enrichmentSource
        }
      : null,
    interaction_history: context.interactions.map((interaction) => ({
      channel: interaction.channel,
      direction: interaction.direction,
      phase: interaction.phase,
      status: interaction.status,
      created_at: interaction.createdAt.toISOString(),
      opened_at: interaction.openedAt?.toISOString() ?? null,
      replied_at: interaction.repliedAt?.toISOString() ?? null,
      message_preview: interaction.messageContent.slice(0, 240)
    })),
    business_rules: {
      never_send_automatically: true,
      output_becomes_draft_for_human_review: true,
      reasoning_summary_must_be_audit_safe: true,
      do_not_expose_chain_of_thought: true,
      objective:
        context.communicationPhase === AGENT_COMMUNICATION_PHASES.POST_EVENT
          ? "converter participante ou lead pos-evento em reuniao comercial"
          : "aumentar confirmacao e reduzir risco de no-show antes do evento"
    }
  };
}

function buildPrompt(context: OrchestratorContext) {
  return [
    "You are an enterprise B2B commercial orchestration agent for a cybersecurity event.",
    "Use the structured context to recommend the next best human-reviewed action.",
    "Do not send any message. Create a draft only.",
    "Do not expose chain-of-thought; reasoning_summary must be short and audit-safe.",
    "Write message in Portuguese.",
    LLMGateway.buildJsonInstruction(),
    "Structured context:",
    JSON.stringify(serializeStructuredContext(context), null, 2)
  ].join("\n\n");
}

function decisionTypeForPhase(phase: AgentCommunicationPhase) {
  return phase === AGENT_COMMUNICATION_PHASES.POST_EVENT ? "POST_EVENT_FOLLOWUP" : "PRE_EVENT_SEQUENCE";
}

function interactionPhaseForCommunication(
  communicationPhase: AgentCommunicationPhase,
  generatedPhase: InteractionPhase
) {
  return communicationPhase === AGENT_COMMUNICATION_PHASES.POST_EVENT ? InteractionPhase.post_event : generatedPhase;
}

export class AgentOrchestrator {
  static buildContext(input: {
    lead: Lead;
    enrichment: LeadEnrichment | null;
    interactions: Interaction[];
    currentStage: Lead["funnelStage"];
    event: Event;
    communicationPhase: AgentCommunicationPhase;
  }): OrchestratorContext {
    return input;
  }

  static async generateRecommendation(context: OrchestratorContext): Promise<LLMGenerationResult> {
    const generatedDraft = buildCommunicationDraft(context);
    const fallback = buildFallbackRecommendation(context, generatedDraft.message);
    const prompt = buildPrompt(context);

    return LLMGateway.generateStructuredMessage({ prompt, fallback });
  }

  static async createDraftForLead(input: {
    leadId: string;
    communicationPhase: AgentCommunicationPhase;
  }): Promise<AgentOrchestratorResult> {
    const leadWithContext = await prisma.lead.findUnique({
      where: { id: input.leadId },
      include: {
        enrichment: true,
        interactions: { orderBy: { createdAt: "desc" }, take: 12 },
        event: true
      }
    });

    if (!leadWithContext) throw new AgentLeadNotFoundError(input.leadId);
    if (!leadWithContext.event) throw new AgentEventContextMissingError(input.leadId);

    return this.createDraftFromContext(leadWithContext, input.communicationPhase);
  }

  static async recommendNextAction(input: {
    leadId: string;
    phase?: "pre_event" | "post_event";
  }): Promise<AgentOrchestratorResult> {
    return this.createDraftForLead({
      leadId: input.leadId,
      communicationPhase:
        input.phase === "post_event" ? AGENT_COMMUNICATION_PHASES.POST_EVENT : AGENT_COMMUNICATION_PHASES.PRE_EVENT
    });
  }

  private static async createDraftFromContext(
    leadWithContext: LeadWithContext,
    communicationPhase: AgentCommunicationPhase
  ): Promise<AgentOrchestratorResult> {
    if (!leadWithContext.event) throw new AgentEventContextMissingError(leadWithContext.id);

    const context = this.buildContext({
      lead: leadWithContext,
      enrichment: leadWithContext.enrichment,
      interactions: leadWithContext.interactions,
      currentStage: leadWithContext.funnelStage,
      event: leadWithContext.event,
      communicationPhase
    });

    const generatedDraft = buildCommunicationDraft(context);
    const llmResult = await this.generateRecommendation(context);

    const persisted = await prisma.$transaction(async (tx) => {
      const decision = await tx.agentDecision.create({
        data: {
          leadId: leadWithContext.id,
          decisionType: decisionTypeForPhase(communicationPhase),
          currentStage: leadWithContext.funnelStage,
          nextAction: llmResult.output.next_action,
          reasoningSummary: llmResult.output.reasoning_summary,
          personalizationAngle: llmResult.output.personalization_angle,
          promptVersion: llmResult.promptVersion,
          modelUsed: llmResult.modelUsed
        }
      });

      const interaction = await tx.interaction.create({
        data: {
          leadId: leadWithContext.id,
          channel: interactionChannelByAgentChannel[llmResult.output.channel],
          direction: "outbound",
          phase: interactionPhaseForCommunication(communicationPhase, generatedDraft.phase),
          messageContent: llmResult.output.message,
          status: InteractionStatus.draft
        }
      });

      await tx.auditLog.create({
        data: {
          actor: "agent",
          action: "agent.draft_created",
          entityType: "Lead",
          entityId: leadWithContext.id,
          metadata: {
            decisionId: decision.id,
            interactionId: interaction.id,
            decisionType: decision.decisionType,
            communicationPhase,
            nextAction: llmResult.output.next_action,
            priority: llmResult.output.priority,
            channel: llmResult.output.channel,
            leadScoreDelta: llmResult.output.lead_score_delta,
            noShowRisk: llmResult.output.no_show_risk,
            modelUsed: llmResult.modelUsed,
            promptVersion: llmResult.promptVersion,
            provider: llmResult.provider,
            usedFallback: llmResult.usedFallback,
            humanInTheLoop: true,
            autoSent: false
          } satisfies Prisma.InputJsonObject
        }
      });

      return { decision, interaction };
    });

    const nextStage = communicationPhase === AGENT_COMMUNICATION_PHASES.POST_EVENT
      ? ("POST_EVENT_FOLLOWUP" as const)
      : ("PRE_EVENT_SEQUENCE" as const);

    try {
      await FunnelService.advanceLead({
        leadId: leadWithContext.id,
        nextStage,
        reason: `agent_draft_created_${communicationPhase.toLowerCase()}`,
        actor: "agent"
      });
    } catch (e) {
      console.warn("Funnel transition failed during draft creation:", e);
    }

    return {
      message: llmResult.output.message,
      nextAction: llmResult.output.next_action,
      recommendation: llmResult.output,
      decision: persisted.decision,
      interaction: persisted.interaction,
      audit: {
        modelUsed: llmResult.modelUsed,
        promptVersion: llmResult.promptVersion,
        provider: llmResult.provider,
        usedFallback: llmResult.usedFallback
      }
    };
  }
}
