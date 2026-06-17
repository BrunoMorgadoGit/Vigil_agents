import Link from "next/link";
import { ShieldOff } from "lucide-react";

export default function UnauthorizedPage() {
  return (
    <main className="page" style={{ display: "grid", placeItems: "center", minHeight: "calc(100vh - 90px)" }}>
      <div style={{ textAlign: "center", maxWidth: 480 }}>
        <ShieldOff size={48} style={{ color: "var(--warning)", marginBottom: 16 }} />
        <h1 style={{ margin: "0 0 8px", fontSize: 32 }}>Acesso nao autorizado</h1>
        <p className="muted" style={{ fontSize: 18, lineHeight: 1.6 }}>
          Voce precisa estar autenticado para acessar este recurso.
        </p>
        <div style={{ marginTop: 24 }}>
          <Link className="button primary" href="/login">
            Fazer login
          </Link>
        </div>
      </div>
    </main>
  );
}
