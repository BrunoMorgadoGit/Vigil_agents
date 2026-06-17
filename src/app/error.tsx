"use client";

import { AlertTriangle } from "lucide-react";

export default function ErrorPage({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="page" style={{ display: "grid", placeItems: "center", minHeight: "calc(100vh - 90px)" }}>
      <div style={{ textAlign: "center", maxWidth: 480 }}>
        <AlertTriangle size={48} style={{ color: "var(--danger)", marginBottom: 16 }} />
        <h1 style={{ margin: "0 0 8px", fontSize: 32 }}>Erro interno</h1>
        <p className="muted" style={{ fontSize: 18, lineHeight: 1.6 }}>
          Ocorreu um erro inesperado. Nossa equipe foi notificada.
        </p>
        {error.digest ? (
          <p className="muted" style={{ fontSize: 13 }}>
            Referencia: {error.digest}
          </p>
        ) : null}
        <div style={{ marginTop: 24 }}>
          <button className="button primary" onClick={reset}>
            Tentar novamente
          </button>
        </div>
      </div>
    </main>
  );
}
