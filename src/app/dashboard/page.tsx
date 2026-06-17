import Link from "next/link";
import { ArrowUpRight, Activity } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { LeadTable } from "@/components/dashboard/LeadTable";
import { DashboardMetrics, getDashboardMetrics } from "@/components/dashboard/DashboardMetrics";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const leads = await prisma.lead.findMany({
    include: {
      enrichment: true,
      meetings: { select: { status: true } },
      decisions: { orderBy: { createdAt: "desc" }, take: 1 }
    },
    orderBy: [{ leadScore: "desc" }, { createdAt: "desc" }]
  });

  const followups = await prisma.interaction.count({ where: { phase: "post_event" } });
  const metrics = getDashboardMetrics(leads, followups);

  return (
    <main className="page">
      <PageHeader
        title="Dashboard Operacional"
        description="Gestão do funil do Vigil Summit: pontuação de leads, risco de no-show e decisões auditáveis."
        action={
          <Link className="button primary" href="/leads">
            Ver todos os leads <ArrowUpRight size={16} />
          </Link>
        }
      />
      
      <DashboardMetrics metrics={metrics} />

      <section className="grid three" style={{ marginTop: 28, marginBottom: 28 }}>
        <div className="section-panel" style={{ borderTop: "4px solid var(--primary)" }}>
          <h3 style={{ fontSize: "14px", color: "var(--muted)", margin: "0 0 12px" }}>Resumo Executivo</h3>
          <div className="grid" style={{ gap: "12px" }}>
            <div style={{ fontSize: "14px" }}>
              <strong>Leads Prioritários:</strong> {leads.filter(l => l.leadScore > 80).length} de alta propensão.
            </div>
            <div style={{ fontSize: "14px" }}>
              <strong>Gargalos do Funil:</strong> {leads.filter(l => l.funnelStage === "NEW_LEAD").length} novos leads aguardando.
            </div>
            <div style={{ fontSize: "14px" }}>
              <strong>Média de Risco:</strong> {leads.length > 0 ? Math.round(leads.reduce((acc, l) => acc + l.noShowRisk, 0) / leads.length) : 0}% de no-show.
            </div>
            <div style={{ marginTop: "8px", paddingTop: "8px", borderTop: "1px solid var(--border)" }}>
              <Link href="/dashboard/health" className="muted" style={{ fontSize: "12px", display: "flex", alignItems: "center", gap: "4px" }}>
                <Activity size={12} /> Ver diagnóstico técnico do sistema
              </Link>
            </div>
          </div>
        </div>

        <div className="section-panel" style={{ borderTop: "4px solid var(--success)", gridColumn: "span 2" }}>
          <h3 style={{ fontSize: "14px", color: "var(--muted)", margin: "0 0 12px" }}>Próximas Melhores Ações Recomendas</h3>
          <div className="grid two" style={{ gap: "16px" }}>
            {leads.slice(0, 2).map(l => (
              <div key={l.id} style={{ fontSize: "13px", padding: "8px", background: "var(--surface-muted)", borderRadius: "6px" }}>
                <strong style={{ display: "block", marginBottom: "4px" }}>{l.name}</strong>
                <p style={{ margin: 0, color: "var(--muted)" }}>{l.decisions[0]?.nextAction ?? "Aguardando análise do agente."}</p>
              </div>
            ))}
            {leads.length === 0 && <p className="muted">Nenhuma ação pendente.</p>}
          </div>
        </div>
      </section>

      <section>
        <div className="section-header">
          <div>
            <h2>Pipeline Priorizado</h2>
            <p className="muted">Leads ordenados por pontuação e relevância estratégica.</p>
          </div>
        </div>
        <LeadTable leads={leads.slice(0, 10)} />
      </section>
    </main>
  );
}
