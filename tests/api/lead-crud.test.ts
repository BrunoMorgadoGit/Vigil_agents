import { describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { GET as listLeads, POST as createLead } from "@/app/api/leads/route";
import { DELETE as deleteLead, GET as getLead, PATCH as updateLead } from "@/app/api/leads/[id]/route";
import { createTestEvent, createTestLead, jsonRequest } from "../helpers";

const validLeadPayload = {
  name: "Rafael Nogueira",
  email: "rafael.nogueira@saudeplus.com",
  phone: "+55 11 94000-0102",
  jobTitle: "Diretor de TI",
  companyName: "SaudePlus",
  linkedinUrl: "https://www.linkedin.com/in/rafael-nogueira",
  interestArea: "LGPD",
  consentStatus: "GRANTED"
};

describe("Lead CRUD API", () => {
  it("cria lead", async () => {
    await createTestEvent();

    const response = await createLead(jsonRequest("/api/leads", validLeadPayload));
    const body = await response.json();

    expect(response.status).toBe(201);
    expect(body.lead.email).toBe(validLeadPayload.email);
    expect(body.lead.funnelStage).toBe("NEW_LEAD");
  });

  it("lista leads", async () => {
    await createTestLead();

    const response = await listLeads();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.leads).toHaveLength(1);
  });

  it("busca lead por ID", async () => {
    const lead = await createTestLead();

    const response = await getLead(new Request("http://localhost/api/leads/id"), { params: { id: lead.id } });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.lead.id).toBe(lead.id);
  });

  it("atualiza lead", async () => {
    const lead = await createTestLead();

    const response = await updateLead(jsonRequest(`/api/leads/${lead.id}`, { jobTitle: "CTO" }, "PATCH"), {
      params: { id: lead.id }
    });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.lead.jobTitle).toBe("CTO");
    await expect(prisma.auditLog.findFirst({ where: { action: "lead.updated" } })).resolves.toBeTruthy();
  });

  it("deleta lead", async () => {
    const lead = await createTestLead();

    const response = await deleteLead(new Request(`http://localhost/api/leads/${lead.id}`, { method: "DELETE" }), {
      params: { id: lead.id }
    });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.deleted).toBe(true);
    await expect(prisma.lead.findUnique({ where: { id: lead.id } })).resolves.toBeNull();
  });

  it("retorna 404 para lead inexistente", async () => {
    const response = await getLead(new Request("http://localhost/api/leads/missing"), { params: { id: "missing" } });

    expect(response.status).toBe(404);
  });

  it("valida erro quando e-mail obrigatorio estiver ausente", async () => {
    await createTestEvent();
    const { email: _email, ...payload } = validLeadPayload;

    const response = await createLead(jsonRequest("/api/leads", payload));

    expect(response.status).toBe(400);
  });

  it("valida erro quando consentimento LGPD nao for aceito", async () => {
    await createTestEvent();

    const response = await createLead(
      jsonRequest("/api/leads", {
        ...validLeadPayload,
        email: "sem.consentimento@empresa.com",
        consentStatus: "REVOKED"
      })
    );

    expect(response.status).toBe(400);
  });
});
