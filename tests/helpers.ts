import { ConsentStatus, FunnelStage, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { DEFAULT_EVENT } from "@/constants/event";

export function jsonRequest(path: string, body: unknown, method = "POST") {
  return new Request(`http://localhost${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
}

export async function createTestEvent(overrides: Partial<Prisma.EventCreateInput> = {}) {
  const eventDate = new Date();
  eventDate.setDate(eventDate.getDate() + 14);

  return prisma.event.create({
    data: {
      ...DEFAULT_EVENT,
      eventDate,
      status: "PUBLISHED",
      ...overrides
    }
  });
}

export async function createTestLead(overrides: Partial<Prisma.LeadUncheckedCreateInput> = {}) {
  const event = overrides.eventId ? null : await createTestEvent();

  return prisma.lead.create({
    data: {
      eventId: overrides.eventId ?? event?.id,
      name: "Mariana Alves",
      email: `mariana.${crypto.randomUUID()}@fintrustbank.com`,
      phone: "+55 11 94000-0101",
      jobTitle: "CISO",
      companyName: "FinTrust Bank",
      linkedinUrl: "https://www.linkedin.com/in/mariana-alves-ciso",
      interestArea: "SOC 2",
      source: "test",
      consentStatus: ConsentStatus.GRANTED,
      funnelStage: FunnelStage.NEW_LEAD,
      leadScore: 35,
      noShowRisk: 40,
      ...overrides
    }
  });
}
