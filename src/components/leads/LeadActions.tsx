"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Bot, CalendarCheck, Check, MailPlus, Send, Sparkles, UserCheck, AlertCircle } from "lucide-react";
import { Interaction, MeetingStatus } from "@prisma/client";
import type { FunnelStage } from "@prisma/client";
import { ALLOWED_FUNNEL_TRANSITIONS } from "@/constants/funnel";

const ENRICHED_STAGES = [
  "ENRICHED", "PRE_EVENT_SEQUENCE", "CONFIRMED", "ATTENDED", "POST_EVENT_FOLLOWUP", "MEETING_REQUESTED", "MEETING_SCHEDULED"
];
const CONFIRMED_STAGES = [
  "CONFIRMED", "ATTENDED", "POST_EVENT_FOLLOWUP", "MEETING_REQUESTED", "MEETING_SCHEDULED"
];
const ATTENDED_STAGES = [
  "ATTENDED", "POST_EVENT_FOLLOWUP", "MEETING_REQUESTED", "MEETING_SCHEDULED"
];
const MEETING_STAGES = [
  "MEETING_REQUESTED", "MEETING_SCHEDULED"
];

export function LeadActions({
  leadId,
  latestDraft,
  currentStage,
  hasRequestedMeeting
}: {
  leadId: string;
  latestDraft?: Interaction;
  currentStage: FunnelStage;
  hasRequestedMeeting: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function executeOperatorAction(name: string, action: () => Promise<Response>) {
    setLoading(name);
    setError("");
    try {
      const response = await action();
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { message?: string; error?: string };
        setError(data.message || data.error || "Falha ao executar ação.");
        setLoading(null);
        return;
      }
      setLoading(null);
      router.refresh();
    } catch {
      setError("Erro de rede ao executar ação.");
      setLoading(null);
    }
  }

  function advanceFunnelStage(nextStage: FunnelStage, reason: string) {
    return executeOperatorAction(nextStage, () =>
      fetch("/api/funnel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadId, nextStage, reason })
      })
    );
  }

  const canTransitionTo = (target: FunnelStage) => {
    const allowed = (ALLOWED_FUNNEL_TRANSITIONS[currentStage] || []) as readonly FunnelStage[];
    return allowed.includes(target);
  };

  const isConfirmed = CONFIRMED_STAGES.includes(currentStage as any);
  const isAttended = ATTENDED_STAGES.includes(currentStage as any);
  const isMeetingRequested = hasRequestedMeeting || MEETING_STAGES.includes(currentStage as any);
  const isMeetingScheduled = currentStage === "MEETING_SCHEDULED";

  const isPreEventSequence = ["NEW_LEAD", "ENRICHMENT_PENDING", "ENRICHED", "PRE_EVENT_SEQUENCE", "CONFIRMED"].includes(currentStage);
  const isPostEventSequence = ATTENDED_STAGES.includes(currentStage as any);

  return (
    <div className="section-panel" style={{ borderLeft: "4px solid var(--primary)" }}>
      <h2 style={{ fontSize: "16px", marginBottom: "16px" }}>Ações do operador</h2>
      <div className="action-stack">
        <button
          className="button secondary"
          disabled={loading === "enrich"}
          onClick={() =>
            executeOperatorAction("enrich", () =>
              fetch(`/api/leads/${leadId}/enrich`, {
                method: "POST"
              })
            )
          }
        >
          <Sparkles size={16} /> {currentStage !== "NEW_LEAD" ? "Recalcular perfil" : "Enriquecer lead"}
        </button>

        <div style={{ height: "1px", background: "var(--border)", margin: "4px 0" }} />

        <button
          className="button secondary"
          disabled={loading === "pre" || !isPreEventSequence}
          onClick={() =>
            executeOperatorAction("pre", () =>
              fetch(`/api/agent/pre-event/${leadId}`, {
                method: "POST"
              })
            )
          }
        >
          <Bot size={16} /> Gerar mensagem pré-evento
        </button>

        <button
          className="button secondary"
          disabled={loading === "post" || !isPostEventSequence}
          onClick={() =>
            executeOperatorAction("post", () =>
              fetch(`/api/agent/post-event/${leadId}`, {
                method: "POST"
              })
            )
          }
        >
          <MailPlus size={16} /> Gerar follow-up pós-evento
        </button>

        <button
          className="button secondary"
          disabled={loading === "approve" || latestDraft?.status !== "draft"}
          onClick={() =>
            latestDraft &&
            executeOperatorAction("approve", () =>
              fetch(`/api/interactions/${latestDraft.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status: "approved" })
              })
            )
          }
        >
          <Check size={16} /> {latestDraft?.status === "approved" || latestDraft?.status === "sent" ? "Mensagem aprovada" : "Aprovar mensagem"}
        </button>

        <button
          className="button secondary"
          disabled={loading === "send" || latestDraft?.status !== "approved"}
          onClick={() =>
            latestDraft &&
            executeOperatorAction("send", () =>
              fetch(`/api/interactions/${latestDraft.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status: "sent" })
              })
            )
          }
        >
          <Send size={16} /> {latestDraft?.status === "sent" ? "Mensagem enviada" : "Marcar como enviada"}
        </button>

        <div style={{ height: "1px", background: "var(--border)", margin: "4px 0" }} />

        <button
          className="button secondary"
          disabled={loading === "CONFIRMED" || !canTransitionTo("CONFIRMED") || isConfirmed}
          onClick={() => advanceFunnelStage("CONFIRMED", "operator_confirmed_attendance")}
        >
          <Check size={16} /> {isConfirmed ? "Presença confirmada" : "Confirmar presença"}
        </button>

        <button
          className="button secondary"
          disabled={loading === "ATTENDED" || !canTransitionTo("ATTENDED") || isAttended}
          onClick={() => advanceFunnelStage("ATTENDED", "event_checkin")}
        >
          <UserCheck size={16} /> {isAttended ? "Presença registrada" : "Marcar como presente"}
        </button>

        <div style={{ height: "1px", background: "var(--border)", margin: "4px 0" }} />

        <button
          className="button primary"
          disabled={loading === "meeting" || !isPostEventSequence || isMeetingRequested}
          onClick={() =>
            executeOperatorAction("meeting", () =>
              fetch("/api/meetings", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ leadId, status: "requested", salesOwner: "Consultor Vigil" })
              })
            )
          }
        >
          <CalendarCheck size={16} /> {isMeetingRequested ? "Reunião solicitada" : "Solicitar reunião"}
        </button>

        <button
          className="button primary"
          disabled={loading === "meeting-scheduled" || !hasRequestedMeeting || isMeetingScheduled}
          onClick={() =>
            executeOperatorAction("meeting-scheduled", () =>
              fetch("/api/meetings", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  leadId,
                  status: "scheduled",
                  salesOwner: "Consultor Vigil",
                  scheduledAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
                  notes: "Agendado via dashboard operacional."
                })
              })
            )
          }
        >
          <CalendarCheck size={16} /> {isMeetingScheduled ? "Reunião agendada" : "Marcar reunião agendada"}
        </button>
      </div>
      {loading ? (
        <div style={{ marginTop: "12px", display: "flex", alignItems: "center", gap: "8px", color: "var(--muted)" }}>
          <div className="spinner" style={{ width: "14px", height: "14px", border: "2px solid #ddd", borderTopColor: "var(--primary)", borderRadius: "50%" }} />
          <span style={{ fontSize: "12px" }}>Processando...</span>
        </div>
      ) : null}
      {error ? (
        <div style={{ marginTop: "12px", display: "flex", alignItems: "flex-start", gap: "8px", color: "var(--danger)", fontSize: "13px" }}>
          <AlertCircle size={14} style={{ marginTop: "2px", flexShrink: 0 }} />
          <span>{error}</span>
        </div>
      ) : null}
    </div>
  );
}

