import { describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { EnrichmentLeadNotFoundError, EnrichmentService } from "@/services/EnrichmentService";
import { createTestLead } from "../helpers";

describe("EnrichmentService", () => {
  it("enriquece lead existente", async () => {
    const lead = await createTestLead({ jobTitle: "CTO", interestArea: "ISO 27001" });

    const result = await EnrichmentService.enrichLead(lead.id);

    expect(result.enrichment.leadId).toBe(lead.id);
    expect(result.enrichment.seniorityLevel).toBe("Executive");
    expect(result.enrichment.securitySignals).toContain("compliance-driven");
  });

  it("salva LeadEnrichment no banco", async () => {
    const lead = await createTestLead();

    await EnrichmentService.enrichLead(lead.id);

    const enrichment = await prisma.leadEnrichment.findUnique({ where: { leadId: lead.id } });
    expect(enrichment).toBeTruthy();
    expect(enrichment?.industry).toBe("Servicos financeiros");
  });

  it("atualiza funnelStage para ENRICHED", async () => {
    const lead = await createTestLead();

    await EnrichmentService.enrichLead(lead.id);

    const updated = await prisma.lead.findUniqueOrThrow({ where: { id: lead.id } });
    expect(updated.funnelStage).toBe("ENRICHED");
  });

  it("atualiza leadScore", async () => {
    const lead = await createTestLead({ leadScore: 10 });

    await EnrichmentService.enrichLead(lead.id);

    const updated = await prisma.lead.findUniqueOrThrow({ where: { id: lead.id } });
    expect(updated.leadScore).toBeGreaterThan(lead.leadScore);
  });

  it("cria AuditLog", async () => {
    const lead = await createTestLead();

    await EnrichmentService.enrichLead(lead.id);

    const audit = await prisma.auditLog.findFirst({
      where: { entityId: lead.id, action: "lead.enriched" }
    });
    expect(audit).toBeTruthy();
  });

  it("retorna erro para lead inexistente", async () => {
    await expect(EnrichmentService.enrichLead("missing-lead")).rejects.toBeInstanceOf(EnrichmentLeadNotFoundError);
  });
});
