import { InteractionPhase, Lead, LeadEnrichment } from "@prisma/client";

type CommunicationContext = {
  lead: Lead;
  enrichment?: LeadEnrichment | null;
  event: {
    name: string;
    eventDate: Date;
    location: string;
  };
  hasReply?: boolean;
};

function salutation(lead: Lead) {
  return `Ola ${lead.name.split(" ")[0]},`;
}

function sectorPain(enrichment?: LeadEnrichment | null) {
  const industry = enrichment?.industry ?? "empresas enterprise";
  if (industry.includes("financeiros")) return "pressao regulatoria, auditoria continua e resposta rapida a exposicoes";
  if (industry.includes("Saude")) return "protecao de dados sensiveis, disponibilidade e conformidade";
  if (industry.includes("Energia")) return "risco operacional, superficie de ataque e continuidade";
  return "governanca de seguranca, priorizacao de risco e eficiencia do time";
}

export class CommunicationService {
  static getPreEventSequenceDay(eventDate: Date, now = new Date()) {
    const diff = eventDate.getTime() - now.getTime();
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    if (days >= 10) return "D-14";
    if (days >= 5) return "D-7";
    if (days >= 2) return "D-3";
    if (days >= 1) return "D-1";
    return "D0";
  }

  static generatePreEventMessage(context: CommunicationContext) {
    const day = this.getPreEventSequenceDay(context.event.eventDate);
    const { lead, enrichment, event } = context;
    const pain = sectorPain(enrichment);

    const variants: Record<string, string> = {
      "D-14": `${salutation(lead)} sua inscricao no ${event.name} foi recebida. Pelo seu foco em ${lead.interestArea} e papel como ${lead.jobTitle}, vamos priorizar exemplos praticos sobre ${pain}. Pode confirmar se pretende participar presencialmente?`,
      "D-7": `${salutation(lead)} faltam poucos dias para o ${event.name}. Vamos discutir como liderancas de ${enrichment?.industry ?? "seguranca"} estao usando IA para reduzir risco sem perder governanca. Separei a trilha mais aderente ao seu interesse em ${lead.interestArea}.`,
      "D-3": `${salutation(lead)} estamos fechando a lista presencial do ${event.name}. Como sua empresa atua em ${enrichment?.industry ?? "um contexto enterprise"}, sua presenca pode render conversas objetivas sobre ${pain}. Posso manter sua vaga confirmada?`,
      "D-1": `${salutation(lead)} lembrete do ${event.name}: amanha em ${event.location}. A demo principal vai mostrar priorizacao de risco com IA para ${lead.interestArea}. Responda este e-mail se precisar de apoio na chegada.`,
      D0: `${salutation(lead)} hoje e o ${event.name}. O credenciamento esta aberto em ${event.location}. Procure a mesa Vigil.AI para receber a trilha recomendada para ${lead.interestArea}.`
    };

    return {
      phase: day === "D0" ? InteractionPhase.event_day : InteractionPhase.pre_event,
      cadenceKey: day,
      message: variants[day]
    };
  }

  static generatePostEventMessage(context: CommunicationContext, cadenceKey: "H+2" | "D+1" | "D+3" | "D+7" = "H+2") {
    const { lead, enrichment } = context;
    const pain = sectorPain(enrichment);
    const variants = {
      "H+2": `${salutation(lead)} obrigado por participar do Vigil Summit. Pelo seu interesse em ${lead.interestArea}, faz sentido mostrarmos em 30 minutos como a Vigil.AI apoia ${pain}. Tem disponibilidade esta semana?`,
      "D+1": `${salutation(lead)} ontem vimos como times enterprise podem usar IA para priorizar riscos reais. Para ${lead.companyName}, eu conectaria isso ao tema de ${lead.interestArea}. Posso sugerir dois horarios para uma conversa executiva?`,
      "D+3": `${salutation(lead)} pensando no contexto de ${enrichment?.industry ?? lead.companyName}, a dor mais provavel e ${pain}. A Vigil.AI pode mapear esse risco em um diagnostico inicial. Quer que eu encaminhe uma proposta de agenda?`,
      "D+7": `${salutation(lead)} ultimo retorno sobre o material do Vigil Summit. Se ${lead.interestArea} continuar no radar, posso deixar uma conversa exploratoria com nosso time. Caso nao faca sentido agora, encerro por aqui.`
    };

    return {
      phase: InteractionPhase.post_event,
      cadenceKey,
      message: variants[cadenceKey]
    };
  }
}
