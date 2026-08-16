/**
 * VENDY360-DOC — Platform Admin · Dashboard
 * Arquivo: src/routes/admin/index.tsx
 *
 * Visão rápida da plataforma: KPIs de receita/tenants/suporte, gráfico de
 * receita por plano (DashboardView), distribuição de status de tenants e
 * feed de atividade recente.
 */

import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Building2, CreditCard, LifeBuoy, UserPlus, Flag, ShieldCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DashboardView } from "@/components/admin/DashboardView";
import { AdminPageHeader, EmptyState, TableSkeleton } from "@/components/admin/AdminStates";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/")({
  component: AdminDashboardPage,
});

const STATUS_LABEL: Record<string, string> = {
  active: "Ativos",
  trial: "Trial",
  suspended: "Suspensos",
  canceled: "Cancelados",
  cancelled: "Cancelados",
  past_due: "Inadimplentes",
};

interface ActivityItem {
  id: string;
  icon: typeof Building2;
  title: string;
  description: string;
  at: string;
  to: string;
}

function AdminDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [statusCount, setStatusCount] = useState<Record<string, number>>({});
  const [activity, setActivity] = useState<ActivityItem[]>([]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const [tenants, tickets, audit] = await Promise.all([
        supabase
          .from("tenants")
          .select("id, store_name, status, plan, created_at")
          .order("created_at", { ascending: false })
          .limit(200),
        supabase
          .from("support_tickets")
          .select("id, subject, status, created_at")
          .order("created_at", { ascending: false })
          .limit(5),
        supabase
          .from("admin_audit_log")
          .select("id, tipo_acao, descricao, criado_em")
          .order("criado_em", { ascending: false })
          .limit(8),
      ]);

      if (cancelled) return;

      const counts: Record<string, number> = {};
      for (const t of tenants.data ?? []) {
        const key = STATUS_LABEL[t.status] ?? t.status;
        counts[key] = (counts[key] ?? 0) + 1;
      }
      setStatusCount(counts);

      const fmt = (iso: string) =>
        new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

      const items: ActivityItem[] = [
        ...(tenants.data ?? []).slice(0, 5).map((t) => ({
          id: `tenant-${t.id}`,
          icon: Building2,
          title: "Novo tenant",
          description: `${t.store_name} entrou no plano ${t.plan}`,
          at: fmt(t.created_at),
          to: `/admin/tenants`,
        })),
        ...(tickets.data ?? []).map((t) => ({
          id: `ticket-${t.id}`,
          icon: LifeBuoy,
          title: "Chamado aberto",
          description: t.subject ?? "Novo chamado de suporte",
          at: fmt(t.created_at),
          to: "/admin/suporte",
        })),
        ...(audit.data ?? []).map((a) => ({
          id: `audit-${a.id}`,
          icon: a.tipo_acao?.includes("flag") ? Flag : ShieldCheck,
          title: "Ação administrativa",
          description: a.descricao ?? a.tipo_acao,
          at: fmt(a.criado_em),
          to: "/admin/audit-log",
        })),
      ]
        .sort((a, b) => (a.at < b.at ? 1 : -1))
        .slice(0, 12);

      setActivity(items);
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const statusEntries = useMemo(() => Object.entries(statusCount), [statusCount]);

  return (
    <div>
      <AdminPageHeader
        title="Dashboard"
        description="Como está o Vendy360 hoje — receita, tenants e operação."
      />

      <DashboardView />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8">
        <Card className="border-none shadow-sm bg-white rounded-[24px] lg:col-span-1">
          <CardContent className="p-6">
            <h3 className="text-sm font-black text-slate-900 mb-1">Tenants por status</h3>
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-5">
              Base atual da plataforma
            </p>
            {loading ? (
              <TableSkeleton rows={4} />
            ) : statusEntries.length === 0 ? (
              <EmptyState
                title="Sem tenants ainda"
                description="Assim que o primeiro lojista se cadastrar, os números aparecem aqui."
                className="border-none p-6"
              />
            ) : (
              <div className="space-y-3">
                {statusEntries.map(([label, count]) => (
                  <div key={label} className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500">{label}</span>
                    <Badge
                      className={cn(
                        "border-none font-black text-[10px] uppercase",
                        label === "Ativos"
                          ? "bg-emerald-50 text-emerald-600"
                          : label === "Trial"
                            ? "bg-blue-50 text-blue-600"
                            : label === "Suspensos"
                              ? "bg-amber-50 text-amber-600"
                              : "bg-slate-100 text-slate-500",
                      )}
                    >
                      {count}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm bg-white rounded-[24px] lg:col-span-2">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-sm font-black text-slate-900">Atividade recente</h3>
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  Eventos da plataforma
                </p>
              </div>
              <Link
                to="/admin/audit-log"
                className="text-[10px] font-black uppercase tracking-widest text-blue-600 hover:underline"
              >
                Ver audit log
              </Link>
            </div>
            {loading ? (
              <TableSkeleton rows={5} />
            ) : activity.length === 0 ? (
              <EmptyState
                title="Nenhum evento registrado"
                description="Ações de tenants, suporte e administração aparecem neste feed."
                className="border-none p-6"
              />
            ) : (
              <div className="divide-y divide-slate-50">
                {activity.map((a) => (
                  <Link
                    key={a.id}
                    to={a.to}
                    className="flex items-start gap-3 py-3 hover:bg-slate-50/70 rounded-xl px-2 -mx-2 transition-colors"
                  >
                    <span className="w-9 h-9 rounded-xl bg-slate-50 flex items-center justify-center text-slate-500 shrink-0">
                      <a.icon className="w-4 h-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-black text-slate-800">{a.title}</span>
                      <span className="block text-xs font-bold text-slate-400 truncate">
                        {a.description}
                      </span>
                    </span>
                    <span className="text-[10px] font-bold text-slate-300 whitespace-nowrap">
                      {a.at}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          {
            to: "/admin/tenants" as const,
            icon: Building2,
            title: "Gerenciar tenants",
            desc: "Planos, status, impersonação e trial.",
          },
          {
            to: "/admin/assinaturas" as const,
            icon: CreditCard,
            title: "Assinaturas",
            desc: "MRR, cobranças e inadimplência.",
          },
          {
            to: "/admin/usuarios" as const,
            icon: UserPlus,
            title: "Usuários",
            desc: "Visão global de usuários e papéis.",
          },
        ].map((c) => (
          <Link key={c.to} to={c.to}>
            <Card className="border-none shadow-sm bg-white rounded-[24px] hover:shadow-md transition-shadow h-full">
              <CardContent className="p-6">
                <span className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
                  <c.icon className="w-4 h-4" />
                </span>
                <h4 className="font-black text-slate-900 text-sm">{c.title}</h4>
                <p className="text-xs font-bold text-slate-400 mt-1">{c.desc}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
