/**
 * VENDY360-DOC — View do Painel Admin — DashboardView
 * Arquivo: src/components/admin/DashboardView.tsx
 *
 * Visão do super admin (acessível apenas via /admin).
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DollarSign, Building2, Clock, TrendingUp, AlertCircle } from "lucide-react";
import {
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { callAdminApi } from "@/lib/admin-api";
import { cn } from "@/lib/utils";

export function DashboardView() {
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        const data = await callAdminApi("get-dashboard-metrics");
        setMetrics(data);
      } catch (err) {
        console.error("Erro ao carregar métricas:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchMetrics();
  }, []);

  if (loading)
    return (
      <div className="p-8 animate-pulse text-slate-400 font-black uppercase text-xs tracking-widest">
        Carregando métricas da plataforma...
      </div>
    );

  const stats = [
    {
      label: "MRR Total",
      value: `R$ ${metrics?.mrr_total?.toLocaleString() || 0}`,
      sub: "+12% vs mês ant.",
      color: "text-blue-600",
      icon: <DollarSign className="w-4 h-4" />,
    },
    {
      label: "Tenants Ativos",
      value: `${metrics?.active_tenants || 0} / ${metrics?.max_slots || 60}`,
      sub: "Slots ocupados",
      color: "text-emerald-600",
      icon: <Building2 className="w-4 h-4" />,
    },
    {
      label: "Trial em Aberto",
      value: metrics?.trial_count || 0,
      sub: `Potencial: R$ ${(metrics?.trial_count * 50 * 0.15).toLocaleString()}`,
      color: "text-amber-600",
      icon: <Clock className="w-4 h-4" />,
    },
    {
      label: "Churn Rate",
      value: `${metrics?.churn_rate || 0}%`,
      sub: "Rolling 30 dias",
      color: "text-red-600",
      icon: <TrendingUp className="w-4 h-4" />,
    },
  ];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {stats.map((s, i) => (
          <Card key={i} className="border-none shadow-sm bg-white rounded-[24px]">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                  {s.label}
                </span>
                <div className="text-slate-300">{s.icon}</div>
              </div>
              <div className={cn("text-2xl font-black", s.color)}>{s.value}</div>
              <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-widest">
                {s.sub}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="lg:col-span-2 border-none shadow-sm bg-white rounded-[32px] p-8">
          <CardHeader className="px-0 pt-0 flex flex-row items-center justify-between mb-8">
            <div>
              <CardTitle className="text-lg font-black">Receita por Plano</CardTitle>
              <CardDescription className="font-bold">Distribuição do MRR atual</CardDescription>
            </div>
          </CardHeader>
          <div className="h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics?.revenue_by_plan || []}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis
                  dataKey="plan"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fontWeight: 700 }}
                />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 700 }} />
                <Tooltip cursor={{ fill: "#f8fafc" }} />
                <Bar dataKey="value" fill="#0f172a" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <div className="space-y-6">
          <Card className="border-none shadow-sm bg-blue-600 text-white rounded-[32px] p-8 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <AlertCircle className="w-24 h-24" />
            </div>
            <h3 className="text-lg font-black mb-6 relative z-10">Status dos Serviços</h3>
            <div className="space-y-4 relative z-10">
              {[
                { t: "Database Latency", v: "42ms", status: "ok" },
                { t: "Z-API Admin", v: "Conectado", status: "ok" },
                { t: "Stripe API", v: "Operacional", status: "ok" },
                { t: "WhatsApp Bridge", v: "Estável", status: "ok" },
              ].map((h, i) => (
                <div
                  key={i}
                  className="flex justify-between items-center p-3 bg-white/10 rounded-xl border border-white/10"
                >
                  <span className="text-xs font-bold">{h.t}</span>
                  <Badge
                    className={cn(
                      "text-[8px] font-black border-none uppercase",
                      h.status === "degraded" ? "bg-amber-500" : "bg-emerald-500",
                    )}
                  >
                    {h.v}
                  </Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
