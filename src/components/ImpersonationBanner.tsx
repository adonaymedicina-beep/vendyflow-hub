/**
 * ImpersonationBanner — banner fixo de "Modo suporte" quando admin está impersonando lojista.
 * Lê sessionStorage.impersonation_session, calcula expiração e oferece botão de encerrar.
 */
import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

type Session = {
  token: string;
  log_id: string;
  tenant_name: string;
  tenant_id: string;
  exp: number; // unix seconds
};

const KEY = "impersonation_session";

export function ImpersonationBanner() {
  const [session, setSession] = useState<Session | null>(null);
  const [ending, setEnding] = useState(false);
  const navigate = useNavigate();

  // Carrega da sessionStorage no mount
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(KEY);
      if (!raw) return;
      const s = JSON.parse(raw) as Session;
      if (s.exp * 1000 <= Date.now()) {
        sessionStorage.removeItem(KEY);
        return;
      }
      setSession(s);
    } catch {
      sessionStorage.removeItem(KEY);
    }
  }, []);

  const endSession = useCallback(async (auto = false) => {
    if (!session || ending) return;
    setEnding(true);
    try {
      await supabase.functions.invoke("admin_end_impersonation", { body: { log_id: session.log_id } });
    } catch {
      // Mesmo se falhar, encerramos local.
    }
    sessionStorage.removeItem(KEY);
    const tid = session.tenant_id;
    setSession(null);
    if (!auto) {
      navigate({ to: "/admin/tenants/$id", params: { id: tid } });
    } else {
      navigate({ to: "/admin/tenants/$id", params: { id: tid } });
    }
  }, [session, ending, navigate]);

  // Timer de expiração automática
  useEffect(() => {
    if (!session) return;
    const ms = session.exp * 1000 - Date.now();
    if (ms <= 0) {
      endSession(true);
      return;
    }
    const t = setTimeout(() => endSession(true), ms);
    return () => clearTimeout(t);
  }, [session, endSession]);

  if (!session) return null;

  return (
    <div
      style={{
        position: "sticky",
        top: 0,
        zIndex: 9999,
        background: "#FFF3CD",
        color: "#856404",
        borderBottom: "1px solid #FFE69C",
        padding: "10px 16px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        fontSize: 14,
        fontWeight: 500,
      }}
    >
      <span>
        ⚠️ Modo suporte — você está vendo <strong>{session.tenant_name}</strong>
      </span>
      <button
        onClick={() => endSession(false)}
        disabled={ending}
        style={{
          background: "#856404",
          color: "#FFF3CD",
          border: "none",
          padding: "6px 14px",
          borderRadius: 6,
          fontSize: 13,
          fontWeight: 600,
          cursor: ending ? "wait" : "pointer",
        }}
      >
        {ending ? "Encerrando..." : "Encerrar sessão"}
      </button>
    </div>
  );
}
