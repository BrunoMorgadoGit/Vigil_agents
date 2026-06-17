import Link from "next/link";
import { Ban } from "lucide-react";

export default function ForbiddenPage() {
  return (
    <main className="page" style={{ display: "grid", placeItems: "center", minHeight: "calc(100vh - 90px)" }}>
      <div style={{ textAlign: "center", maxWidth: 480 }}>
        <Ban size={48} style={{ color: "var(--danger)", marginBottom: 16 }} />
        <h1 style={{ margin: "0 0 8px", fontSize: 32 }}>Acesso proibido</h1>
        <p className="muted" style={{ fontSize: 18, lineHeight: 1.6 }}>
          Voce nao possui permissao para acessar este recurso. Solicite acesso ao administrador.
        </p>
        <div style={{ marginTop: 24 }}>
          <Link className="button secondary" href="/dashboard">
            Voltar ao dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
