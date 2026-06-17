import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ShieldCheck, Database, History, User, Sparkles, Activity, Calendar } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { StatusPill } from "@/components/ui/StatusPill";
import { DraftMessageEditor, LeadActions } from "@/components/leads/LeadActions";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type Params = { params: { id: string } };

function formatDate(date?: Date | null) {
  if (!date) return "Pendente";
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(date);
}

export default async function LeadProfilePage({ params }: Params) {
  const lead = await prisma.lead.findUnique({
    where: { id: params.id },
    include: {
      event: true,
      enrichment: true,
      interactions: { orderBy: { createdAt: "desc" } },
      decisions: { orderBy: { createdAt: "desc" } },
      meetings: { orderBy: { createdAt: "desc" } }
    }
  });

  if (!lead) notFound();

  const logs = await prisma.auditLog.findMany({
    where: { entityType: "Lead", entityId: lead.id },
    orderBy: { createdAt: "desc" }
  });
  
  const latestDraft = lead.interactions.find(
    (interaction) => interaction.status === "draft" || interaction.status === "approved"
  );

  const hasRequestedMeeting = lead.meetings.some(m => m.status === "requested");

  return (
    <main className="page">
      <PageHeader
        title={lead.name}
        description={`${lead.jobTitle} em ${lead.companyName}`}
        action={
          <Link className="button secondary" href="/leads">
            <ArrowLeft size={16} /> Lista de leads
          </Link>
        }
      />

      <section className="profile-summary">
        <div className="panel">
          <span className="metric-label">Estado do funil</span>
          <div style={{ marginTop: 12 }}>
            <StatusPill stage={lead.funnelStage} />
          </div>
        </div>
        <div className="panel">
          <span className="metric-label">Pontuação do lead</span>
          <strong>{lead.leadScore}</strong>
          <span className="mini-bar">
            <span style={{ width: `${lead.leadScore}%` }} />
          </span>
        </div>
        <div className="panel">
          <span className="metric-label">Risco de no-show</span>
          <strong className={lead.noShowRisk >= 70 ? "risk-high" : ""}>{lead.noShowRisk}%</strong>
          <span className="mini-bar risk">
            <span style={{ width: `${lead.noShowRisk}%`, background: lead.noShowRisk >= 70 ? "var(--danger)" : "var(--warning)" }} />
          </span>
        </div>
        <div className="panel">
          <span className="metric-label">Próxima ação recomendada</span>
          <p style={{ fontSize: "14px", fontWeight: "500", marginTop: "8px" }}>
            {lead.decisions[0]?.nextAction ?? "Aguardando recomendação do agente."}
          </p>
        </div>
      </section>

      <div className="detail-layout">
        <div className="grid">
          <section className="section-panel">
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "16px" }}>
              <User size={18} className="muted" />
              <h2 style={{ margin: 0 }}>Dados básicos</h2>
            </div>
            <div className="data-list">
              <div className="data-item">
                <span>E-mail</span>
                <strong>{lead.email}</strong>
              </div>
              <div className="data-item">
                <span>Telefone</span>
                <strong>{lead.phone ?? "Não informado"}</strong>
              </div>
              <div className="data-item">
                <span>Cargo</span>
                <strong>{lead.jobTitle}</strong>
              </div>
              <div className="data-item">
                <span>Empresa</span>
                <strong>{lead.companyName}</strong>
              </div>
              <div className="data-item">
                <span>Área de Interesse</span>
                <strong>{lead.interestArea}</strong>
              </div>
              <div className="data-item">
                <span>Consentimento LGPD</span>
                <strong>{lead.consentStatus === "GRANTED" ? "Concedido" : "Revogado"}</strong>
              </div>
            </div>
          </section>

          <section className="section-panel">
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "16px" }}>
              <Sparkles size={18} className="muted" />
              <h2 style={{ margin: 0 }}>Enriquecimento de dados</h2>
            </div>
            {lead.enrichment ? (
              <div className="data-list">
                <div className="data-item">
                  <span>Setor Industrial</span>
                  <strong>{lead.enrichment.industry}</strong>
                </div>
                <div className="data-item">
                  <span>Tamanho da Empresa</span>
                  <strong>{lead.enrichment.companySize}</strong>
                </div>
                <div className="data-item">
                  <span>Nível de Senioridade</span>
                  <strong>{lead.enrichment.seniorityLevel}</strong>
                </div>
                <div className="data-item">
                  <span>Confiança do Agente</span>
                  <strong>{Math.round(lead.enrichment.confidenceScore * 100)}%</strong>
                </div>
                <div className="data-item" style={{ gridColumn: "span 2" }}>
                  <span>Sinais de Segurança/Tecnologia</span>
                  <strong>{Array.isArray(lead.enrichment.securitySignals) ? lead.enrichment.securitySignals.join(", ") : "N/A"}</strong>
                </div>
              </div>
            ) : (
              <div className="empty-state">
                <Database size={24} style={{ marginBottom: 8, opacity: 0.5 }} />
                <p>Enriquecimento ainda não executado para este lead.</p>
              </div>
            )}
          </section>

          <section className="section-panel">
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "16px" }}>
              <History size={18} className="muted" />
              <h2 style={{ margin: 0 }}>Histórico de interações</h2>
            </div>
            <div className="timeline">
              {lead.interactions.map((interaction) => (
                <div className="timeline-item" key={interaction.id}>
                  <div className="timeline-title">
                    <strong style={{ textTransform: "capitalize" }}>{interaction.phase.replace("_", " ")}</strong>
                    <span className="status-pill">{interaction.status}</span>
                    <span className="muted">{formatDate(interaction.createdAt)}</span>
                  </div>
                  <p style={{ whiteSpace: "pre-wrap" }}>{interaction.messageContent}</p>
                </div>
              ))}
              {lead.interactions.length === 0 ? (
                <div className="empty-state">Nenhuma interação registrada até o momento.</div>
              ) : null}
            </div>
          </section>

          <section className="section-panel">
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "16px" }}>
              <Activity size={18} className="muted" />
              <h2 style={{ margin: 0 }}>Decisões e Auditoria</h2>
            </div>
            
            <h3 style={{ fontSize: "14px", color: "var(--muted)", marginBottom: "12px" }}>Raciocínio do Agente</h3>
            <div className="timeline" style={{ marginBottom: "24px" }}>
              {lead.decisions.map((decision) => (
                <div className="timeline-item" key={decision.id}>
                  <div className="timeline-title">
                    <strong>{decision.decisionType}</strong>
                    <span className="status-pill">{decision.modelUsed}</span>
                    <span className="muted">{formatDate(decision.createdAt)}</span>
                  </div>
                  <p><strong>Ação:</strong> {decision.nextAction}</p>
                  <p className="muted" style={{ fontSize: "13px" }}>{decision.reasoningSummary}</p>
                </div>
              ))}
              {lead.decisions.length === 0 && <p className="muted">Nenhuma decisão tomada ainda.</p>}
            </div>

            <h3 style={{ fontSize: "14px", color: "var(--muted)", marginBottom: "12px" }}>Logs de Operação</h3>
            <div className="timeline">
              {logs.slice(0, 5).map((log) => (
                <div className="timeline-item" key={log.id} style={{ padding: "10px 14px" }}>
                  <div className="timeline-title" style={{ fontSize: "13px" }}>
                    <strong>{log.action}</strong>
                    <span style={{ color: "var(--muted)" }}>por {log.actor}</span>
                    <span className="muted" style={{ marginLeft: "auto" }}>{formatDate(log.createdAt)}</span>
                  </div>
                </div>
              ))}
              {logs.length > 5 && <p className="muted" style={{ textAlign: "center", fontSize: "12px" }}>Ver mais logs no sistema de auditoria central.</p>}
              {logs.length === 0 && <p className="muted">Sem logs de auditoria.</p>}
            </div>
          </section>
        </div>

        <aside className="grid">
          <section className="section-panel" style={{ background: "var(--surface-muted)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "12px" }}>
              <ShieldCheck size={18} color="var(--primary)" />
              <h2 style={{ margin: 0, fontSize: "16px" }}>Governança</h2>
            </div>
            <p style={{ fontSize: "13px", lineHeight: "1.5", margin: 0 }}>
              Este sistema opera com <strong>Human-in-the-loop</strong>. Mensagens geradas pela IA exigem aprovação humana antes do envio.
            </p>
          </section>

          <DraftMessageEditor key={latestDraft?.id ?? "empty"} draft={latestDraft} />
          
          <LeadActions 
            leadId={lead.id} 
            latestDraft={latestDraft} 
            currentStage={lead.funnelStage}
            hasRequestedMeeting={hasRequestedMeeting}
          />

          <section className="section-panel">
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "16px" }}>
              <Calendar size={18} className="muted" />
              <h2 style={{ margin: 0, fontSize: "16px" }}>Reuniões de Vendas</h2>
            </div>
            <div className="timeline">
              {lead.meetings.map((meeting) => (
                <div className="timeline-item" key={meeting.id} style={{ borderLeft: `3px solid ${meeting.status === "scheduled" ? "var(--success)" : "var(--warning)"}` }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <strong style={{ fontSize: "14px", textTransform: "uppercase" }}>{meeting.status}</strong>
                    <span className="muted" style={{ fontSize: "12px" }}>{formatDate(meeting.createdAt)}</span>
                  </div>
                  <p style={{ margin: "4px 0", fontSize: "14px" }}>Responsável: {meeting.salesOwner}</p>
                  {meeting.scheduledAt && <p style={{ fontWeight: "600", fontSize: "14px" }}>Data: {formatDate(meeting.scheduledAt)}</p>}
                  {meeting.notes && <p className="muted" style={{ fontSize: "12px", marginTop: "8px" }}>{meeting.notes}</p>}
                </div>
              ))}
              {lead.meetings.length === 0 ? (
                <div className="empty-state" style={{ padding: "12px" }}>Nenhuma reunião agendada.</div>
              ) : null}
            </div>
          </section>
        </aside>
      </div>
    </main>
  );
}
