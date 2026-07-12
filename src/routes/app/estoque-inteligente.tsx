/**
 * VENDY360-DOC — Estoque Inteligente (IA)
 * Arquivo: src/routes/app/estoque-inteligente.tsx
 *
 * Sugestões de reposição e curva ABC geradas por IA com base no giro.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import {
  BrainCircuit,
  RefreshCw,
  AlertCircle,
  TrendingUp,
  TrendingDown,
  Download,
  Sparkles,
  CheckCircle2,
  Package,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";

export const Route = createFileRoute("/app/estoque-inteligente")({
  component: EstoqueInteligente,
});

type Filtro = "todos" | "repor_urgente" | "promover" | "liquidar" | "parado";

const FILTROS: { id: Filtro; label: string }[] = [
  { id: "todos", label: "Todos" },
  { id: "repor_urgente", label: "Repor Urgente" },
  { id: "promover", label: "Promover" },
  { id: "liquidar", label: "Liquidar" },
  { id: "parado", label: "Parado" },
];

function EstoqueInteligente() {
  const { tenantId } = useTenant();
  const qc = useQueryClient();
  const [filtro, setFiltro] = useState<Filtro>("todos");

  const { data: items = [], isLoading } = useQuery({
    queryKey: ["estoque-classificacao", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("estoque_classificacao")
        .select(
          "id, recomendacao, classificacao, justificativa, estoque_atual, vendas_30d, giro_dias, calculado_em, produtos(nome)",
        )
        .eq("tenant_id", tenantId!)
        .order("calculado_em", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const recalcular = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/public/hooks/recalculate-stock", { method: "POST" });
      if (!res.ok) throw new Error("Falha ao recalcular");
      return res.json();
    },
    onSuccess: () => {
      toast.success("Análise atualizada!");
      qc.invalidateQueries({ queryKey: ["estoque-classificacao", tenantId] });
    },
    onError: () => toast.error("Erro ao recalcular"),
  });

  const filtered = useMemo(() => {
    if (filtro === "todos") return items;
    return items.filter((i: any) => i.recomendacao === filtro);
  }, [items, filtro]);

  const stats = useMemo(() => {
    const total = items.length;
    const urgentes = items.filter((i: any) => i.recomendacao === "repor_urgente").length;
    const parados = items.filter((i: any) => i.classificacao === "parado").length;
    const pctParados = total ? Math.round((parados / total) * 100) : 0;
    return { total, urgentes, parados, pctParados };
  }, [items]);

  const exportar = () => {
    const list = items.filter((i: any) => i.recomendacao === "repor_urgente");
    if (!list.length) return toast.info("Nenhum produto para repor urgentemente");
    const csv = [
      "Produto,Estoque,Vendas 30d,Justificativa",
      ...list.map((i: any) =>
        [
          `"${(i.produtos as any)?.nome ?? "—"}"`,
          i.estoque_atual,
          i.vendas_30d,
          `"${i.justificativa ?? ""}"`,
        ].join(","),
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `repor-urgente-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const badgeClass = (rec: string) =>
    rec === "repor_urgente"
      ? "bg-red-100 text-red-600"
      : rec === "liquidar"
        ? "bg-amber-100 text-amber-600"
        : rec === "promover"
          ? "bg-blue-100 text-blue-600"
          : "bg-emerald-100 text-emerald-600";

  const iconFor = (rec: string) =>
    rec === "repor_urgente" ? (
      <AlertCircle className="w-5 h-5 text-red-500" />
    ) : rec === "liquidar" ? (
      <TrendingDown className="w-5 h-5 text-amber-500" />
    ) : rec === "promover" ? (
      <TrendingUp className="w-5 h-5 text-blue-500" />
    ) : (
      <CheckCircle2 className="w-5 h-5 text-emerald-500" />
    );

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-purple-100 rounded-2xl flex items-center justify-center text-purple-600">
            <BrainCircuit className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white">
              Estoque Inteligente
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button
            onClick={exportar}
            variant="outline"
            className="font-black gap-2 h-12 rounded-xl border-slate-200"
          >
            <Download className="w-5 h-5" /> Exportar Lista
          </Button>
          <Button
            onClick={() => recalcular.mutate()}
            disabled={recalcular.isPending}
            className="bg-purple-600 hover:bg-purple-700 text-white font-black gap-2 h-12 rounded-xl shadow-lg shadow-purple-100"
          >
            {recalcular.isPending ? (
              <RefreshCw className="w-5 h-5 animate-spin" />
            ) : (
              <Sparkles className="w-5 h-5" />
            )}
            Atualizar Análise
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTROS.map((f) => (
          <Button
            key={f.id}
            size="sm"
            variant={filtro === f.id ? "default" : "outline"}
            onClick={() => setFiltro(f.id)}
            className="font-black rounded-xl"
          >
            {f.label}
          </Button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <Card className="border-none shadow-sm bg-white rounded-3xl overflow-hidden">
            <CardHeader className="p-6">
              <CardTitle className="text-lg font-black flex items-center gap-2">
                Recomendações da Lu-Bot
              </CardTitle>
              <CardDescription className="font-bold">
                Ações sugeridas baseadas no giro e vendas reais
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-[500px]">
                {isLoading ? (
                  <div className="p-10 text-center text-slate-400 font-bold">Carregando...</div>
                ) : filtered.length === 0 ? (
                  <div className="p-10 text-center text-slate-400 font-bold flex flex-col items-center gap-3">
                    <Package className="w-10 h-10" />
                    {items.length === 0
                      ? "Nenhuma análise ainda. Clique em Atualizar."
                      : "Nenhum produto neste filtro."}
                  </div>
                ) : (
                  <div className="divide-y divide-slate-50">
                    {filtered.map((rec: any) => (
                      <div
                        key={rec.id}
                        className="p-6 flex items-center justify-between hover:bg-slate-50 transition-all"
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center">
                            {iconFor(rec.recomendacao)}
                          </div>
                          <div>
                            <h4 className="font-black text-slate-900">
                              {(rec.produtos as any)?.nome ?? "Produto"}
                            </h4>
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                              Estoque: {rec.estoque_atual} • 30d: {rec.vendas_30d}
                            </p>
                          </div>
                        </div>
                        <div className="text-right max-w-[240px]">
                          <Badge
                            className={cn(
                              "font-black text-[10px] uppercase tracking-widest px-3 py-1 mb-2 border-none",
                              badgeClass(rec.recomendacao),
                            )}
                          >
                            {rec.recomendacao.replace("_", " ")}
                          </Badge>
                          <p className="text-[10px] font-bold text-slate-400 italic">
                            {rec.justificativa}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-8">
          <Card className="border-none shadow-sm bg-[#0D1B3E] text-white rounded-3xl p-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <BrainCircuit className="w-32 h-32" />
            </div>
            <div className="relative z-10">
              <h3 className="text-lg font-black mb-4 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-purple-400" /> Insights
              </h3>
              <div className="space-y-4">
                <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                  <div className="text-[10px] font-black uppercase tracking-widest text-white/50 mb-1">
                    Total Analisado
                  </div>
                  <div className="text-2xl font-black">{stats.total}</div>
                </div>
                <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                  <div className="text-[10px] font-black uppercase tracking-widest text-white/50 mb-1">
                    Repor Urgente
                  </div>
                  <div className="text-2xl font-black">{stats.urgentes}</div>
                </div>
                <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                  <div className="text-[10px] font-black uppercase tracking-widest text-white/50 mb-1">
                    Produtos Parados
                  </div>
                  <div className="text-2xl font-black">{stats.pctParados}%</div>
                  <p className="text-[10px] font-bold text-red-400 mt-1 uppercase tracking-widest">
                    {stats.parados} produtos sem giro
                  </p>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
