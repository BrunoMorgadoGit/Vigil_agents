"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LogIn } from "lucide-react";
import { Logo } from "@/components/ui/Logo";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect") ?? "/dashboard";
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [error, setError] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("loading");
    setError("");

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");

    if (!email || !password) {
      setError("Preencha e-mail e senha.");
      setStatus("error");
      return;
    }

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });

      if (!response.ok) {
        const data = (await response.json()) as { message?: string };
        setError(data.message ?? "Credenciais inválidas.");
        setStatus("error");
        return;
      }

      router.push(redirect);
      router.refresh();
    } catch {
      setError("Erro de conexão. Tente novamente.");
      setStatus("error");
    }
  }

  return (
    <form className="panel form-panel grid" onSubmit={handleSubmit} style={{ maxWidth: 420, width: "100%" }}>
      <div style={{ textAlign: "center" }}>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 16
          }}
        >
          <Logo size={48} />
        </div>
        <h1 style={{ margin: "0 0 4px", fontSize: 24 }}>Vigil Agent OS</h1>
        <p className="muted" style={{ margin: 0 }}>
          Acesse o painel de operação comercial.
        </p>
      </div>
      <div className="field">
        <label htmlFor="login-email">E-mail</label>
        <input id="login-email" name="email" type="email" required placeholder="admin@vigil.ai" autoComplete="email" />
      </div>
      <div className="field">
        <label htmlFor="login-password">Senha</label>
        <input
          id="login-password"
          name="password"
          type="password"
          required
          placeholder="••••••••"
          autoComplete="current-password"
          minLength={6}
        />
      </div>
      <button className="button primary" disabled={status === "loading"} type="submit" style={{ width: "100%" }}>
        <LogIn size={16} />
        {status === "loading" ? "Entrando..." : "Entrar"}
      </button>
      {status === "error" && error ? (
        <div className="notice" style={{ borderColor: "#fda29b", background: "#fef3f2", color: "#b42318" }}>
          {error}
        </div>
      ) : null}
    </form>
  );
}

export default function LoginPage() {
  return (
    <main className="page" style={{ display: "grid", placeItems: "center", minHeight: "calc(100vh - 90px)" }}>
      <Suspense fallback={<p>Carregando...</p>}>
        <LoginForm />
      </Suspense>
    </main>
  );
}
