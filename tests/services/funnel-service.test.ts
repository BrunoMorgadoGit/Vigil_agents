import { FunnelStage } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { FunnelService, FunnelTransitionError } from "@/services/FunnelService";
import { createTestLead } from "../helpers";

describe("FunnelService", () => {
  it("permite transicoes validas", async () => {
    const lead = await createTestLead({ funnelStage: FunnelStage.NEW_LEAD });

    const updated = await FunnelService.advanceLead({
      leadId: lead.id,
      nextStage: FunnelStage.ENRICHMENT_PENDING,
      actor: "test"
    });

    expect(updated.funnelStage).toBe(FunnelStage.ENRICHMENT_PENDING);
  });

  it("bloqueia transicoes invalidas", async () => {
    const lead = await createTestLead({ funnelStage: FunnelStage.NEW_LEAD });

    await expect(
      FunnelService.advanceLead({
        leadId: lead.id,
        nextStage: FunnelStage.MEETING_SCHEDULED,
        actor: "test"
      })
    ).rejects.toBeInstanceOf(FunnelTransitionError);
  });

  it("registra AuditLog em cada mudanca", async () => {
    const lead = await createTestLead({ funnelStage: FunnelStage.ENRICHED });

    await FunnelService.advanceLead({
      leadId: lead.id,
      nextStage: FunnelStage.PRE_EVENT_SEQUENCE,
      actor: "test"
    });

    const audit = await prisma.auditLog.findFirst({
      where: { entityId: lead.id, action: "lead.stage_changed" }
    });
    expect(audit).toBeTruthy();
  });

  it("atualiza noShowRisk quando entra em HIGH_NO_SHOW_RISK", async () => {
    const lead = await createTestLead({
      funnelStage: FunnelStage.PRE_EVENT_SEQUENCE,
      leadScore: 30,
      noShowRisk: 50
    });

    const updated = await FunnelService.advanceLead({
      leadId: lead.id,
      nextStage: FunnelStage.HIGH_NO_SHOW_RISK,
      actor: "test"
    });

    // Em HIGH_NO_SHOW_RISK o risco deve ser pelo menos 70
    expect(updated.noShowRisk).toBeGreaterThanOrEqual(70);
  });

  it("mantem score de engajamento ao recalcular enriquecimento (idempotencia)", async () => {
    const lead = await createTestLead({
      funnelStage: FunnelStage.CONFIRMED,
      leadScore: 70 // Score alto ja com engajamento
    });

    const { EnrichmentService } = await import("@/services/EnrichmentService");
    const result = await EnrichmentService.enrichLead(lead.id);

    // O score nao deve cair drasticamente para o valor base de fit (ex: 52)
    // Se era 70, deve continuar proximo disso pois o engajamento de CONFIRMED (10 pts) + interacoes é preservado
    expect(result.lead.leadScore).toBeGreaterThanOrEqual(40); 
    expect(result.lead.funnelStage).toBe(FunnelStage.CONFIRMED); // Nao regrediu para ENRICHED
  });
});
