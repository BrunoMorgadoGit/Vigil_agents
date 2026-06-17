import Link from "next/link";
import { FileQuestion } from "lucide-react";

export default function NotFound() {
  return (
    <main className="page" style={{ display: "grid", placeItems: "center", minHeight: "calc(100vh - 90px)" }}>
      <div style={{ textAlign: "center", maxWidth: 480 }}>
        <FileQuestion size={48} style={{ color: "var(--muted)", marginBottom: 16 }} />
        <h1 style={{ margin: "0 0 8px", fontSize: 32 }}>404</h1>
        <p className="muted" style={{ fontSize: 18, lineHeight: 1.6 }}>
          Pagina nao encontrada. O recurso solicitado nao existe ou foi removido.
        </p>
        <div style={{ marginTop: 24, display: "flex", gap: 12, justifyContent: "center" }}>
          <Link className="button primary" href="/dashboard">
            Dashboard
          </Link>
          <Link className="button secondary" href="/">
            Pagina inicial
          </Link>
        </div>
      </div>
    </main>
  );
}
