/**
 * VENDY360-DOC — Painel Visão Geral de Recebimentos
 * KPIs consolidados de Crediário + Contas a Receber.
 */

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DollarSign, CheckCircle2, AlertCircle, Clock, CreditCard, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { useTenant } from "@/hooks/use-tenant";

const brl = (n: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(n || 0);

export function VisaoGeralPanel({
  onGoToTab,
}: {
  onGoToTab?: (tab: "crediario" | "todos") => void;
}) {
  const { tenantId } = useTenant();

  const { data, isLoading } = useQuery({
    queryKey: ["recebimentos-visao-geral", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const [{ data: parcelas }, { data: lancamentos }] = await Promise.all([
        supabase
          .from("crediario_parcelas")
          .select("valor,status,data_vencimento")
          .eq("tenant_id", tenantId!),
        supabase
          .from("lancamentos_financeiros")
          .select("valor,status,data_vencimento")
          .eq("tenant_id", tenantId!)
          .eq("tipo", "receita")
          .not("data_vencimento", "is", null),
      ]);

      const hoje = new Date();
      const crediario = (parcelas ?? []).reduce(
        (acc: any, p: any) => {
          const v = Number(p.valor) || 0;
          if (p.status === "pago") acc.recebido += v;
          else if (p.status === "cancelado") {
            /* skip */
          } else if (
            p.status === "vencido" ||
            (p.data_vencimento && new Date(p.data_vencimento) < hoje)
          )
            acc.vencido += v;
          else acc.aReceber += v;
          return acc;
        },
        { aReceber: 0, recebido: 0, vencido: 0 },
      );

      const todos = (lancamentos ?? []).reduce(
        (acc: any, c: any) => {
          const v = (Number(c.valor) || 0) / 100;
          if (c.status === "pago") acc.recebido += v;
          else if (c.data_vencimento && new Date(c.data_vencimento) < hoje) acc.vencido += v;
          else acc.aReceber += v;
          return acc;
        },
        { aReceber: 0, recebido: 0, vencido: 0 },
      );

      const totalAReceber = crediario.aReceber + todos.aReceber;
      const totalRecebido = crediario.recebido + todos.recebido;
      const totalVencido = crediario.vencido + todos.vencido;
      const base = totalAReceber + totalVencido + totalRecebido;
      const inadimplencia = base > 0 ? (totalVencido / base) * 100 : 0;

      return { crediario, todos, totalAReceber, totalRecebido, totalVencido, inadimplencia };
    },
  });

  const kpis = [
    {
      label: "A Receber (total)",
      value: data?.totalAReceber ?? 0,
      color: "text-blue-600",
      icon: <Clock className="w-4 h-4" />,
    },
    {
      label: "Recebido",
      value: data?.totalRecebido ?? 0,
      color: "text-emerald-600",
      icon: <CheckCircle2 className="w-4 h-4" />,
    },
    {
      label: "Vencido",
      value: data?.totalVencido ?? 0,
      color: "text-red-600",
      icon: <AlertCircle className="w-4 h-4" />,
    },
    {
      label: "Inadimplência",
      value: data?.inadimplencia ?? 0,
      color: "text-amber-600",
      icon: <TrendingUp className="w-4 h-4" />,
      isPercent: true,
    },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div>
        <h2 className="text-xl font-black tracking-tight text-slate-900 flex items-center gap-2">
          <DollarSign className="w-5 h-5 text-slate-700" /> Visão Geral de Recebimentos
        </h2>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {kpis.map((k, i) => (
          <Card key={i} className="border-none shadow-sm bg-white">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                  {k.label}
                </span>
                <div className="text-slate-300">{k.icon}</div>
              </div>
              <div className={cn("text-2xl font-black", k.color)}>
                {isLoading ? "—" : k.isPercent ? `${k.value.toFixed(1)}%` : brl(k.value)}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card
          className="border-none shadow-sm bg-white rounded-[24px] p-6 cursor-pointer hover:shadow-md transition"
          onClick={() => onGoToTab?.("crediario")}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center text-blue-600">
                <CreditCard className="w-5 h-5" />
              </div>
              <h3 className="font-black text-slate-900">Crediário (Carnê)</h3>
            </div>
            <Badge className="bg-blue-100 text-blue-700 font-black text-[9px] uppercase tracking-widest border-none">
              Interno
            </Badge>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center pt-4 border-t border-slate-100">
            <div>
              <div className="text-[9px] font-black uppercase text-slate-400 tracking-widest">
                A Receber
              </div>
              <div className="text-sm font-black text-blue-600">
                {brl(data?.crediario.aReceber ?? 0)}
              </div>
            </div>
            <div>
              <div className="text-[9px] font-black uppercase text-slate-400 tracking-widest">
                Recebido
              </div>
              <div className="text-sm font-black text-emerald-600">
                {brl(data?.crediario.recebido ?? 0)}
              </div>
            </div>
            <div>
              <div className="text-[9px] font-black uppercase text-slate-400 tracking-widest">
                Vencido
              </div>
              <div className="text-sm font-black text-red-600">
                {brl(data?.crediario.vencido ?? 0)}
              </div>
            </div>
          </div>
        </Card>

        <Card
          className="border-none shadow-sm bg-white rounded-[24px] p-6 cursor-pointer hover:shadow-md transition"
          onClick={() => onGoToTab?.("todos")}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center text-emerald-600">
                <DollarSign className="w-5 h-5" />
              </div>
              <h3 className="font-black text-slate-900">Outros Recebíveis</h3>
            </div>
            <Badge className="bg-emerald-100 text-emerald-700 font-black text-[9px] uppercase tracking-widest border-none">
              Geral
            </Badge>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center pt-4 border-t border-slate-100">
            <div>
              <div className="text-[9px] font-black uppercase text-slate-400 tracking-widest">
                A Vencer
              </div>
              <div className="text-sm font-black text-blue-600">
                {brl(data?.todos.aReceber ?? 0)}
              </div>
            </div>
            <div>
              <div className="text-[9px] font-black uppercase text-slate-400 tracking-widest">
                Recebido
              </div>
              <div className="text-sm font-black text-emerald-600">
                {brl(data?.todos.recebido ?? 0)}
              </div>
            </div>
            <div>
              <div className="text-[9px] font-black uppercase text-slate-400 tracking-widest">
                Vencido
              </div>
              <div className="text-sm font-black text-red-600">{brl(data?.todos.vencido ?? 0)}</div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
