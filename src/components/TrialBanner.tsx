/**
 * VENDY360-DOC — Banner de Trial
 * Arquivo: src/components/TrialBanner.tsx
 *
 * Aviso fixo no topo do /app quando faltam ≤7 dias para o trial expirar.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { AlertTriangle, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { BILLING_ENFORCED } from "@/lib/billing-config";

export function TrialBanner() {
  const [daysLeft, setDaysLeft] = useState<number | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!BILLING_ENFORCED) return;
    let mounted = true;
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      const { data: member } = await supabase
        .from("tenant_members")
        .select("tenant_id")
        .eq("user_id", user.id)
        .maybeSingle();
      if (!member?.tenant_id) return;
      const { data: tenant } = await supabase
        .from("tenants")
        .select("status, trial_ends_at")
        .eq("id", member.tenant_id)
        .maybeSingle();
      if (!mounted || !tenant) return;
      if (tenant.status !== "trial" || !tenant.trial_ends_at) return;
      const ms = new Date(tenant.trial_ends_at).getTime() - Date.now();
      const days = Math.ceil(ms / (1000 * 60 * 60 * 24));
      if (days <= 7 && days >= 0) setDaysLeft(days);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  if (daysLeft === null || dismissed) return null;

  const critical = daysLeft <= 3;

  return (
    <div
      className={cn(
        "grid grid-cols-[auto_minmax(0,1fr)_auto] sm:flex sm:items-center items-start gap-2 sm:gap-3 px-3 sm:px-4 py-2.5 sm:py-3 rounded-2xl border",
        critical
          ? "bg-red-50 border-red-200 text-red-900"
          : "bg-amber-50 border-amber-200 text-amber-900",
      )}
    >
      <AlertTriangle
        className={cn(
          "w-5 h-5 shrink-0 mt-0.5 sm:mt-0",
          critical ? "text-red-600" : "text-amber-600",
        )}
      />
      <div className="min-w-0 flex-1 text-xs sm:text-sm font-bold">
        {daysLeft === 0
          ? "Seu teste grátis termina hoje."
          : daysLeft === 1
            ? "Seu teste grátis termina amanhã."
            : `Seu teste grátis termina em ${daysLeft} dias.`}{" "}
        <span className="font-normal opacity-90 hidden sm:inline">
          Assine para não perder o acesso aos seus dados.
        </span>
      </div>
      <button
        onClick={() => setDismissed(true)}
        className="p-1 rounded-lg hover:bg-black/5 sm:order-last"
        aria-label="Dispensar"
      >
        <X className="w-4 h-4" />
      </button>
      <Link
        to="/checkout"
        search={{ plano: undefined, ciclo: undefined }}
        className={cn(
          "col-span-3 sm:col-span-1 text-center px-4 py-2 rounded-xl text-xs font-black text-white shadow-sm whitespace-nowrap",
          critical ? "bg-red-600 hover:bg-red-700" : "bg-amber-600 hover:bg-amber-700",
        )}
      >
        Assinar agora
      </Link>
    </div>
  );
}
