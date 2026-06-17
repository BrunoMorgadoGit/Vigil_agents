import { Lead, LeadEnrichment, FunnelStage, MeetingStatus } from "@prisma/client";

const seniorRoles = ["ciso", "cto", "cio", "diretor", "director", "head", "vp", "chief"];
const complianceInterests = ["LGPD", "ISO 27001", "SOC 2"];
const enterpriseSignals = ["bank", "banco", "seguradora", "saude", "energia", "finance", "corp", "global"];

export type ScoreBreakdown = {
  fitScore: number;
  engagementScore: number;
  commercialScore: number;
  total: number;
};

export class LeadScoringService {
  /**
   * Calcula o Fit Score baseado nos dados demográficos e enriquecimento.
   * Valor máximo: 50.
   */
  static calculateFitScore(lead: Pick<Lead, "jobTitle" | "companyName" | "interestArea">, enrichment?: LeadEnrichment | null): number {
    const title = lead.jobTitle.toLowerCase();
    const company = lead.companyName.toLowerCase();
    let score = 30; // Score base de perfil

    if (seniorRoles.some((role) => title.includes(role))) score += 20;
    if (complianceInterests.includes(lead.interestArea)) score += 10;
    if (lead.interestArea === "IA em segurança") score += 10;
    if (enterpriseSignals.some((signal) => company.includes(signal))) score += 10;
    
    if (enrichment) {
      if (enrichment.companySize.includes("1000") || enrichment.companySize.includes("5000")) score += 10;
      if (enrichment.seniorityLevel === "Executive") score += 10;
      if (enrichment.confidenceScore >= 0.8) score += 5;
    }

    return Math.min(50, score);
  }

  /**
   * Calcula o Engagement Score baseado no estágio do funil e volume de interações.
   * Valor máximo: 30.
   */
  static calculateEngagementScore(funnelStage: FunnelStage, interactionsCount: number = 0): number {
    let score = 0;

    const stageWeights: Partial<Record<FunnelStage, number>> = {
      [FunnelStage.PRE_EVENT_SEQUENCE]: 5,
      [FunnelStage.CONFIRMED]: 10,
      [FunnelStage.ATTENDED]: 20,
      [FunnelStage.POST_EVENT_FOLLOWUP]: 25,
    };

    score += stageWeights[funnelStage] ?? 0;
    score += Math.min(10, interactionsCount * 2);

    return Math.min(30, score);
  }

  /**
   * Calcula o Commercial Score baseado em solicitações de reunião.
   * Valor máximo: 25.
   */
  static calculateCommercialScore(funnelStage: FunnelStage, meetings: { status: MeetingStatus }[] = []): number {
    let score = 0;

    if (funnelStage === FunnelStage.MEETING_REQUESTED || meetings.some(m => m.status === MeetingStatus.requested)) {
      score = 15;
    }
    
    if (funnelStage === FunnelStage.MEETING_SCHEDULED || meetings.some(m => m.status === MeetingStatus.scheduled)) {
      score = 25;
    }

    return Math.min(25, score);
  }

  /**
   * Prioridade final ponderada entre os pilares de Fit, Engajamento e Comercial.
   */
  static calculatePriorityScore(fit: number, engagement: number, commercial: number): number {
    return Math.max(0, Math.min(100, fit + engagement + commercial));
  }

  static scoreLead(lead: Pick<Lead, "jobTitle" | "companyName" | "interestArea">, enrichment?: LeadEnrichment | null) {
    // Compatibilidade com chamadas legado (fit-only)
    return this.calculateFitScore(lead, enrichment);
  }

  static estimateNoShowRisk(input: {
    currentRisk?: number;
    leadScore: number;
    confirmed?: boolean;
    hasReply?: boolean;
    daysToEvent?: number;
    stage?: FunnelStage;
  }) {
    if (input.stage === FunnelStage.ATTENDED || 
        input.stage === FunnelStage.POST_EVENT_FOLLOWUP || 
        input.stage === FunnelStage.MEETING_REQUESTED || 
        input.stage === FunnelStage.MEETING_SCHEDULED) {
      return 0;
    }

    if (input.stage === FunnelStage.NO_SHOW) {
      return 100;
    }

    let risk = input.currentRisk ?? 45;

    if (input.leadScore >= 75) risk -= 15;
    if (input.leadScore < 40) risk += 10;
    if (input.confirmed) risk = Math.min(risk, 25); // Limite rígido para leads confirmados
    if (input.hasReply) risk -= 10;

    if (input.stage === FunnelStage.HIGH_NO_SHOW_RISK) {
      risk = Math.max(70, risk);
    }
    
    return Math.max(0, Math.min(100, risk));
  }
}
