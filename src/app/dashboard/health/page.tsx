import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/layout/PageHeader";
import { Database, Zap, Activity, ShieldCheck, Globe } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function HealthPage() {
  let dbStatus = "OK";
  let leadCount = 0;
  let interactionCount = 0;
  let decisionCount = 0;
  let lastAudit = null;

  try {
    leadCount = await prisma.lead.count();
    interactionCount = await prisma.interaction.count();
    decisionCount = await prisma.agentDecision.count();
    lastAudit = await prisma.auditLog.findFirst({ orderBy: { createdAt: "desc" } });
  } catch (error) {
    dbStatus = "Erro de conexão";
  }

  const diagnostics = [
    {
      label: "Conexão com Banco de Dados",
      value: dbStatus,
      icon: <Database size={20} />,
      status: dbStatus === "OK" ? "success" : "danger"
    },
    {
      label: "Total de Leads (Banco)",
      value: leadCount,
      icon: <User size={20} />,
      status: "neutral"
    },
    {
      label: "Total de Interações",
      value: interactionCount,
      icon: <Activity size={20} />,
      status: "neutral"
    },
    {
      label: "Decisões do Agente",
      value: decisionCount,
      icon: <Zap size={20} />,
      status: "neutral"
    },
    {
      label: "Provedor LLM Atual",
      value: process.env.LLM_PROVIDER || "openai (default)",
      icon: <ShieldCheck size={20} />,
      status: "success"
    },
    {
      label: "Ambiente",
      value: process.env.NODE_ENV || "development",
      icon: <Globe size={20} />,
      status: "success"
    }
  ];

  return (
    <main className="page">
      <PageHeader 
        title="Diagnóstico Técnico" 
        description="Verificação de integridade do Vigil Agent OS e conectividade com infraestrutura."
      />

      <div className="grid three" style={{ marginTop: 24 }}>
        {diagnostics.map((d, i) => (
          <div key={i} className="panel" style={{ padding: 20 }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px", color: "var(--muted)" }}>
              {d.icon}
              <span style={{ fontSize: "12px", fontWeight: "750", textTransform: "uppercase" }}>{d.label}</span>
            </div>
            <div style={{ fontSize: "24px", fontWeight: "800", color: d.status === "danger" ? "var(--danger)" : "var(--text)" }}>
              {d.value}
            </div>
          </div>
        ))}
      </div>

      <section className="section-panel" style={{ marginTop: 24 }}>
        <h2>Último Log de Auditoria</h2>
        {lastAudit ? (
          <div className="timeline-item">
            <div className="timeline-title">
              <strong>{lastAudit.action}</strong>
              <span className="status-pill">{lastAudit.actor}</span>
              <span className="muted">{new Date(lastAudit.createdAt).toLocaleString("pt-BR")}</span>
            </div>
            <pre className="json-block">{JSON.stringify(lastAudit.metadata, null, 2)}</pre>
          </div>
        ) : (
          <p className="muted">Nenhum log de auditoria encontrado.</p>
        )}
      </section>
    </main>
  );
}

function User({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
    </svg>
  );
}
