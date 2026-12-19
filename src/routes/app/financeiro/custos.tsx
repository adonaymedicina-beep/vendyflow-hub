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

export const Route = createFileRoute("/app/financeiro/custos")({
  component: CustosPage,
});

const BRL = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const PCT = (v: number) =>
  `${v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;

const PRIMARY = "#1A56DB";
const SOFT = "#EEF3FF";

type Draft = { nome: string; valor: number };

function IconBadge({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="flex h-8 w-8 items-center justify-center rounded-lg"
      style={{ background: SOFT, color: PRIMARY }}
    >
      {children}
    </div>
  );
}

function KpiCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="min-w-[160px] rounded-xl border bg-white p-4" style={{ borderWidth: "0.5px" }}>
      <div className="flex items-center gap-3">
        <IconBadge>{icon}</IconBadge>
        <span className="text-[12px] text-slate-500">{label}</span>
      </div>
      <div className="mt-3 text-xl font-semibold text-slate-900">{value}</div>
    </div>
  );
}

function SectionCard({
  icon,
  title,
  description,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border bg-white p-5" style={{ borderWidth: "0.5px" }}>
      <div className="mb-4 flex items-start gap-3">
        <IconBadge>{icon}</IconBadge>
        <div>
          <h2 className="text-[14px] font-semibold text-slate-900">{title}</h2>
          <p className="text-[12px] text-slate-500">{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

function CustosPage() {
  const { custos, grouped, totais, isLoading, criar, remover, salvarLote } = useCustos();
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});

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
    <div className="mx-auto max-w-6xl space-y-6 p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[18px] font-semibold text-slate-900">Custos</h1>
          <p className="text-[12px] text-slate-500">
            Cadastre todos os custos da loja em um só lugar
          </p>
        </div>
        <Button
          onClick={onSalvar}
          disabled={salvarLote.isPending}
          className="gap-2 text-white"
          style={{ background: PRIMARY }}
        >
          <IconDeviceFloppy size={16} stroke={1.75} />
          Salvar
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <KpiCard
          icon={<IconLock size={18} stroke={1.75} />}
          label="Custo fixo mensal"
          value={BRL(totaisAoVivo.fixo)}
        />
        <KpiCard
          icon={<IconPercentage size={18} stroke={1.75} />}
          label="Custos variáveis"
          value={PCT(totaisAoVivo.variavel)}
        />
        <KpiCard
          icon={<IconPackage size={18} stroke={1.75} />}
          label="Custo de mercadoria"
          value={BRL(totaisAoVivo.cmv)}
        />
      </div>

      {isLoading ? (
        <div
          className="rounded-xl border bg-white p-8 text-center text-[12px] text-slate-500"
          style={{ borderWidth: "0.5px" }}
        >
          Carregando custos…
        </div>
      ) : (
        <>
          {/* Fixos */}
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
