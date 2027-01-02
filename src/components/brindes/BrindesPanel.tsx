/**
 * Brinde por meta — cadastro e acompanhamento.
 * Compra acima de um valor mínimo ganha um brinde (escolhido no PDV).
 */
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { V2Card, Pill } from "@/components/layout/v2";

export type Brinde = {
  id: string;
  descricao: string;
  valor_minimo: number;
  custo: number;
  ativo: boolean;
};

const brl = (c: number) =>
  (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const toCents = (s: string) =>
  Math.round((parseFloat(s.replace(/\./g, "").replace(",", ".")) || 0) * 100);

/** Brindes ativos do tenant, do menor para o maior valor mínimo. */
export function useBrindesAtivos(tenantId: string | null | undefined) {
  return useQuery({
    queryKey: ["brindes-ativos", tenantId],
    enabled: !!tenantId,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("metas_brindes" as any)
        .select("id, descricao, valor_minimo, custo, ativo")
        .eq("tenant_id", tenantId!)
        .eq("ativo", true)
        .order("valor_minimo");
      if (error) throw error;
      return ((data as any[]) ?? []) as Brinde[];
    },
  });
}

export function BrindesPanel({ tenantId }: { tenantId: string }) {
  const qc = useQueryClient();
  const [descricao, setDescricao] = useState("");
  const [valor, setValor] = useState("");
  const [custo, setCusto] = useState("");

  const lista = useQuery({
    queryKey: ["metas-brindes", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("metas_brindes" as any)
        .select("id, descricao, valor_minimo, custo, ativo")
        .eq("tenant_id", tenantId)
        .order("valor_minimo");
      if (error) throw error;
      return ((data as any[]) ?? []) as Brinde[];
    },
  });
  const mes = useQuery({
    queryKey: ["brindes-mes", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const d = new Date();
      d.setDate(1);
      d.setHours(0, 0, 0, 0);
      const { data, error } = await supabase
        .from("brindes_concedidos" as any)
        .select("id, custo")
        .eq("tenant_id", tenantId)
        .gte("created_at", d.toISOString());
      if (error) throw error;
      const rows = (data as any[]) ?? [];
      return { n: rows.length, custo: rows.reduce((s, r) => s + (r.custo || 0), 0) };
    },
  });
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["metas-brindes", tenantId] });
    qc.invalidateQueries({ queryKey: ["brindes-ativos", tenantId] });
  };

  const adicionar = async () => {
    const min = toCents(valor);
    if (!descricao.trim() || min <= 0) return toast.error("Informe o brinde e o valor mínimo.");
    const { error } = await supabase.from("metas_brindes" as any).insert({
      tenant_id: tenantId,
      descricao: descricao.trim(),
      valor_minimo: min,
      custo: toCents(custo),
    } as any);
    if (error) return toast.error(error.message);
    setDescricao("");
    setValor("");
    setCusto("");
    refresh();
    toast.success("Brinde cadastrado");
  };
  const alternar = async (b: Brinde) => {
    const { error } = await supabase
      .from("metas_brindes" as any)
      .update({ ativo: !b.ativo } as any)
      .eq("id", b.id);
    if (error) return toast.error(error.message);
    refresh();
  };
  const remover = async (id: string) => {
    const { error } = await supabase
      .from("metas_brindes" as any)
      .delete()
      .eq("id", id);
    if (error) return toast.error(error.message);
    refresh();
  };

  const itens = lista.data ?? [];
  return (
    <V2Card
      title="Brinde por valor de compra"
      right={
        mes.data && mes.data.n > 0 ? (
          <Pill tone="green">{mes.data.n} entregues no mês</Pill>
        ) : undefined
      }
    >
      <div className="space-y-3 text-sm">
        <p className="text-[13px] text-[#667085]">
          Compras acima do valor mínimo ganham o brinde. O PDV avisa quanto falta e deixa a
          vendedora escolher o brinde quando a meta é atingida.
        </p>
        {itens.length === 0 && (
          <p className="text-[#667085]">Nenhum brinde cadastrado. Ex.: ecobag acima de R$ 300.</p>
        )}
        {itens.map((b) => (
          <div
            key={b.id}
            className="flex items-center justify-between gap-3 border-b border-[#EAECF0] pb-2.5"
          >
            <span className="min-w-0">
              <b className="block break-words sm:truncate text-[#101828]">{b.descricao}</b>
              <span className="text-[12px] text-[#667085]">
                a partir de {brl(b.valor_minimo)}
                {b.custo > 0 && ` · custo ${brl(b.custo)}`}
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-3">
              <Switch checked={b.ativo} onCheckedChange={() => alternar(b)} />
              <button
                type="button"
                className="text-[13px] text-[#B42318] hover:underline"
                onClick={() => remover(b.id)}
              >
                Remover
              </button>
            </span>
          </div>
        ))}
        {mes.data && mes.data.n > 0 && (
          <p className="text-[12px] text-[#667085]">
            Já entregues este mês: {mes.data.n} · custo {brl(mes.data.custo)}
          </p>
        )}
        <div className="flex flex-wrap gap-2 pt-1">
          <Input
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            placeholder="Brinde (ex.: Bolsa de cetim)"
            className="h-9 min-w-[180px] flex-1"
          />
          <Input
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            placeholder="Compra mínima (R$)"
            className="h-9 w-40"
          />
          <Input
            value={custo}
            onChange={(e) => setCusto(e.target.value)}
            placeholder="Custo (R$)"
            className="h-9 w-28"
          />
          <Button size="sm" onClick={adicionar} className="h-9 bg-[#1A56DB] hover:bg-[#1A44B4]">
            Adicionar
          </Button>
        </div>
      </div>
    </V2Card>
  );
}
