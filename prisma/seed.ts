import { FunnelStage, Prisma, PrismaClient, UserRole } from "@prisma/client";
import { DEFAULT_EVENT } from "../src/constants/event";
import { hashPassword } from "../src/lib/auth/password";

const prisma = new PrismaClient();

type SeedLead = {
  lead: Omit<Prisma.LeadUncheckedCreateInput, "id" | "eventId" | "createdAt" | "updatedAt">;
  enrichment?: Omit<Prisma.LeadEnrichmentUncheckedCreateInput, "id" | "leadId" | "enrichedAt">;
};

const eventDate = new Date();
eventDate.setDate(eventDate.getDate() + 14);
eventDate.setHours(9, 0, 0, 0);

const seedLeads: SeedLead[] = [
  {
    lead: {
      name: "Mariana Alves",
      email: "mariana.alves@fintrustbank.com",
      phone: "+55 11 94000-0101",
      jobTitle: "CISO",
      companyName: "FinTrust Bank",
      linkedinUrl: "https://www.linkedin.com/in/mariana-alves-ciso",
      interestArea: "SOC 2",
      funnelStage: FunnelStage.CONFIRMED,
      leadScore: 88,
      noShowRisk: 18,
      source: "synthetic_seed",
      consentStatus: "GRANTED"
    },
    enrichment: {
      industry: "Servicos financeiros",
      companySize: "1000-5000 funcionarios",
      seniorityLevel: "Executive",
      securitySignals: ["compliance-driven", "board-level-priority"],
      enrichmentSource: "seed-simulation",
      confidenceScore: 0.86
    }
  },
  {
    lead: {
      name: "Rafael Nogueira",
      email: "rafael.nogueira@saudeplus.com",
      phone: "+55 11 94000-0102",
      jobTitle: "Diretor de TI",
      companyName: "SaudePlus",
      linkedinUrl: "https://www.linkedin.com/in/rafael-nogueira",
      interestArea: "LGPD",
      funnelStage: FunnelStage.PRE_EVENT_SEQUENCE,
      leadScore: 76,
      noShowRisk: 42,
      source: "synthetic_seed",
      consentStatus: "GRANTED"
    },
    enrichment: {
      industry: "Saude",
      companySize: "1000-5000 funcionarios",
      seniorityLevel: "Director",
      securitySignals: ["compliance-driven", "privacy-governance"],
      enrichmentSource: "seed-simulation",
      confidenceScore: 0.82
    }
  },
  {
    lead: {
      name: "Carolina Mendes",
      email: "carolina.mendes@retailnova.com",
      jobTitle: "Head de Seguranca",
      companyName: "Retail Nova Group",
      linkedinUrl: "https://www.linkedin.com/in/carolina-mendes-security",
      interestArea: "Vulnerabilidades",
      funnelStage: FunnelStage.ENRICHED,
      leadScore: 81,
      noShowRisk: 39,
      source: "synthetic_seed",
      consentStatus: "GRANTED"
    },
    enrichment: {
      industry: "Varejo",
      companySize: "5000+ funcionarios",
      seniorityLevel: "Director",
      securitySignals: ["exposure-management", "enterprise-attack-surface"],
      enrichmentSource: "seed-simulation",
      confidenceScore: 0.8
    }
  },
  {
    lead: {
      name: "Eduardo Lima",
      email: "eduardo.lima@energygrid.com",
      phone: "+55 21 94000-0104",
      jobTitle: "CTO",
      companyName: "EnergyGrid Corp",
      interestArea: "IA em seguranca",
      funnelStage: FunnelStage.HIGH_NO_SHOW_RISK,
      leadScore: 84,
      noShowRisk: 71,
      source: "synthetic_seed",
      consentStatus: "GRANTED"
    },
    enrichment: {
      industry: "Energia",
      companySize: "1000-5000 funcionarios",
      seniorityLevel: "Executive",
      securitySignals: ["ai-security-transformation", "board-level-priority"],
      enrichmentSource: "seed-simulation",
      confidenceScore: 0.84
    }
  },
  {
    lead: {
      name: "Patricia Rocha",
      email: "patricia.rocha@agroholding.com",
      jobTitle: "Gestora de Risco",
      companyName: "Agro Holding",
      interestArea: "Gestao de risco",
      funnelStage: FunnelStage.NEW_LEAD,
      leadScore: 51,
      noShowRisk: 48,
      source: "synthetic_seed",
      consentStatus: "GRANTED"
    }
  },
  {
    lead: {
      name: "Lucas Ferraz",
      email: "lucas.ferraz@cloudscale.tech",
      jobTitle: "VP de Engenharia",
      companyName: "CloudScale Tech",
      linkedinUrl: "https://www.linkedin.com/in/lucas-ferraz",
      interestArea: "ISO 27001",
      funnelStage: FunnelStage.ATTENDED,
      leadScore: 92,
      noShowRisk: 4,
      source: "synthetic_seed",
      consentStatus: "GRANTED"
    },
    enrichment: {
      industry: "Tecnologia B2B",
      companySize: "200-1000 funcionarios",
      seniorityLevel: "Executive",
      securitySignals: ["compliance-driven", "social-profile-available"],
      enrichmentSource: "seed-simulation",
      confidenceScore: 0.88
    }
  },
  {
    lead: {
      name: "Bianca Torres",
      email: "bianca.torres@segurosprime.com",
      phone: "+55 11 94000-0107",
      jobTitle: "CIO",
      companyName: "Seguros Prime",
      interestArea: "LGPD",
      funnelStage: FunnelStage.POST_EVENT_FOLLOWUP,
      leadScore: 86,
      noShowRisk: 7,
      source: "synthetic_seed",
      consentStatus: "GRANTED"
    },
    enrichment: {
      industry: "Seguros",
      companySize: "1000-5000 funcionarios",
      seniorityLevel: "Executive",
      securitySignals: ["compliance-driven", "privacy-governance"],
      enrichmentSource: "seed-simulation",
      confidenceScore: 0.87
    }
  },
  {
    lead: {
      name: "Andre Martins",
      email: "andre.martins@meddatahealth.com",
      jobTitle: "Gerente de Governanca de TI",
      companyName: "MedData Health",
      interestArea: "SOC 2",
      funnelStage: FunnelStage.MEETING_REQUESTED,
      leadScore: 79,
      noShowRisk: 6,
      source: "synthetic_seed",
      consentStatus: "GRANTED"
    },
    enrichment: {
      industry: "Saude",
      companySize: "1000-5000 funcionarios",
      seniorityLevel: "Manager",
      securitySignals: ["compliance-driven", "risk-governance"],
      enrichmentSource: "seed-simulation",
      confidenceScore: 0.81
    }
  }
];

