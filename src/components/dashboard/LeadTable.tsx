import Link from "next/link";
import { Lead, LeadEnrichment, AgentDecision } from "@prisma/client";
import { ArrowUpRight } from "lucide-react";
import { StatusPill } from "@/components/ui/StatusPill";

type DashboardLead = Lead & {
  enrichment: LeadEnrichment | null;
  decisions: AgentDecision[];
};

function riskClass(risk: number) {
  if (risk >= 65) return "risk-high";
  if (risk >= 35) return "risk-medium";
  return "risk-low";
}

function scoreClass(score: number) {
  if (score >= 80) return "risk-low";
  if (score >= 55) return "risk-medium";
  return "risk-high";
}

export function LeadTable({ leads }: { leads: DashboardLead[] }) {
  if (leads.length === 0) {
    return (
      <div className="panel empty-state" style={{ padding: "60px 20px" }}>
        <p>Nenhum lead encontrado para os critérios selecionados.</p>
      </div>
    );
  }

  return (
    <div className="table-wrap" style={{ boxShadow: "var(--shadow)", borderRadius: "12px" }}>
      <table style={{ minWidth: "1000px" }}>
        <thead>
          <tr>
            <th>Identificação</th>
            <th>Empresa / Cargo</th>
            <th style={{ textAlign: "center" }}>Pontuação</th>
            <th style={{ textAlign: "center" }}>Risco No-show</th>
            <th>Estado do Funil</th>
            <th>Próxima Ação</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {leads.map((lead) => (
            <tr key={lead.id}>
              <td style={{ padding: "16px 14px" }}>
                <div style={{ fontWeight: "700", color: "var(--text)" }}>{lead.name}</div>
                <div className="muted" style={{ fontSize: "12px" }}>{lead.email}</div>
              </td>
              <td>
                <div style={{ fontWeight: "600" }}>{lead.companyName}</div>
                <div className="muted" style={{ fontSize: "12px" }}>{lead.jobTitle}</div>
              </td>
              <td style={{ padding: "16px 14px" }}>
                <div className="score-cell" style={{ margin: "0 auto", width: "fit-content" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <strong className={scoreClass(lead.leadScore)} style={{ fontSize: "14px" }}>{lead.leadScore}</strong>
                  </div>
                  <span className="mini-bar" aria-hidden="true" style={{ width: "80px" }}>
                    <span style={{ width: `${lead.leadScore}%` }} />
                  </span>
                </div>
              </td>
              <td style={{ padding: "16px 14px" }}>
                <div className="score-cell" style={{ margin: "0 auto", width: "fit-content" }}>
                  <strong className={lead.noShowRisk >= 70 ? "risk-high" : "risk-medium"} style={{ fontSize: "14px" }}>{lead.noShowRisk}%</strong>
                  <span className="mini-bar risk" aria-hidden="true" style={{ width: "80px" }}>
                    <span style={{ width: `${lead.noShowRisk}%`, background: lead.noShowRisk >= 70 ? "var(--danger)" : "var(--warning)" }} />
                  </span>
                </div>
              </td>
              <td>
                <StatusPill stage={lead.funnelStage} />
              </td>
              <td className="next-action-cell" style={{ fontSize: "13px" }}>
                {lead.decisions[0]?.nextAction ?? "Análise pendente"}
              </td>
              <td style={{ textAlign: "right", paddingRight: "20px" }}>
                <Link className="button secondary" href={`/leads/${lead.id}`} style={{ height: "32px", width: "32px", padding: 0 }}>
                  <ArrowUpRight size={16} />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
