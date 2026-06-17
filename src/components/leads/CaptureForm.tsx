"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { INTEREST_AREAS } from "@/constants/interestAreas";

export function CaptureForm() {
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [error, setError] = useState("");

  async function handleLeadSubmission(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setStatus("loading");
    setError("");

    const formData = new FormData(form);
    const payload = {
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
      phone: String(formData.get("phone") ?? ""),
      jobTitle: String(formData.get("jobTitle") ?? ""),
      companyName: String(formData.get("companyName") ?? ""),
      linkedinUrl: String(formData.get("linkedinUrl") ?? ""),
      interestArea: String(formData.get("interestArea") ?? ""),
      consentStatus: formData.get("consentStatus") ? "GRANTED" : ""
    };

    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const data = (await response.json()) as { message?: string; error?: string };
        setError(data.message || data.error || "Não foi possível cadastrar seu perfil no momento.");
        setStatus("error");
        return;
      }

      form.reset();
      setStatus("success");
    } catch {
      setError("Falha na conexão. Verifique sua internet e tente novamente.");
      setStatus("error");
    }
  }

  if (status === "success") {
    return (
      <div className="panel form-panel" style={{ textAlign: "center", padding: "40px 20px" }}>
        <CheckCircle2 size={48} color="var(--success)" style={{ margin: "0 auto 16px" }} />
        <h2 style={{ fontSize: "24px", marginBottom: "12px" }}>Inscrição Recebida!</h2>
        <p className="muted" style={{ fontSize: "16px", lineHeight: "1.6" }}>
          Sua solicitação para o <strong>Vigil Summit</strong> foi registrada com sucesso. 
          Nossa equipe executiva analisará seu perfil e entrará em contato em breve com as informações de acesso e local.
        </p>
        <button className="button secondary" onClick={() => setStatus("idle")} style={{ marginTop: "24px" }}>
          Fazer nova inscrição
        </button>
      </div>
    );
  }

  return (
    <form className="grid" onSubmit={handleLeadSubmission} style={{ gap: "20px" }}>
      <div className="grid two">
        <div className="field">
          <label htmlFor="name">Nome completo</label>
          <input id="name" name="name" required placeholder="Ex: Ana Carvalho" />
        </div>
        <div className="field">
          <label htmlFor="email">E-mail corporativo</label>
          <input id="email" name="email" type="email" required placeholder="ana@empresa.com" />
        </div>
      </div>
      <div className="grid two">
        <div className="field">
          <label htmlFor="phone">WhatsApp (opcional)</label>
          <input id="phone" name="phone" placeholder="+55 11 90000-0000" />
        </div>
        <div className="field">
          <label htmlFor="jobTitle">Cargo</label>
          <input id="jobTitle" name="jobTitle" required placeholder="Ex: CISO ou Diretor de TI" />
        </div>
      </div>
      <div className="grid two">
        <div className="field">
          <label htmlFor="companyName">Empresa</label>
          <input id="companyName" name="companyName" required placeholder="Nome da sua organização" />
        </div>
        <div className="field">
          <label htmlFor="linkedinUrl">LinkedIn (opcional)</label>
          <input id="linkedinUrl" name="linkedinUrl" placeholder="https://www.linkedin.com/in/perfil" />
        </div>
      </div>
      <div className="field">
        <label htmlFor="interestArea">Área de maior interesse</label>
        <select id="interestArea" name="interestArea" required defaultValue="">
          <option value="" disabled>
            Selecione uma opção
          </option>
          {INTEREST_AREAS.map((area) => (
            <option key={area} value={area}>
              {area}
            </option>
          ))}
        </select>
      </div>
      <label className="checkbox-row">
        <input name="consentStatus" type="checkbox" required />
        <span style={{ fontSize: "12px", color: "var(--muted)" }}>
          Concordo em receber comunicações sobre o Vigil Summit e entendo que meus dados serão processados 
          conforme a LGPD para fins de credenciamento e relacionamento comercial.
        </span>
      </label>
      <button className="button primary" disabled={status === "loading"} type="submit" style={{ width: "100%", height: "48px" }}>
        {status === "loading" ? "Processando inscrição..." : "Solicitar Participação no Summit"}
        <ArrowRight size={18} />
      </button>
      {status === "error" ? (
        <div className="notice" style={{ borderColor: "var(--danger)", color: "var(--danger)", background: "#fff5f5" }}>
          {error}
        </div>
      ) : null}
    </form>
  );
}
