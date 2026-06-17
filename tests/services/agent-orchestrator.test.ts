import { InteractionStatus } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { LLMGateway } from "@/lib/llm/LLMGateway";
import { agentRecommendationSchema } from "@/lib/validators/agent";
import { AGENT_COMMUNICATION_PHASES, AgentOrchestrator } from "@/services/AgentOrchestrator";
import { EnrichmentService } from "@/services/EnrichmentService";
import { createTestLead } from "../helpers";

describe("AgentOrchestrator", () => {
  it("gera mensagem pre-evento", async () => {
    const lead = await createTestLead();
    await EnrichmentService.enrichLead(lead.id);

    const result = await AgentOrchestrator.createDraftForLead({
      leadId: lead.id,
      communicationPhase: AGENT_COMMUNICATION_PHASES.PRE_EVENT
    });

    expect(result.message).toContain("Vigil Summit");
    expect(result.decision.decisionType).toBe("PRE_EVENT_SEQUENCE");
  });

  it("gera follow-up pos-evento", async () => {
    const lead = await createTestLead();
    await EnrichmentService.enrichLead(lead.id);

    const result = await AgentOrchestrator.createDraftForLead({
      leadId: lead.id,
      communicationPhase: AGENT_COMMUNICATION_PHASES.POST_EVENT
    });

    expect(result.message).toContain("Vigil Summit");
    expect(result.decision.decisionType).toBe("POST_EVENT_FOLLOWUP");
  });

  it("cria Interaction em status DRAFT", async () => {
    const lead = await createTestLead();

    const result = await AgentOrchestrator.createDraftForLead({
      leadId: lead.id,
      communicationPhase: AGENT_COMMUNICATION_PHASES.PRE_EVENT
    });

    expect(result.interaction.status).toBe(InteractionStatus.draft);
    await expect(prisma.interaction.findUnique({ where: { id: result.interaction.id } })).resolves.toBeTruthy();
  });

  it("cria AgentDecision", async () => {
    const lead = await createTestLead();

    const result = await AgentOrchestrator.createDraftForLead({
      leadId: lead.id,
      communicationPhase: AGENT_COMMUNICATION_PHASES.PRE_EVENT
    });

    const decision = await prisma.agentDecision.findUnique({ where: { id: result.decision.id } });
    expect(decision?.nextAction).toBe(result.nextAction);
  });

  it("valida saida estruturada do LLMGateway", async () => {
    const fallback = {
      next_action: "Criar rascunho de confirmacao",
      channel: "email",
      priority: "medium",
      lead_score_delta: 4,
      no_show_risk: 35,
      personalization_angle: "CISO com interesse em SOC 2",
      message: "Ola, segue uma mensagem personalizada para confirmar presenca no Vigil Summit.",
      reasoning_summary: "Resumo curto e auditavel para teste."
    } as const;

    const result = await LLMGateway.generateStructuredMessage({ prompt: "teste", fallback });

    expect(() => agentRecommendationSchema.parse(result.output)).not.toThrow();
  });

  it("usa MockLLMProvider quando nao houver API key", async () => {
    process.env.LLM_PROVIDER = "openai";
    process.env.OPENAI_API_KEY = "";

    const fallback = {
      next_action: "Criar rascunho de confirmacao",
      channel: "email",
      priority: "medium",
      lead_score_delta: 4,
      no_show_risk: 35,
      personalization_angle: "CISO com interesse em SOC 2",
      message: "Ola, segue uma mensagem personalizada para confirmar presenca no Vigil Summit.",
      reasoning_summary: "Resumo curto e auditavel para teste."
    } as const;

    const result = await LLMGateway.generateStructuredMessage({ prompt: "teste", fallback });

    expect(result.provider).toBe("mock");
    expect(result.modelUsed).toBe("mock-local-rules");
  });
});
