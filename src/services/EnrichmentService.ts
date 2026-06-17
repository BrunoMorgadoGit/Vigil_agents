import { Lead, Prisma, FunnelStage } from "@prisma/client";
import { FUNNEL_STAGES } from "@/constants/funnel";
import { prisma } from "@/lib/prisma";
import { LeadScoringService } from "@/services/LeadScoringService";

type SeniorityLevel = "Executive" | "Director" | "Manager" | "Specialist";

type EnrichmentSignals = {
  industry: string;
  companySize: string;
  seniorityLevel: SeniorityLevel;
  securitySignals: string[];
  enrichmentSource: string;
  confidenceScore: number;
};

const SENIORITY_KEYWORDS: Record<SeniorityLevel, string[]> = {
  Executive: ["ciso", "cto", "cio", "chief", "vp"],
  Director: ["diretor", "director", "head"],
  Manager: ["gerente", "manager", "gestor", "coordenador"],
  Specialist: []
};

const COMPLIANCE_INTERESTS = ["LGPD", "ISO 27001", "SOC 2"];
const SECURITY_OPERATIONS_INTERESTS = ["Vulnerabilidades", "IA em seguranca"];

const INDUSTRY_RULES = [
  { industry: "Servicos financeiros", keywords: ["bank", "banco", "fin", "capital", "pay", "credito"] },
  { industry: "Saude", keywords: ["health", "saude", "med", "clinic", "hospital"] },
  { industry: "Energia", keywords: ["energy", "energia", "grid", "power"] },
  { industry: "Varejo", keywords: ["retail", "varejo", "market", "store"] },
  { industry: "Seguros", keywords: ["seguro", "seguros", "insurance"] },
  { industry: "Tecnologia B2B", keywords: ["cloud", "tech", "software", "data", "ai", "cyber"] },
  { industry: "Agronegocio", keywords: ["agro", "farm", "crop"] }
];

const ENTERPRISE_COMPANY_SIGNALS = ["group", "holding", "global", "corp", "prime", "trust"];
const MID_MARKET_DOMAIN_SIGNALS = ["tech", "cloud", "data", "health", "energy", "seguros", "fin"];
const PUBLIC_EMAIL_DOMAINS = ["gmail.com", "hotmail.com", "outlook.com", "yahoo.com", "icloud.com"];

export class EnrichmentLeadNotFoundError extends Error {
  constructor(leadId: string) {
    super(`Lead not found: ${leadId}`);
    this.name = "EnrichmentLeadNotFoundError";
  }
}

