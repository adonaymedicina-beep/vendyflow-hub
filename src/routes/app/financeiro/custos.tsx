/**
 * VENDY360-DOC — Rota /app/financeiro/custos
 * Arquivo: src/routes/app/financeiro/custos.tsx
 *
 * Cadastro dedicado dos custos da loja (fixos, variáveis e CMV).
 * KPIs recalculados em tempo real conforme o lojista edita.
 * Persistência em lote no botão "Salvar".
 */

import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  IconDeviceFloppy,
  IconLock,
  IconPackage,
  IconPercentage,
  IconPlus,
  IconTrash,
} from "@tabler/icons-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCustos, type CustoTipo } from "@/hooks/use-custos";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { PageHeader, StatStrip, V2Card } from "@/components/layout/v2";

export const Route = createFileRoute("/app/financeiro/custos")({
  component: CustosPage,
});

const BRL = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const PCT = (v: number) =>
  `${v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;

const PRIMARY = "#1A56DB";

type Draft = { nome: string; valor: number };

function SectionCard({
  title,
  description,
  children,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <V2Card title={title}>
      <p className="-mt-2 mb-3 text-[13px] text-[#667085]">{description}</p>
      {children}
    </V2Card>
  );
}

function CustosPage() {
  const { custos, grouped, totais, isLoading, criar, remover, salvarLote } = useCustos();
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const { tenantId } = useTenant();
  const qcCustos = useQueryClient();
  const mesAtual = new Date().toISOString().slice(0, 7);
  const patchCusto = async (id: string, patch: Record<string, unknown>) => {
    const { error } = await supabase
      .from("custos")
      .update(patch as any)
      .eq("id", id);
    if (error) return toast.error(error.message);
    qcCustos.invalidateQueries({ queryKey: ["custos"] });
  };
  const { data: taxasMaq = [] } = useQuery({
    queryKey: ["custos-taxas-resumo", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("financeiro_taxas_maquininhas")
        .select("metodo,parcelas,taxa_porcentagem,nome_maquininha,ativo")
        .eq("tenant_id", tenantId!)
        .eq("ativo", true)
        .order("nome_maquininha")
        .limit(40);
      if (error) throw error;
      return data ?? [];
    },
  });
  const taxaDe = (metodo: string, parc?: number) => {
    const t = (taxasMaq as any[]).find(
      (x) => x.metodo === metodo && (parc === undefined || x.parcelas === parc),
    );
    return t ? PCT(Number(t.taxa_porcentagem)) : "—";
  };

  // Sincroniza drafts com dados carregados — preserva edições locais não salvas
  useEffect(() => {
    setDrafts((prev) => {
      const next: Record<string, Draft> = {};
      for (const c of custos) {
        next[c.id] = prev[c.id] ?? { nome: c.nome, valor: Number(c.valor || 0) };
      }
      return next;
    });
  }, [custos]);

  const totaisAoVivo = useMemo(() => {
    let fixo = 0;
    let variavel = 0;
    let cmv = 0;
    for (const c of custos) {
      const v = drafts[c.id]?.valor ?? Number(c.valor || 0);
      if (c.tipo === "fixo") fixo += v;
      else if (c.tipo === "variavel") variavel += v;
      else cmv += v;
    }
    return { fixo, variavel, cmv };
  }, [custos, drafts]);

  const dirtyItens = useMemo(() => {
    const out: Array<{ id: string; nome?: string; valor?: number }> = [];
    for (const c of custos) {
      const d = drafts[c.id];
      if (!d) continue;
      const patch: { id: string; nome?: string; valor?: number } = { id: c.id };
      if (d.nome !== c.nome) patch.nome = d.nome;
      if (Number(d.valor) !== Number(c.valor)) patch.valor = Number(d.valor);
      if (patch.nome !== undefined || patch.valor !== undefined) out.push(patch);
    }
    return out;
  }, [custos, drafts]);

  const onSalvar = async () => {
    if (dirtyItens.length === 0) {
      toast.info("Nenhuma alteração para salvar");
      return;
    }
    try {
      await salvarLote.mutateAsync(dirtyItens);
      toast.success("Custos salvos com sucesso");
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Erro ao salvar";
      toast.error(msg);
    }
  };

  const onAdicionar = async (tipo: CustoTipo) => {
    const nome =
      tipo === "fixo"
        ? "Novo custo fixo"
        : tipo === "variavel"
          ? "Novo custo variável"
          : "Novo CMV";
    try {
      await criar.mutateAsync({ nome, tipo });
      toast.success("Custo adicionado");
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Erro ao adicionar custo";
      toast.error(msg);
    }
  };

  const onRemover = async (id: string) => {
    await remover.mutateAsync(id);
    toast.success("Custo removido");
  };

  const updateDraft = (id: string, patch: Partial<Draft>) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: { ...(prev[id] ?? { nome: "", valor: 0 }), ...patch },
    }));
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Custos e taxas"
        sub="O que a loja gasta todo mês e quanto cada forma de pagamento custa."
        actions={
          <Button
            onClick={onSalvar}
            disabled={salvarLote.isPending}
            className="h-10 gap-2 rounded-lg text-white"
            style={{ background: PRIMARY }}
          >
            <IconDeviceFloppy size={16} stroke={1.75} />
            Salvar
          </Button>
        }
      />

      <StatStrip
        items={[
          ["Custo fixo mensal", BRL(totaisAoVivo.fixo)],
          ["Custos variáveis", PCT(totaisAoVivo.variavel), "sobre cada venda"],
          ["Custo de mercadoria", BRL(totaisAoVivo.cmv)],
        ]}
      />

      {isLoading ? (
        <div
          className="rounded-xl border bg-white p-8 text-center text-[12px] text-slate-500"
          style={{ borderWidth: "0.5px" }}
        >
          Carregando custos…
        </div>
      ) : (
        <>
          {/* Fixos + taxas */}
          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[1.5fr_1fr]">
            <SectionCard
              icon={<IconLock size={18} stroke={1.75} />}
              title="Custos fixos mensais"
              description="Valores em reais que se repetem todo mês, independente do quanto vender"
            >
              <div
                className="grid gap-3"
                style={{ gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))" }}
              >
                {grouped.fixo.map((c) => {
                  const d = drafts[c.id] ?? { nome: c.nome, valor: Number(c.valor) };
                  return (
                    <div key={c.id} className="space-y-1">
                      <div className="flex items-center gap-1">
                        <Input
                          value={d.nome}
                          onChange={(e) => updateDraft(c.id, { nome: e.target.value })}
                          className="h-7 border-0 bg-transparent px-0 text-[12px] text-slate-500 focus-visible:ring-0"
                        />
                        <button
                          type="button"
                          onClick={() => onRemover(c.id)}
                          className="text-slate-400 hover:text-red-500"
                          aria-label="Remover custo"
                        >
                          <IconTrash size={14} stroke={1.75} />
                        </button>
                      </div>
                      <Input
                        type="number"
                        inputMode="decimal"
                        step="0.01"
                        min="0"
                        value={Number.isFinite(d.valor) ? d.valor : 0}
                        onChange={(e) =>
                          updateDraft(c.id, { valor: parseFloat(e.target.value) || 0 })
                        }
                        className="h-10 text-[13px]"
                      />
                      <div className="flex items-center justify-between gap-2 text-[12px] text-slate-500">
                        <label className="flex items-center gap-1">
                          Vence dia
                          <input
                            type="number"
                            min={1}
                            max={31}
                            defaultValue={c.dia_vencimento ?? ""}
                            onBlur={(e) => {
                              const v = parseInt(e.target.value, 10);
                              const novo = v >= 1 && v <= 31 ? v : null;
                              if (novo !== (c.dia_vencimento ?? null))
                                patchCusto(c.id, { dia_vencimento: novo });
                            }}
                            className="h-6 w-12 rounded border border-[#D0D5DD] px-1 text-center"
                          />
                        </label>
                        <label className="flex items-center gap-1">
                          <input
                            type="checkbox"
                            checked={(c.pago_em ?? "").slice(0, 7) === mesAtual}
                            onChange={(e) =>
                              patchCusto(c.id, {
                                pago_em: e.target.checked
                                  ? new Date().toISOString().slice(0, 10)
                                  : null,
                              })
                            }
                          />
                          Paga
                        </label>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onAdicionar("fixo")}
                  className="gap-2 text-[12px]"
                >
                  <IconPlus size={14} stroke={1.75} />
                  Adicionar custo fixo
                </Button>
              </div>
            </SectionCard>

            <V2Card
              title="Taxas das maquininhas"
              right={
                <Link to="/app/financeiro/taxas" className="text-[#1A44B4]">
                  Editar taxas
                </Link>
              }
            >
              <dl className="text-sm">
                {[
                  ["Débito", taxaDe("debito")],
                  ["Crédito à vista", taxaDe("credito_vista")],
                  ["Crédito em 2x", taxaDe("credito_parcelado", 2)],
                  ["Crédito em 6x", taxaDe("credito_parcelado", 6)],
                  ["PIX", taxaDe("pix")],
                ].map(([k, v]) => (
                  <div
                    key={k}
                    className="flex justify-between border-b border-[#EAECF0] py-2 last:border-0"
                  >
                    <dt className="text-[#667085]">{k}</dt>
                    <dd className="font-semibold tabular-nums">{v}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 rounded-lg bg-[#EEF3FF] p-3 text-[13px] text-[#1A44B4]">
                O PDV usa essas taxas para mostrar o lucro de cada venda.
              </p>
            </V2Card>
          </div>

          {/* Variáveis */}
          <SectionCard
            icon={<IconPercentage size={18} stroke={1.75} />}
            title="Custos variáveis"
            description="Percentuais que incidem sobre cada venda — variam conforme o faturamento"
          >
            <div
              className="grid gap-3"
              style={{ gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))" }}
            >
              {grouped.variavel.map((c) => {
                const d = drafts[c.id] ?? { nome: c.nome, valor: Number(c.valor) };
                return (
                  <div key={c.id} className="space-y-1">
                    <div className="flex items-center gap-1">
                      <Input
                        value={d.nome}
                        onChange={(e) => updateDraft(c.id, { nome: e.target.value })}
                        className="h-7 border-0 bg-transparent px-0 text-[12px] text-slate-500 focus-visible:ring-0"
                      />
                      <button
                        type="button"
                        onClick={() => onRemover(c.id)}
                        className="text-slate-400 hover:text-red-500"
                        aria-label="Remover custo"
                      >
                        <IconTrash size={14} stroke={1.75} />
                      </button>
                    </div>
                    <div className="relative">
                      <Input
                        type="number"
                        inputMode="decimal"
                        step="0.01"
                        min="0"
                        max="100"
                        value={Number.isFinite(d.valor) ? d.valor : 0}
                        onChange={(e) =>
                          updateDraft(c.id, { valor: parseFloat(e.target.value) || 0 })
                        }
                        className="h-10 pr-8 text-[13px]"
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[12px] text-slate-400">
                        %
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onAdicionar("variavel")}
                className="gap-2 text-[12px]"
              >
                <IconPlus size={14} stroke={1.75} />
                Adicionar custo variável
              </Button>
            </div>
          </SectionCard>

          {/* CMV */}
          <SectionCard
            icon={<IconPackage size={18} stroke={1.75} />}
            title="Custo da mercadoria (CMV)"
            description="Quanto você gastou com fornecedor no mês — compra de mercadoria mais frete de entrada"
          >
            <div
              className="grid gap-3"
              style={{ gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))" }}
            >
              {grouped.cmv.map((c) => {
                const d = drafts[c.id] ?? { nome: c.nome, valor: Number(c.valor) };
                return (
                  <div key={c.id} className="space-y-1">
                    <div className="flex items-center gap-1">
                      <Input
                        value={d.nome}
                        onChange={(e) => updateDraft(c.id, { nome: e.target.value })}
                        className="h-7 border-0 bg-transparent px-0 text-[12px] text-slate-500 focus-visible:ring-0"
                      />
                      <button
                        type="button"
                        onClick={() => onRemover(c.id)}
                        className="text-slate-400 hover:text-red-500"
                        aria-label="Remover custo"
                      >
                        <IconTrash size={14} stroke={1.75} />
                      </button>
                    </div>
                    <Input
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      min="0"
                      value={Number.isFinite(d.valor) ? d.valor : 0}
                      onChange={(e) =>
                        updateDraft(c.id, { valor: parseFloat(e.target.value) || 0 })
                      }
                      className="h-10 text-[13px]"
                    />
                  </div>
                );
              })}
            </div>
            <div className="mt-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onAdicionar("cmv")}
                className="gap-2 text-[12px]"
              >
                <IconPlus size={14} stroke={1.75} />
                Adicionar item de CMV
              </Button>
            </div>
          </SectionCard>
        </>
      )}
    </div>
  );
}
