/**
 * VENDY360 — Hook de desempenho de metas
 * src/hooks/use-metas-desempenho.ts
 *
 * Carrega metas ativas do mês e calcula realizado a partir de `vendas`
 * (excluindo canceladas/estornadas). Deriva semanas, série diária e ranking.
 * Filtrado por tenant_id via useTenant().
 */

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";

export interface MetaRow {
  id: string;
  tenant_id: string;
  loja_id: string | null;
  vendedora_id: string | null;
  tipo_periodo: "dia" | "semana" | "mes";
  valor_meta: number;
  data_inicio: string;
  data_fim: string;
  ativo: boolean;
}

const toReais = (cents: number | null | undefined) => (cents ?? 0) / 100;

function ymd(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}

export function useMetasDesempenho(mesRef: Date, lojaId?: string | null) {
  const { tenantId } = useTenant();
  const ano = mesRef.getFullYear();
  const mes = mesRef.getMonth();
  const primeiroDia = new Date(ano, mes, 1);
  const ultimoDia = new Date(ano, mes + 1, 0);
  const diasNoMes = ultimoDia.getDate();

  return useQuery({
    queryKey: ["metas-desempenho", tenantId, ano, mes, lojaId ?? null],
    enabled: !!tenantId,
    staleTime: 15_000,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      if (!tenantId) return null;

      // 0) Dias de funcionamento da loja (0=domingo … 6=sábado)
      const { data: funcData, error: funcErr } = await supabase
        .from("loja_funcionamento" as any)
        .select("dia_semana, ativo")
        .eq("tenant_id", tenantId);
      if (funcErr) throw funcErr;
      const diasAbertosSet = new Set<number>();
      if (funcData && funcData.length > 0) {
        for (const row of funcData as any[]) {
          if (row.ativo) diasAbertosSet.add(Number(row.dia_semana));
        }
      } else {
        // Padrão: segunda a sábado abertos, domingo fechado
        [1, 2, 3, 4, 5, 6].forEach((d) => diasAbertosSet.add(d));
      }
      const isDiaAberto = (dia: number) =>
        diasAbertosSet.has(new Date(ano, mes, dia).getDay());

      // 1) Metas ativas cujos intervalos intersectam o mês
      let mq = supabase
        .from("metas" as any)
        .select("*")
        .eq("tenant_id", tenantId)
        .eq("ativo", true)
        .lte("data_inicio", ymd(ultimoDia))
        .gte("data_fim", ymd(primeiroDia));
      const { data: metasData, error: metasErr } = await mq;
      if (metasErr) throw metasErr;
      const metas = ((metasData ?? []) as unknown) as MetaRow[];
      const escopoLoja = (m: MetaRow) =>
        lojaId ? m.loja_id === lojaId || m.loja_id === null : true;
      const metasEscopo = metas.filter(escopoLoja);

      // 2) Vendas do mês (não canceladas)
      let vq = supabase
        .from("vendas")
        .select("total, created_at, vendedor_id, loja_id, status")
        .eq("tenant_id", tenantId)
        .neq("status", "cancelada")
        .neq("status", "estornada")
        .gte("created_at", primeiroDia.toISOString())
        .lte("created_at", new Date(ano, mes + 1, 0, 23, 59, 59).toISOString());
      if (lojaId) vq = vq.eq("loja_id", lojaId);
      const { data: vendas, error: vendasErr } = await vq;
      if (vendasErr) throw vendasErr;

      const realizadoTotal = (vendas ?? []).reduce(
        (s, v: any) => s + toReais(v.total),
        0,
      );

      // Meta geral (sem vendedora) mensal do mês
      const metaGeral = metasEscopo.find(
        (m) =>
          m.vendedora_id === null &&
          m.tipo_periodo === "mes" &&
          new Date(m.data_inicio) <= ultimoDia &&
          new Date(m.data_fim) >= primeiroDia,
      );
      const valorMetaMes = Number(metaGeral?.valor_meta ?? 0);

      const hoje = new Date();
      const hojeNoMes =
        hoje.getFullYear() === ano && hoje.getMonth() === mes
          ? hoje.getDate()
          : hoje > ultimoDia
            ? diasNoMes
            : 0;
      const diasDecorridos = Math.max(1, hojeNoMes);
      const diasRestantes = Math.max(0, diasNoMes - hojeNoMes);

      // Dias abertos no mês (total, decorridos até hoje inclusive, restantes de hoje inclusive)
      let diasAbertosNoMes = 0;
      let diasAbertosDecorridos = 0;
      let diasAbertosRestantes = 0;
      const mesAtual = hoje.getFullYear() === ano && hoje.getMonth() === mes;
      const mesJaPassou = hoje > ultimoDia;
      for (let d = 1; d <= diasNoMes; d++) {
        if (!isDiaAberto(d)) continue;
        diasAbertosNoMes++;
        if (mesJaPassou) {
          diasAbertosDecorridos++;
        } else if (mesAtual) {
          if (d < hojeNoMes) diasAbertosDecorridos++;
          if (d >= hojeNoMes) diasAbertosRestantes++;
        }
      }
      if (mesJaPassou) diasAbertosRestantes = 0;
      if (!mesAtual && !mesJaPassou) {
        // mês futuro
        diasAbertosDecorridos = 0;
        diasAbertosRestantes = diasAbertosNoMes;
      }

      const percentual =
        valorMetaMes > 0 ? (realizadoTotal / valorMetaMes) * 100 : 0;
      const faltante = Math.max(0, valorMetaMes - realizadoTotal);
      const denomRestantes =
        faltante > 0 && mesAtual
          ? Math.max(1, diasAbertosRestantes)
          : diasAbertosRestantes;
      const ritmoNecessario =
        denomRestantes > 0 ? faltante / denomRestantes : 0;
      const projecao =
        diasAbertosDecorridos > 0
          ? (realizadoTotal / diasAbertosDecorridos) * diasAbertosNoMes
          : 0;
      const percentualProjecao =
        valorMetaMes > 0 ? (projecao / valorMetaMes) * 100 : 0;

      const metaDiaFixa =
        valorMetaMes > 0 && diasAbertosNoMes > 0
          ? valorMetaMes / diasAbertosNoMes
          : 0;

      // 3) Série diária
      const realizadoPorDia = new Map<number, number>();
      for (const v of vendas ?? []) {
        const d = new Date((v as any).created_at);
        if (d.getFullYear() === ano && d.getMonth() === mes) {
          const dia = d.getDate();
          realizadoPorDia.set(
            dia,
            (realizadoPorDia.get(dia) ?? 0) + toReais((v as any).total),
          );
        }
      }
      const serieDiaria = Array.from({ length: diasNoMes }, (_, i) => {
        const dia = i + 1;
        const aberto = isDiaAberto(dia);
        let meta_dia_ajustada = 0;
        if (aberto) {
          if (mesJaPassou) {
            meta_dia_ajustada = metaDiaFixa;
          } else if (mesAtual) {
            meta_dia_ajustada = dia < hojeNoMes ? metaDiaFixa : ritmoNecessario;
          } else {
            meta_dia_ajustada = ritmoNecessario;
          }
        }
        const meta_dia = aberto ? meta_dia_ajustada : 0;
        return {
          dia,
          rotulo: String(dia).padStart(2, "0"),
          realizado: realizadoPorDia.get(dia) ?? 0,
          meta_dia,
          meta_dia_fixa: aberto ? metaDiaFixa : 0,
          meta_dia_ajustada,
          aberto,
        };
      });

      // 4) Semanas ISO-ish (dividindo o mês em blocos de 7 dias)
      const semanas: {
        numero: number;
        data_inicio: Date;
        data_fim: Date;
        meta_semana: number;
        realizado_semana: number;
        percentual: number;
        status: "concluida" | "atual" | "futura";
      }[] = [];
      let cursor = 1;
      let idx = 1;
      while (cursor <= diasNoMes) {
        const fim = Math.min(cursor + 6, diasNoMes);
        const inicio = new Date(ano, mes, cursor);
        const fimD = new Date(ano, mes, fim);
        const nDias = fim - cursor + 1;
        const meta_semana = valorMetaMes > 0 ? (valorMetaMes / diasNoMes) * nDias : 0;
        let realizado_semana = 0;
        for (let d = cursor; d <= fim; d++) {
          realizado_semana += realizadoPorDia.get(d) ?? 0;
        }
        let status: "concluida" | "atual" | "futura" = "futura";
        if (hoje > fimD) status = "concluida";
        else if (hoje >= inicio && hoje <= fimD) status = "atual";
        else if (hoje < inicio) status = "futura";
        semanas.push({
          numero: idx,
          data_inicio: inicio,
          data_fim: fimD,
          meta_semana,
          realizado_semana,
          percentual: meta_semana > 0 ? (realizado_semana / meta_semana) * 100 : 0,
          status,
        });
        cursor = fim + 1;
        idx++;
      }

      // 5) Ranking de vendedoras
      const { data: membros } = await supabase
        .from("tenant_members")
        .select("user_id, nome")
        .eq("tenant_id", tenantId);
      const nomeById = new Map<string, string>();
      (membros ?? []).forEach((m: any) => {
        if (m.user_id) nomeById.set(m.user_id, m.nome || "Vendedora");
      });

      const realizadoPorVendedora = new Map<string, number>();
      for (const v of vendas ?? []) {
        const vid = (v as any).vendedor_id as string | null;
        if (!vid) continue;
        realizadoPorVendedora.set(
          vid,
          (realizadoPorVendedora.get(vid) ?? 0) + toReais((v as any).total),
        );
      }
      const metasVend = metasEscopo.filter(
        (m) => m.vendedora_id && m.tipo_periodo === "mes",
      );
      const ranking = Array.from(realizadoPorVendedora.entries())
        .map(([vid, realizado]) => {
          const metaV = metasVend.find((m) => m.vendedora_id === vid);
          const nome = nomeById.get(vid) ?? "Vendedora";
          const partes = nome.trim().split(/\s+/);
          const iniciais =
            (partes[0]?.[0] ?? "V") + (partes[1]?.[0] ?? "");
          const valor_meta = Number(metaV?.valor_meta ?? 0);
          return {
            vendedora_id: vid,
            nome,
            iniciais: iniciais.toUpperCase(),
            realizado,
            valor_meta,
            percentual: valor_meta > 0 ? (realizado / valor_meta) * 100 : 0,
          };
        })
        .sort((a, b) => b.percentual - a.percentual || b.realizado - a.realizado);

      return {
        metas: metasEscopo,
        metaGeral: metaGeral ?? null,
        valorMetaMes,
        realizadoTotal,
        percentual,
        faltante,
        diasNoMes,
        diasDecorridos: hojeNoMes,
        diasRestantes,
        ritmoNecessario,
        metaDiaFixa,
        diasAbertosNoMes,
        diasAbertosDecorridos,
        diasAbertosRestantes,
        projecao,
        percentualProjecao,
        semanas,
        serieDiaria,
        ranking,
      };
    },
  });
}
