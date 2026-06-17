import Link from "next/link";
import { CalendarDays, MapPin, ShieldCheck } from "lucide-react";
import { CaptureForm } from "@/components/leads/CaptureForm";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const event = await prisma.event.findFirst({ orderBy: { eventDate: "desc" } });

  return (
    <main className="page">
      <section className="hero">
        <div className="hero-copy">
          <span className="status-pill" style={{ marginBottom: 16 }}>Evento Presencial</span>
          <h1>Vigil Summit</h1>
          <p>
            Segurança para a Era da IA. Um encontro presencial exclusivo para CISOs, CTOs e diretores de tecnologia
            discutirem governança, compliance e proteção de dados em sistemas autônomos.
          </p>
          <div className="hero-meta">
            <span className="chip">
              <ShieldCheck size={15} /> Vigil Agent OS
            </span>
            <span className="chip">
              <CalendarDays size={15} /> {event ? event.eventDate.toLocaleDateString("pt-BR") : "Outubro 2026"}
            </span>
            <span className="chip">
              <MapPin size={15} /> {event?.location ?? "São Paulo, SP"}
            </span>
          </div>
          
          <div style={{ marginTop: 40, padding: 20, background: "rgba(20, 87, 217, 0.05)", borderRadius: 12, border: "1px solid rgba(20, 87, 217, 0.1)" }}>
            <h3 style={{ margin: "0 0 8px", fontSize: "16px" }}>Área do Organizador</h3>
            <p style={{ margin: "0 0 16px", fontSize: "14px" }}>
              O dashboard de orquestração e gestão de leads é restrito à equipe interna da Vigil.
            </p>
            <Link className="button secondary" href="/dashboard">
              Acessar Dashboard Interno
            </Link>
          </div>
        </div>
        <div className="panel form-panel">
          <h2 style={{ fontSize: "20px", marginBottom: "8px" }}>Inscrição para o Vigil Summit</h2>
          <p className="muted" style={{ marginBottom: "24px", fontSize: "14px" }}>
            Esta é uma página de inscrição pública. Preencha os dados para solicitar sua participação.
          </p>
          <CaptureForm />
        </div>
      </section>
    </main>
  );
}