export function DraftMessageEditor({ draft }: { draft?: Interaction }) {
  const router = useRouter();
  const [message, setMessage] = useState(draft?.messageContent ?? "");
  const [saving, setSaving] = useState(false);

  if (!draft) {
    return (
      <div className="section-panel" style={{ opacity: 0.7 }}>
        <h2 style={{ fontSize: "16px" }}>Mensagem em revisão</h2>
        <p className="muted" style={{ fontSize: "14px" }}>Nenhum rascunho pendente. Gere uma mensagem pelo agente para iniciar a revisão.</p>
      </div>
    );
  }

  const draftId = draft.id;
  const draftStatus = draft.status;

  async function save() {
    setSaving(true);
    try {
      await fetch(`/api/interactions/${draftId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: draftStatus, messageContent: message })
      });
      router.refresh();
    } catch (error) {
      // Falha silenciosa no client, log de auditoria capturará o erro no backend se a API for chamada
    } finally {
      setSaving(false);
    }
  }

  const statusLabels: Record<string, string> = {
    draft: "Rascunho do Agente",
    approved: "Aprovado pelo Humano",
    sent: "Enviado ao Lead"
  };

  return (
    <div className="section-panel">
      <h2 style={{ fontSize: "16px" }}>Mensagem em revisão</h2>
      <div className="field">
        <label htmlFor="draft-message">Conteúdo (Human-in-the-loop)</label>
        <textarea
          id="draft-message"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Conteúdo da mensagem..."
          style={{ fontSize: "14px", lineHeight: "1.5" }}
        />
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "12px" }}>
        <span className="status-pill" style={{ fontSize: "11px" }}>{statusLabels[draft.status] || draft.status}</span>
        <button className="button secondary" disabled={saving} onClick={save} style={{ height: "32px", fontSize: "13px" }}>
          {saving ? "Salvando..." : "Salvar edição"}
        </button>
      </div>
    </div>
  );
}
