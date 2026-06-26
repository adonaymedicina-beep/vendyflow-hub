/**
 * VENDY360-DOC — Contas a Receber
 * Arquivo: src/routes/app/financeiro/contas-receber.tsx
 *
 * Títulos em aberto, recebimentos e inadimplência.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import { Search, DollarSign, Clock, CheckCircle2, AlertCircle, Check } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTenant } from "@/hooks/use-tenant";
import { toast } from "sonner";
import { format } from "date-fns";

export const Route = createFileRoute("/app/financeiro/contas-receber")({
  component: ContasReceber,
});

const fmt = (cents: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format((cents || 0) / 100);

function ContasReceber() {
  const { tenantId } = useTenant();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");

  const { data: contas = [], isLoading } = useQuery({
    queryKey: ["contas-receber", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("lancamentos_financeiros")
        .select("*")
        .eq("tenant_id", tenantId!)
        .eq("tipo", "receita")
        .not("data_vencimento", "is", null)
        .order("data_vencimento", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });

  const marcarPago = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("lancamentos_financeiros")
        .update({ status: "pago", data_pagamento: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contas-receber"] });
      toast.success("Pagamento registrado");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const hoje = new Date();
  const computed = contas.map((c) => {
    const venc = c.data_vencimento ? new Date(c.data_vencimento) : null;
    const status =
      c.status === "pago"
        ? "pago"
        : venc && venc < hoje
          ? "vencido"
          : "pendente";
    return { ...c, statusComputed: status };
  });

  const filtered = computed.filter((c) =>
    (c.descricao || "").toLowerCase().includes(search.toLowerCase()),
  );

  const totals = filtered.reduce(
    (acc, c) => {
      if (c.statusComputed === "pago") acc.recebido += c.valor;
      else if (c.statusComputed === "vencido") acc.vencido += c.valor;
      else acc.aVencer += c.valor;
      return acc;
    },
    { aVencer: 0, recebido: 0, vencido: 0 },
  );

  const statusColor: Record<string, string> = {
    pago: "bg-emerald-100 text-emerald-600",
    vencido: "bg-red-100 text-red-600",
    pendente: "bg-blue-100 text-blue-600",
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-black tracking-tight text-slate-900">Contas a Receber</h1>
        <p className="text-slate-500 font-bold text-sm">Recebíveis de vendas e crediário</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { label: "A Vencer", value: totals.aVencer, color: "text-blue-600", icon: <Clock className="w-4 h-4" /> },
          { label: "Recebido", value: totals.recebido, color: "text-emerald-600", icon: <CheckCircle2 className="w-4 h-4" /> },
          { label: "Vencido", value: totals.vencido, color: "text-red-600", icon: <AlertCircle className="w-4 h-4" /> },
        ].map((s, i) => (
          <Card key={i} className="border-none shadow-sm">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{s.label}</span>
                <div className={s.color}>{s.icon}</div>
              </div>
              <div className={cn("text-2xl font-black", s.color)}>{fmt(s.value)}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
        <div className="p-6 border-b border-slate-50">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              placeholder="Buscar descrição..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-11 bg-slate-50 border-none rounded-xl"
            />
          </div>
        </div>
        <ScrollArea className="h-[500px]">
          {isLoading ? (
            <div className="p-12 text-center text-slate-400 font-bold uppercase text-xs">Carregando...</div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center text-slate-400 font-bold uppercase text-xs">Nenhuma conta a receber</div>
          ) : (
            <div className="divide-y divide-slate-50">
              {filtered.map((p) => (
                <div key={p.id} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-all gap-4">
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center">
                      <DollarSign className="w-4 h-4 text-slate-400" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-black text-slate-900 truncate">{p.descricao || "Recebível"}</h4>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">
                        {p.categoria || "—"} · Vence {p.data_vencimento ? format(new Date(p.data_vencimento), "dd/MM/yyyy") : "—"}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="block text-sm font-black">{fmt(p.valor)}</span>
                  </div>
                  <Badge className={cn("font-black uppercase tracking-widest text-[9px]", statusColor[p.statusComputed])}>
                    {p.statusComputed}
                  </Badge>
                  {p.statusComputed !== "pago" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="font-black text-[10px] uppercase rounded-xl"
                      disabled={marcarPago.isPending}
                      onClick={() => marcarPago.mutate(p.id)}
                    >
                      <Check className="w-3 h-3 mr-1" /> Pagar
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </Card>
    </div>
  );
}
