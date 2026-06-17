import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import { getSession } from "@/lib/auth/session";
import { UserMenu } from "@/components/layout/UserMenu";
import "./globals.css";

export const metadata: Metadata = {
  title: "Vigil Agent OS",
  description: "Orquestração de receita com IA para o Vigil Summit"
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();

  return (
    <html lang="pt-BR">
      <body>
        <div className="app-shell">
          <header className="topbar">
            <Link className="brand" href="/">
              <Logo size={28} />
              Vigil Agent OS
            </Link>
            <nav className="nav" aria-label="Navegação principal">
              <Link href="/">Inscrição</Link>
              {session && (
                <>
                  <Link href="/dashboard">Dashboard</Link>
                  <Link href="/leads">Leads</Link>
                </>
              )}
            </nav>
            {session ? (
              <UserMenu user={{ name: session.name, email: session.email }} />
            ) : (
              <Link href="/login" className="button secondary">
                Login
              </Link>
            )}
          </header>
          {children}
        </div>
      </body>
    </html>
  );
}
