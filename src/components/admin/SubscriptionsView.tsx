/**
 * VENDY360-DOC — View do Painel Admin — SubscriptionsView
 * Arquivo: src/components/admin/SubscriptionsView.tsx
 *
 * Visão do super admin (acessível apenas via /admin).
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export function SubscriptionsView() {
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPayments = async () => {
      const { data, error } = await supabase
        .from("payment_events")
        .select(
          `
          *,
          tenants (store_name)
        `,
        )
        .order("created_at", { ascending: false })
        .limit(20);

      if (error) console.error(error);
      else setPayments(data || []);
      setLoading(false);
    };
    fetchPayments();
  }, []);

  return (
    <section className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-700">
      <header className="p-8 border-b border-slate-50">
        <div>
          <h2 className="text-lg font-black text-slate-900">Histórico de Faturamento</h2>
          <p className="text-sm text-slate-500 font-bold">
            Últimas transações processadas via Stripe
          </p>
        </div>
      </header>
      <div className="p-0">
        <div className="h-[600px] overflow-y-auto">
          {loading ? (
            <div className="p-12 text-center text-slate-400 font-black uppercase text-xs animate-pulse">
              Consultando extrato...
            </div>
          ) : (
            <div className="divide-y divide-slate-50">
              {payments.map((p) => (
                <div
                  key={p.id}
                  className="p-6 flex items-center justify-between hover:bg-slate-50 transition-all"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400">
                      <svg
                        className="w-5 h-5"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <rect width="20" height="14" x="2" y="5" rx="2" />
                        <line x1="2" x2="22" y1="10" y2="10" />
                      </svg>
                    </div>
                    <div>
                      <h4 className="font-black text-slate-900">
                        {p.tenants?.store_name || "Tenant Desconhecido"}
                      </h4>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                        {p.event_type} • {new Date(p.created_at).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-12">
                    <div className="text-right">
                      <p className="text-[10px] font-black uppercase tracking-widest text-slate-300 mb-1">
                        Valor
                      </p>
                      <p className="text-sm font-black text-slate-900">
                        R$ {(p.amount / 100).toFixed(2)}
                      </p>
                    </div>

                    <span
                      className={cn(
                        "font-black text-[9px] uppercase tracking-widest px-3 py-1 border-none",
                        p.status === "paid" || p.status === "active"
                          ? "bg-emerald-100 text-emerald-600"
                          : "bg-red-100 text-red-600",
                      )}
                    >
                      {p.status}
                    </span>
                  </div>
                </div>
              ))}
              {payments.length === 0 && (
                <div className="p-12 text-center text-slate-400 font-black uppercase text-xs">
                  Nenhum pagamento registrado
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
