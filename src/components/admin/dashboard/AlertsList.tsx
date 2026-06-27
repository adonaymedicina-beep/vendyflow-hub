/**
 * VENDY360-DOC — Painel de alertas operacionais
 * Arquivo: src/components/admin/dashboard/AlertsList.tsx
 */

import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertTriangle, MessageCircle, Smartphone } from "lucide-react";

async function fetchAlerts() {
  const now = new Date();
  const in3d = new Date(Date.now() + 3 * 86400_000).toISOString();
  const m24 = new Date(Date.now() - 24 * 3600_000).toISOString();

  const [trials, tickets, zapi] = await Promise.all([
    supabase
      .from("tenants")
      .select("id,store_name,trial_ends_at")
      .eq("status", "trial")
      .gte("trial_ends_at", now.toISOString())
      .lte("trial_ends_at", in3d)
      .order("trial_ends_at", { ascending: true })
      .limit(5),
    supabase
      .from("support_tickets")
      .select("id", { count: "exact", head: true })
      .gt("unread_admin", 0)
      .lte("last_message_at", m24),
    supabase
      .from("configuracoes_zapi")
      .select("id", { count: "exact", head: true })
      .eq("is_active", false),
  ]);

  return {
    trials: (trials.data ?? []) as {
      id: string;
      store_name: string | null;
      trial_ends_at: string;
    }[],
    tickets: tickets.count ?? 0,
    zapi: zapi.count ?? 0,
  };
}

export function AlertsList() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin", "alerts"],
    queryFn: fetchAlerts,
  });

  return (
    <div className="bg-white border border-slate-100 rounded-2xl p-5 space-y-5">
      <div>
        <h3 className="text-sm font-black text-slate-900">Alertas</h3>
        <p className="text-xs font-semibold text-slate-500">
          Itens que precisam de atenção agora.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          <section>
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" strokeWidth={1.75} />
              <p className="text-xs font-black uppercase tracking-wider text-slate-700">
                Trials expirando em 3 dias
              </p>
            </div>
            {data && data.trials.length > 0 ? (
              <ul className="space-y-1.5">
                {data.trials.map((t) => (
                  <li
                    key={t.id}
                    className="flex items-center justify-between text-xs font-bold rounded-lg px-3 py-2 bg-amber-50"
                  >
                    <Link
                      to="/admin/tenants/$id"
                      params={{ id: t.id }}
                      className="text-slate-900 hover:underline"
                    >
                      {t.store_name ?? "—"}
                    </Link>
                    <span className="text-amber-700">
                      {new Date(t.trial_ends_at).toLocaleDateString("pt-BR")}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs font-semibold text-slate-400">Nenhum trial crítico.</p>
            )}
          </section>

          <Link
            to="/admin/chamados"
            className="flex items-center justify-between rounded-lg px-3 py-3 bg-[#EEEDFE] hover:bg-[#e2e0fb] transition-colors"
          >
            <div className="flex items-center gap-2">
              <MessageCircle className="w-4 h-4 text-[#3C3489]" strokeWidth={1.75} />
              <p className="text-xs font-black text-[#3C3489]">
                Chamados sem resposta há +24h
              </p>
            </div>
            <span className="text-sm font-black text-[#3C3489]">{data?.tickets ?? 0}</span>
          </Link>

          <Link
            to="/admin/whatsapp-instancias"
            className="flex items-center justify-between rounded-lg px-3 py-3 bg-slate-50 hover:bg-slate-100 transition-colors"
          >
            <div className="flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-slate-700" strokeWidth={1.75} />
              <p className="text-xs font-black text-slate-700">
                Instâncias Z-API desconectadas
              </p>
            </div>
            <span className="text-sm font-black text-slate-900">{data?.zapi ?? 0}</span>
          </Link>
        </div>
      )}
    </div>
  );
}
