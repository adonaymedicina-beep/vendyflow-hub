/**
 * VENDY360-DOC — Estoque Inteligente (IA)
 * Arquivo: src/routes/app/estoque-inteligente.tsx
 *
 * Sugestões de reposição e curva ABC geradas por IA com base no giro.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Supabase).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute, Link } from "@tanstack/react-router";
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
import { GridTable, Pill, StatStrip, V2Card } from "@/components/layout/v2";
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
          "id, recomendacao, classificacao, justificativa, estoque_atual, vendas_30d, giro_dias, calculado_em, produtos(nome, fornecedor_id)",
        )
        .eq("tenant_id", tenantId!)
        .order("calculado_em", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: fornecedores = [] } = useQuery({
    queryKey: ["fornecedores-prazo", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase
        .from("fornecedores")
        .select("id, nome, prazo_entrega_dias")
        .eq("tenant_id", tenantId!)
        .order("nome");
      return (data as any[]) ?? [];
    },
  });
  const prazoDe = (fid?: string | null) =>
    (fornecedores as any[]).find((f) => f.id === fid)?.prazo_entrega_dias as
      number | null | undefined;
  const salvarPrazo = async (id: string, dias: number | null) => {
    const { error } = await supabase
      .from("fornecedores")
      .update({ prazo_entrega_dias: dias } as any)
      .eq("id", id);
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["fornecedores-prazo", tenantId] });
    toast.success("Prazo salvo.");
  };
  const diasRestantes = (rec: any) => {
    const porDia = (Number(rec.vendas_30d) || 0) / 30;
    if (porDia <= 0) return null;
    return Math.floor((Number(rec.estoque_atual) || 0) / porDia);
  };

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

  const sugeridos = useMemo(
    () =>
      (items as any[])
        .filter((i) => i.recomendacao === "repor_urgente")
        .map((i) => ({
          id: i.id as string,
          nome: ((i.produtos as any)?.nome ?? "Produto") as string,
          qtd: Math.max(1, Math.ceil(((i.vendas_30d ?? 0) / 30) * 30) - (i.estoque_atual ?? 0)),
        })),
    [items],
  );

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
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1>Reposição</h1>
          <p className="text-sm text-[#475467]">Compre na hora certa: nem falta, nem sobra.</p>
        </div>
        <div className="flex items-center gap-3">
          <Button onClick={exportar} variant="outline" className="font-semibold gap-2">
            <Download className="w-5 h-5" /> Exportar Lista
          </Button>
          <Button
            onClick={() => recalcular.mutate()}
            disabled={recalcular.isPending}
            className="bg-[#1A56DB] hover:bg-[#1A44B4] text-white font-semibold gap-2"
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

      <StatStrip
        items={[
          ["Produtos analisados", String(stats.total)],
          ["Repor urgente", String(stats.urgentes), "acabam em poucos dias"],
          ["Produtos parados", `${stats.pctParados}%`, `${stats.parados} sem giro`],
        ]}
      />

      <div className="flex flex-wrap gap-2">
        {FILTROS.map((f) => (
          <button
            key={f.id}
            onClick={() => setFiltro(f.id)}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-sm font-medium",
              filtro === f.id
                ? "bg-[#101828] border-[#101828] text-white"
                : "bg-white border-[#D0D5DD] text-[#344054]",
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[1.7fr_1fr]">
        <V2Card title="O que repor primeiro" right="Calculado com as vendas reais">
          {isLoading ? (
            <p className="py-8 text-center text-sm text-[#667085]">Carregando...</p>
          ) : (
            <GridTable
              cols={[
                ["Produto", "1.3fr"],
                ["Estoque", "80px"],
                ["Vendas 30 dias", "110px"],
                ["Acaba em", "130px"],
                ["Sugestão", "130px"],
                ["Motivo", "1.4fr"],
              ]}
              empty={
                items.length === 0
                  ? "Nenhuma análise ainda. Clique em Atualizar Análise."
                  : "Nenhum produto neste filtro."
              }
              rows={filtered.map((rec: any) => ({
                key: rec.id,
                cells: [
                  <span className="font-semibold text-[#101828]">
                    {(rec.produtos as any)?.nome ?? "Produto"}
                  </span>,
                  <span>{rec.estoque_atual}</span>,
                  <span>{rec.vendas_30d}</span>,
                  (() => {
                    const d = diasRestantes(rec);
                    if (d === null) return <span className="text-[#667085]">sem giro</span>;
                    const prazo = prazoDe((rec.produtos as any)?.fornecedor_id);
                    const aperta = prazo != null && d <= prazo;
                    return (
                      <span className={aperta ? "font-semibold text-[#B42318]" : ""}>
                        {d} dias
                        {prazo != null && (
                          <span className="block text-[11px] font-normal text-[#667085]">
                            fornecedor leva {prazo}d{aperta ? " · peça já" : ""}
                          </span>
                        )}
                      </span>
                    );
                  })(),
                  <Pill
                    tone={
                      rec.recomendacao === "repor_urgente"
                        ? "red"
                        : rec.recomendacao === "liquidar"
                          ? "amber"
                          : rec.recomendacao === "promover"
                            ? "blue"
                            : "green"
                    }
                  >
                    {rec.recomendacao.replace("_", " ")}
                  </Pill>,
                  <span className="text-[#667085]">{rec.justificativa}</span>,
                ],
              }))}
            />
          )}
        </V2Card>
        <V2Card title="Pedido sugerido">
          {sugeridos.length === 0 ? (
            <p className="py-2 text-sm text-[#667085]">Nada urgente para pedir agora.</p>
          ) : (
            <div>
              {sugeridos.slice(0, 6).map((x) => (
                <div
                  key={x.id}
                  className="flex items-center justify-between gap-2 border-b border-[#EAECF0] py-2.5 text-sm last:border-0"
                >
                  <span className="truncate text-[#475467]">{x.nome}</span>
                  <b className="shrink-0 text-[#101828]">{x.qtd} peças</b>
                </div>
              ))}
              <div className="mt-3 rounded-lg bg-[#EEF3FF] px-3 py-2.5 text-[13px] text-[#1A44B4]">
                Sugestão para cobrir 30 dias de venda, considerando o estoque atual.
              </div>
            </div>
          )}
          <Button
            asChild
            className="mt-3 h-11 w-full bg-[#1A56DB] font-semibold text-white hover:bg-[#1A44B4]"
          >
            <Link to="/app/compras">Criar pedido de compra</Link>
          </Button>
        </V2Card>
      </div>

      <V2Card title="Prazo de entrega dos fornecedores" right="usado no aviso “peça já”">
        {(fornecedores as any[]).length === 0 ? (
          <p className="py-4 text-sm text-[#667085]">Nenhum fornecedor cadastrado ainda.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(fornecedores as any[]).map((f) => (
              <label key={f.id} className="flex items-center justify-between gap-2 text-sm">
                <span className="truncate">{f.nome}</span>
                <span className="flex items-center gap-1">
                  <input
                    type="number"
                    min={0}
                    defaultValue={f.prazo_entrega_dias ?? ""}
                    onBlur={(e) => {
                      const v = parseInt(e.target.value, 10);
                      const novo = Number.isFinite(v) && v >= 0 ? v : null;
                      if (novo !== (f.prazo_entrega_dias ?? null)) salvarPrazo(f.id, novo);
                    }}
                    className="h-8 w-16 rounded border border-[#D0D5DD] px-2 text-center"
                  />
                  dias
                </span>
              </label>
            ))}
          </div>
        )}
      </V2Card>
    </div>
  );
}
