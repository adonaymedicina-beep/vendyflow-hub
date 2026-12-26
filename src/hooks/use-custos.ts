/**
 * VENDY360-DOC — Hook useCustos
 * Arquivo: src/hooks/use-custos.ts
 *
 * Gerencia os custos da loja (fixo, variavel, cmv) filtrados por tenant_id.
 * Faz seed idempotente na primeira leitura, expõe totais calculados e
 * mutations para criar, atualizar, remover e salvar em lote.
 */

import { useEffect, useMemo, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";

export type CustoTipo = "fixo" | "variavel" | "cmv";

export interface Custo {
  id: string;
  tenant_id: string;
  nome: string;
  tipo: CustoTipo;
  valor: number;
  ordem: number;
  ativo: boolean;
  dia_vencimento?: number | null;
  pago_em?: string | null;
}

const SEED_DEFAULTS: Array<{ nome: string; tipo: CustoTipo; ordem: number }> = [
  { nome: "Aluguel", tipo: "fixo", ordem: 1 },
  { nome: "Salários", tipo: "fixo", ordem: 2 },
  { nome: "Energia", tipo: "fixo", ordem: 3 },
  { nome: "Internet", tipo: "fixo", ordem: 4 },
  { nome: "Limpeza", tipo: "fixo", ordem: 5 },
  { nome: "Marketing", tipo: "fixo", ordem: 6 },
  { nome: "MEI / Imposto fixo", tipo: "fixo", ordem: 7 },
  { nome: "Logística", tipo: "fixo", ordem: 8 },
  { nome: "ICMS", tipo: "variavel", ordem: 1 },
  { nome: "Impostos / DAS", tipo: "variavel", ordem: 2 },
  { nome: "Comissão", tipo: "variavel", ordem: 3 },
  { nome: "Taxa de cartão", tipo: "variavel", ordem: 4 },
  { nome: "Inadimplência", tipo: "variavel", ordem: 5 },
  { nome: "Custo do fornecedor no mês", tipo: "cmv", ordem: 1 },
];

const SEM_CUSTOS: Custo[] = [];

export function useCustos() {
  const { tenantId } = useTenant();
  const qc = useQueryClient();
  const seededRef = useRef<Set<string>>(new Set());

  const query = useQuery({
    queryKey: ["custos", tenantId],
    enabled: !!tenantId,
    queryFn: async (): Promise<Custo[]> => {
      const { data, error } = await supabase
        .from("custos")
        .select("*")
        .eq("tenant_id", tenantId!)
        .eq("ativo", true)
        .order("tipo")
        .order("ordem");
      if (error) throw error;
      return (data ?? []) as Custo[];
    },
  });

  // Seed idempotente por tenant
  useEffect(() => {
    if (!tenantId || query.isLoading || !query.data) return;
    if (query.data.length > 0) return;
    if (seededRef.current.has(tenantId)) return;
    seededRef.current.add(tenantId);
    (async () => {
      const rows = SEED_DEFAULTS.map((c) => ({
        tenant_id: tenantId,
        nome: c.nome,
        tipo: c.tipo,
        ordem: c.ordem,
        valor: 0,
        ativo: true,
      }));
      const { error } = await supabase.from("custos").insert(rows);
      if (!error) qc.invalidateQueries({ queryKey: ["custos", tenantId] });
    })();
  }, [tenantId, query.isLoading, query.data, qc]);

  const custos = query.data ?? SEM_CUSTOS;

  const grouped = useMemo(() => {
    return {
      fixo: custos.filter((c) => c.tipo === "fixo"),
      variavel: custos.filter((c) => c.tipo === "variavel"),
      cmv: custos.filter((c) => c.tipo === "cmv"),
    };
  }, [custos]);

  const totais = useMemo(() => {
    return {
      custoFixoMensal: grouped.fixo.reduce((s, c) => s + Number(c.valor || 0), 0),
      custoVariavelPercentual: grouped.variavel.reduce((s, c) => s + Number(c.valor || 0), 0),
      custoMercadoria: grouped.cmv.reduce((s, c) => s + Number(c.valor || 0), 0),
    };
  }, [grouped]);

  const criar = useMutation({
    mutationFn: async (input: { nome: string; tipo: CustoTipo }) => {
      if (!tenantId) throw new Error("Sem tenant");
      const proxOrdem =
        (custos.filter((c) => c.tipo === input.tipo).reduce((m, c) => Math.max(m, c.ordem), 0) ||
          0) + 1;

      // Reativa registro soft-deletado com mesmo nome/tipo, se existir
      const { data: existente } = await supabase
        .from("custos")
        .select("id, ativo")
        .eq("tenant_id", tenantId)
        .eq("tipo", input.tipo)
        .eq("nome", input.nome)
        .maybeSingle();

      let nomeFinal = input.nome;
      if (existente) {
        if (!existente.ativo) {
          const { data, error } = await supabase
            .from("custos")
            .update({ ativo: true, ordem: proxOrdem, valor: 0 })
            .eq("id", existente.id)
            .select()
            .single();
          if (error) throw error;
          return data as Custo;
        }
        // Já existe ativo — gera nome único
        let n = 2;
        while (true) {
          const candidato = `${input.nome} ${n}`;
          const { data: dup } = await supabase
            .from("custos")
            .select("id")
            .eq("tenant_id", tenantId)
            .eq("tipo", input.tipo)
            .eq("nome", candidato)
            .maybeSingle();
          if (!dup) {
            nomeFinal = candidato;
            break;
          }
          n += 1;
        }
      }

      const { data, error } = await supabase
        .from("custos")
        .insert({
          tenant_id: tenantId,
          nome: nomeFinal,
          tipo: input.tipo,
          ordem: proxOrdem,
          valor: 0,
          ativo: true,
        })
        .select()
        .single();
      if (error) throw error;
      return data as Custo;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["custos", tenantId] }),
  });

  /** Cria já com valor e vencimento (sem linha provisória). */
  const criarCompleto = useMutation({
    mutationFn: async (input: {
      nome: string;
      tipo: CustoTipo;
      valor: number;
      dia_vencimento?: number | null;
    }) => {
      if (!tenantId) throw new Error("Sem tenant");
      const nome = input.nome.trim();
      if (nome.length < 2) throw new Error("Informe o nome do custo");
      const proxOrdem =
        (custos.filter((c) => c.tipo === input.tipo).reduce((m, c) => Math.max(m, c.ordem), 0) ||
          0) + 1;
      const { data: existente } = await supabase
        .from("custos")
        .select("id, ativo")
        .eq("tenant_id", tenantId)
        .eq("tipo", input.tipo)
        .eq("nome", nome)
        .maybeSingle();
      if (existente?.ativo) throw new Error("Já existe um custo com esse nome");
      const campos = {
        nome,
        valor: input.valor,
        ordem: proxOrdem,
        ativo: true,
        dia_vencimento: input.dia_vencimento ?? null,
        pago_em: null,
      };
      if (existente) {
        const { error } = await supabase
          .from("custos")
          .update(campos as never)
          .eq("id", existente.id);
        if (error) throw error;
        return;
      }
      const { error } = await supabase
        .from("custos")
        .insert({ tenant_id: tenantId, tipo: input.tipo, ...campos } as never);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["custos", tenantId] }),
  });

  const atualizar = useMutation({
    mutationFn: async (input: { id: string; nome?: string; valor?: number }) => {
      const patch: { nome?: string; valor?: number } = {};
      if (input.nome !== undefined) patch.nome = input.nome;
      if (input.valor !== undefined) patch.valor = input.valor;
      const { error } = await supabase.from("custos").update(patch).eq("id", input.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["custos", tenantId] }),
  });

  const remover = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("custos").update({ ativo: false }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["custos", tenantId] }),
  });

  const salvarLote = useMutation({
    mutationFn: async (itens: Array<{ id: string; nome?: string; valor?: number }>) => {
      await Promise.all(
        itens.map(async (it) => {
          const patch: { nome?: string; valor?: number } = {};
          if (it.nome !== undefined) patch.nome = it.nome;
          if (it.valor !== undefined) patch.valor = it.valor;
          if (Object.keys(patch).length === 0) return;
          const { error } = await supabase.from("custos").update(patch).eq("id", it.id);
          if (error) throw error;
        }),
      );
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["custos", tenantId] }),
  });

  return {
    custos,
    grouped,
    totais,
    isLoading: query.isLoading,
    criar,
    criarCompleto,
    atualizar,
    remover,
    salvarLote,
  };
}
