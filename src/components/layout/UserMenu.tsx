"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, User as UserIcon } from "lucide-react";

type UserMenuProps = {
  user: {
    name: string;
    email: string;
  };
};

export function UserMenu({ user }: UserMenuProps) {
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (response.ok) {
        router.push("/login");
        router.refresh();
      }
    } catch (error) {
      console.error("Logout failed", error);
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <div className="user-menu" style={{ display: "flex", alignItems: "center", gap: "16px" }}>
      <div className="user-info" style={{ textAlign: "right", display: "flex", flexDirection: "column" }}>
        <span style={{ fontSize: "14px", fontWeight: "700", color: "var(--text)" }}>{user.name}</span>
        <span style={{ fontSize: "12px", color: "var(--muted)" }}>{user.email}</span>
      </div>
      <button
        onClick={handleLogout}
        disabled={isLoggingOut}
        className="button secondary"
        style={{ padding: "6px 10px", minHeight: "32px", fontSize: "13px" }}
        title="Sair do sistema"
      >
        <LogOut size={14} />
        {isLoggingOut ? "Saindo..." : "Sair"}
      </button>
    </div>
  );
}