async function resetDatabase() {
  await prisma.auditLog.deleteMany();
  await prisma.meeting.deleteMany();
  await prisma.agentDecision.deleteMany();
  await prisma.interaction.deleteMany();
  await prisma.leadEnrichment.deleteMany();
  await prisma.lead.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();
}

async function assertSeedDatabaseConnection() {
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown database connection error.";
    throw new Error(`Database connection failed during seed. Check DATABASE_URL and PostgreSQL status. ${message}`);
  }
}

async function main() {
  await assertSeedDatabaseConnection();
  await resetDatabase();

  // Seed users with roles
  const adminPasswordHash = await hashPassword("admin123");
  const salesPasswordHash = await hashPassword("sales123");
  const viewerPasswordHash = await hashPassword("viewer123");

  await prisma.user.createMany({
    data: [
      {
        name: "Admin Vigil",
        email: "admin@vigil.ai",
        passwordHash: adminPasswordHash,
        role: UserRole.ADMIN
      },
      {
        name: "Sales Rep",
        email: "sales@vigil.ai",
        passwordHash: salesPasswordHash,
        role: UserRole.SALES
      },
      {
        name: "Viewer Only",
        email: "viewer@vigil.ai",
        passwordHash: viewerPasswordHash,
        role: UserRole.VIEWER
      }
    ]
  });

  const event = await prisma.event.create({
    data: {
      ...DEFAULT_EVENT,
      eventDate,
      status: "PUBLISHED"
    }
  });

  for (const [index, seedLead] of seedLeads.entries()) {
    const createdLead = await prisma.lead.create({
      data: {
        ...seedLead.lead,
        eventId: event.id
      }
    });

    if (seedLead.enrichment) {
      await prisma.leadEnrichment.create({
        data: {
          ...seedLead.enrichment,
          leadId: createdLead.id
        }
      });
    }

    await prisma.interaction.create({
      data: {
        leadId: createdLead.id,
        channel: "email",
        direction: "outbound",
        phase: createdLead.funnelStage === FunnelStage.POST_EVENT_FOLLOWUP ? "post_event" : "pre_event",
        messageContent: `Mensagem inicial personalizada sobre ${createdLead.interestArea} para ${createdLead.companyName}.`,
        status: index % 3 === 0 ? "sent" : "draft"
      }
    });

    await prisma.agentDecision.create({
      data: {
        leadId: createdLead.id,
        decisionType: "seed_baseline",
        currentStage: createdLead.funnelStage,
        nextAction: "Manter lead na regua apropriada e revisar proxima melhor acao.",
        reasoningSummary: "Seed demonstra rastreabilidade inicial do agente por etapa do funil.",
        personalizationAngle: `${createdLead.jobTitle} com interesse em ${createdLead.interestArea}`,
        promptVersion: "seed-v1",
        modelUsed: "mock-local-rules"
      }
    });

    await prisma.auditLog.create({
      data: {
        actor: "seed",
        action: "lead.created",
        entityType: "Lead",
        entityId: createdLead.id,
        metadata: { source: "synthetic_seed" }
      }
    });
  }

  const meetingLead = await prisma.lead.findUnique({ where: { email: "andre.martins@meddatahealth.com" } });
  if (meetingLead) {
    await prisma.meeting.create({
      data: {
        leadId: meetingLead.id,
        status: "requested",
        salesOwner: "Ana Sales",
        notes: "Lead pediu conversa sobre SOC 2 e governanca para saude."
      }
    });
  }

  console.log(`Seed completed: ${seedLeads.length} leads for ${event.name}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