function clampScore(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function clampConfidence(value: number) {
  return Math.max(0.35, Math.min(0.95, Number(value.toFixed(2))));
}

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function extractDomain(email: string) {
  return email.split("@")[1]?.toLowerCase() ?? "";
}

function isCorporateDomain(domain: string) {
  return Boolean(domain) && !PUBLIC_EMAIL_DOMAINS.includes(domain);
}

function inferIndustry(lead: Pick<Lead, "companyName" | "email" | "interestArea">) {
  const domain = extractDomain(lead.email);
  const searchable = normalize(`${lead.companyName} ${domain}`);
  const match = INDUSTRY_RULES.find((rule) => rule.keywords.some((keyword) => searchable.includes(keyword)));

  if (match) return match.industry;
  if (lead.interestArea === "SOC 2" || lead.interestArea === "IA em seguranca") return "Tecnologia B2B";
  if (lead.interestArea === "LGPD") return "Enterprise services";

  return "Enterprise services";
}

function inferCompanySize(lead: Pick<Lead, "companyName" | "email" | "jobTitle">) {
  const domain = extractDomain(lead.email);
  const searchable = normalize(`${lead.companyName} ${domain} ${lead.jobTitle}`);

  if (ENTERPRISE_COMPANY_SIGNALS.some((signal) => searchable.includes(signal))) return "5000+ funcionarios";
  if (MID_MARKET_DOMAIN_SIGNALS.some((signal) => searchable.includes(signal))) return "1000-5000 funcionarios";
  if (isCorporateDomain(domain)) return "200-1000 funcionarios";

  return "Tamanho nao confirmado";
}

function inferSeniority(jobTitle: string): SeniorityLevel {
  const title = normalize(jobTitle);

  if (SENIORITY_KEYWORDS.Executive.some((keyword) => title.includes(keyword))) return "Executive";
  if (SENIORITY_KEYWORDS.Director.some((keyword) => title.includes(keyword))) return "Director";
  if (SENIORITY_KEYWORDS.Manager.some((keyword) => title.includes(keyword))) return "Manager";

  return "Specialist";
}

function inferSecuritySignals(lead: Pick<Lead, "interestArea" | "linkedinUrl">, seniorityLevel: SeniorityLevel) {
  const signals = new Set<string>();

  if (COMPLIANCE_INTERESTS.includes(lead.interestArea)) {
    signals.add("compliance-driven");
  }

  if (SECURITY_OPERATIONS_INTERESTS.includes(lead.interestArea)) {
    signals.add("security-operations-driven");
  }

  if (lead.interestArea === "Vulnerabilidades") signals.add("exposure-management");
  if (lead.interestArea === "IA em seguranca") signals.add("ai-security-transformation");
  if (lead.interestArea === "Gestao de risco") signals.add("risk-governance");
  if (seniorityLevel === "Executive" || seniorityLevel === "Director") signals.add("decision-maker");
  if (seniorityLevel === "Executive") signals.add("board-level-priority");
  if (lead.linkedinUrl) signals.add("social-profile-available");

  return Array.from(signals);
}

function calculateConfidence(input: {
  lead: Lead;
  seniorityLevel: SeniorityLevel;
  companySize: string;
  securitySignals: string[];
}) {
  const domain = extractDomain(input.lead.email);
  let confidence = 0.5;

  if (isCorporateDomain(domain)) confidence += 0.14;
  if (input.lead.linkedinUrl) confidence += 0.12;
  if (input.seniorityLevel === "Executive" || input.seniorityLevel === "Director") confidence += 0.1;
  if (input.companySize !== "Tamanho nao confirmado") confidence += 0.08;
  if (input.securitySignals.length >= 2) confidence += 0.06;

  return clampConfidence(confidence);
}

function generateEnrichment(lead: Lead): EnrichmentSignals {
  const seniorityLevel = inferSeniority(lead.jobTitle);
  const companySize = inferCompanySize(lead);
  const securitySignals = inferSecuritySignals(lead, seniorityLevel);

  return {
    industry: inferIndustry(lead),
    companySize,
    seniorityLevel,
    securitySignals,
    enrichmentSource: "simulated-rules:job-title+company+email-domain+interest+linkedin",
    confidenceScore: calculateConfidence({ lead, seniorityLevel, companySize, securitySignals })
  };
}

function calculateLeadScore(lead: Lead, enrichment: EnrichmentSignals) {
  let score = LeadScoringService.scoreLead(lead);

  if (enrichment.seniorityLevel === "Executive") score += 12;
  if (enrichment.seniorityLevel === "Director") score += 9;
  if (enrichment.seniorityLevel === "Manager") score += 4;
  if (enrichment.companySize === "5000+ funcionarios") score += 10;
  if (enrichment.companySize === "1000-5000 funcionarios") score += 8;
  if (enrichment.companySize === "200-1000 funcionarios") score += 5;
  if (enrichment.securitySignals.includes("compliance-driven")) score += 5;
  if (enrichment.securitySignals.includes("security-operations-driven")) score += 5;
  if (enrichment.securitySignals.includes("decision-maker")) score += 5;
  if (enrichment.confidenceScore >= 0.8) score += 4;

  return clampScore(score);
}

export class EnrichmentService {
  static generateEnrichmentForLead(lead: Lead) {
    return generateEnrichment(lead);
  }

  static async enrichLead(leadId: string) {
    return prisma.$transaction(async (tx) => {
      const lead = await tx.lead.findUnique({ 
        where: { id: leadId },
        include: { interactions: true, meetings: true }
      });
      if (!lead) throw new EnrichmentLeadNotFoundError(leadId);

      const enrichment = generateEnrichment(lead);
      
      const persistedEnrichment = await tx.leadEnrichment.upsert({
        where: { leadId },
        update: {
          industry: enrichment.industry,
          companySize: enrichment.companySize,
          seniorityLevel: enrichment.seniorityLevel,
          securitySignals: enrichment.securitySignals as Prisma.InputJsonValue,
          enrichmentSource: enrichment.enrichmentSource,
          confidenceScore: enrichment.confidenceScore
        },
        create: {
          leadId,
          industry: enrichment.industry,
          companySize: enrichment.companySize,
          seniorityLevel: enrichment.seniorityLevel,
          securitySignals: enrichment.securitySignals as Prisma.InputJsonValue,
          enrichmentSource: enrichment.enrichmentSource,
          confidenceScore: enrichment.confidenceScore
        }
      });

      const fitScore = LeadScoringService.calculateFitScore(lead, persistedEnrichment);
      const engagementScore = LeadScoringService.calculateEngagementScore(lead.funnelStage, lead.interactions.length);
      const commercialScore = LeadScoringService.calculateCommercialScore(lead.funnelStage, lead.meetings);
      
      const calculatedLeadScore = LeadScoringService.calculatePriorityScore(fitScore, engagementScore, commercialScore);

      const REGRESSION_IMMUNE_STAGES = [
        FUNNEL_STAGES.CONFIRMED,
        FUNNEL_STAGES.ATTENDED,
        FUNNEL_STAGES.POST_EVENT_FOLLOWUP,
        FUNNEL_STAGES.MEETING_REQUESTED,
        FUNNEL_STAGES.MEETING_SCHEDULED
      ] as string[];

      // Enriquecimento não deve retroceder estágios avançados do funil, pois ações comerciais 
      // e de presença indicam intenção superior à adequação de perfil.
      const isAdvanced = REGRESSION_IMMUNE_STAGES.includes(lead.funnelStage);
      const nextLeadScore = isAdvanced ? Math.max(lead.leadScore, calculatedLeadScore) : calculatedLeadScore;
      const nextStage = isAdvanced ? lead.funnelStage : FUNNEL_STAGES.ENRICHED;

      const noShowRisk = LeadScoringService.estimateNoShowRisk({
        leadScore: nextLeadScore,
        currentRisk: lead.noShowRisk,
        confirmed: nextStage === FUNNEL_STAGES.CONFIRMED || REGRESSION_IMMUNE_STAGES.slice(1).includes(nextStage),
        stage: nextStage as FunnelStage
      });

      const updatedLead = await tx.lead.update({
        where: { id: leadId },
        data: {
          leadScore: nextLeadScore,
          noShowRisk,
          funnelStage: nextStage
        }
      });

      await tx.auditLog.create({
        data: {
          actor: "agent",
          action: "lead.enriched",
          entityType: "Lead",
          entityId: leadId,
          metadata: {
            previousStage: lead.funnelStage,
            nextStage,
            previousScore: lead.leadScore,
            nextScore: nextLeadScore,
            fitScore,
            engagementScore,
            commercialScore,
            industry: enrichment.industry,
            companySize: enrichment.companySize,
            seniorityLevel: enrichment.seniorityLevel,
            confidenceScore: enrichment.confidenceScore
          }
        }
      });

      return {
        lead: updatedLead,
        enrichment: persistedEnrichment,
        scoreBreakdown: { fitScore, engagementScore, commercialScore, total: nextLeadScore }
      };
    });
  }
}
