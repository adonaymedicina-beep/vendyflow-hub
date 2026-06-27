/**
 * VENDY360-DOC — Tabela de tenants recentes
 * Arquivo: src/components/admin/dashboard/RecentTenants.tsx
 */

import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

type T = {
  id: string;
  store_name: string | null;
  plan: string | null;
  status: string | null;
  created_at: string;
};

async function fetchRecent(): Promise<T[]> {
  const { data } = await supabase
    .from("tenants")
    .select("id,store_name,plan,status,created_at")
    .order("created_at", { ascending: false })
    .limit(10);
  return (data as T[]) ?? [];
}

function StatusBadge({ status }: { status: string | null }) {
  const map: Record<string, { bg: string; fg: string; label: string }> = {
    active: { bg: "#ECFDF5", fg: "#0F6E56", label: "Ativo" },
    trial: { bg: "#EEEDFE", fg: "#3C3489", label: "Trial" },
    past_due: { bg: "#FFF7ED", fg: "#C2410C", label: "Inadimplente" },
    canceled: { bg: "#FEF2F2", fg: "#B91C1C", label: "Cancelado" },
    canceling: { bg: "#FEF2F2", fg: "#B91C1C", label: "Cancelando" },
    expired: { bg: "#FEF2F2", fg: "#B91C1C", label: "Expirado" },
  };
  const s = map[status ?? ""] ?? { bg: "#F1F5F9", fg: "#475569", label: status ?? "—" };
  return (
    <span
      className="inline-flex px-2 py-1 rounded-md text-[11px] font-black uppercase tracking-wide"
      style={{ background: s.bg, color: s.fg }}
    >
      {s.label}
    </span>
  );
}

export function RecentTenants() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin", "recent-tenants"],
    queryFn: fetchRecent,
  });

  return (
    <div className="bg-white border border-slate-100 rounded-2xl p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-black text-slate-900">Tenants recentes</h3>
          <p className="text-xs font-semibold text-slate-500">Últimos 10 cadastros.</p>
        </div>
        <Link
          to="/admin/tenants"
          className="text-xs font-black text-[#3C3489] hover:underline"
        >
          Ver todos
        </Link>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                <th className="py-2 pr-3">Loja</th>
                <th className="py-2 pr-3">Plano</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Cadastro</th>
                <th className="py-2 pr-3"></th>
              </tr>
            </thead>
            <tbody>
              {(data ?? []).map((t) => (
                <tr key={t.id} className="border-t border-slate-50">
                  <td className="py-3 pr-3 text-sm font-bold text-slate-900">
                    {t.store_name ?? "—"}
                  </td>
                  <td className="py-3 pr-3 text-xs font-semibold text-slate-600 capitalize">
                    {t.plan ?? "—"}
                  </td>
                  <td className="py-3 pr-3">
                    <StatusBadge status={t.status} />
                  </td>
                  <td className="py-3 pr-3 text-xs font-semibold text-slate-500">
                    {new Date(t.created_at).toLocaleDateString("pt-BR")}
                  </td>
                  <td className="py-3 pr-3 text-right">
                    <Link
                      to="/admin/tenants/$id"
                      params={{ id: t.id }}
                      className={cn(
                        "inline-flex items-center gap-1 text-xs font-black text-[#3C3489] hover:underline",
                      )}
                    >
                      Ver ficha
                      <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                    </Link>
                  </td>
                </tr>
              ))}
              {(data ?? []).length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-xs font-bold text-slate-400">
                    Nenhum tenant cadastrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
