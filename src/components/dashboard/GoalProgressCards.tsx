/**
 * VENDY360-DOC — Cards de Progresso de Metas
 * Arquivo: src/components/dashboard/GoalProgressCards.tsx
 *
 * Busca a meta mensal real (metas_loja) e calcula vendas realizadas (dia/semana/mês)
 * a partir da tabela `vendas`. Metas de dia/semana são derivadas proporcionalmente
 * da meta mensal, já que o schema atual não armazena metas diárias/semanais.
 */

import { useQuery } from "@tanstack/react-query";
import { Sun, CalendarDays, CalendarRange } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PerfCard } from "./PerfCard";

interface Props {
  tenantId?: string;
  lojaId?: string | null;
  vendedorId?: string | null;
}

const fmtBRL = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const pct = (real: number, meta: number) =>
  meta > 0 ? Math.min((real / meta) * 100, 100) : 0;

export function GoalProgressCards({ tenantId, lojaId, vendedorId }: Props) {
  const today = new Date();

  const { data } = useQuery({
    queryKey: ["goal-progress", tenantId, lojaId, vendedorId, today.toDateString()],
    enabled: !!tenantId,
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    refetchInterval: 15 * 1000,
    queryFn: async () => {
      if (!tenantId) return null;

      const mes = today.getMonth() + 1;
      const ano = today.getFullYear();
      const diasNoMes = new Date(ano, mes, 0).getDate();

      // Meta mensal — fonte única public.metas (valor em REAIS)
      const primeiroDia = `${ano}-${String(mes).padStart(2, "0")}-01`;
      let metaQuery = supabase
        .from("metas" as any)
        .select("valor_meta, loja_id")
        .eq("tenant_id", tenantId)
        .eq("tipo_periodo", "mes")
        .eq("ativo", true)
        .is("vendedora_id", null)
        .eq("data_inicio", primeiroDia);
      if (lojaId) {
        metaQuery = metaQuery.eq("loja_id", lojaId);
      } else {
        metaQuery = metaQuery.is("loja_id", null);
      }
      const { data: metasRows } = await metaQuery;
      const metaMesReais = (metasRows ?? []).reduce(
        (s: number, m: any) => s + Number(m.valor_meta ?? 0),
        0,
      );

      // Vendas do mês (em centavos)
      const startOfMonth = new Date(ano, today.getMonth(), 1);
      const startOfDay = new Date(today);
      startOfDay.setHours(0, 0, 0, 0);
      const startOfWeek = new Date(today);
      startOfWeek.setDate(today.getDate() - today.getDay());
      startOfWeek.setHours(0, 0, 0, 0);

      let vq = supabase
        .from("vendas")
        .select("total, created_at")
        .eq("tenant_id", tenantId)
        .eq("status", "finalizada")
        .neq("status", "cancelada")
        .gte("created_at", startOfMonth.toISOString());
      if (lojaId) vq = vq.eq("loja_id", lojaId);
      if (vendedorId) vq = vq.eq("vendedor_id", vendedorId);
      const { data: vendas } = await vq;

      const sumCentavos = (rows: any[]) =>
        rows.reduce((s, v) => s + (v.total ?? 0), 0);
      const totalMesC = sumCentavos(vendas ?? []);
      const totalSemanaC = sumCentavos(
        (vendas ?? []).filter((v: any) => new Date(v.created_at) >= startOfWeek),
      );
      const totalDiaC = sumCentavos(
        (vendas ?? []).filter((v: any) => new Date(v.created_at) >= startOfDay),
      );

      // Vendas em centavos → reais; meta já em reais (fonte única public.metas)
      const totalMes = totalMesC / 100;
      const totalSemana = totalSemanaC / 100;
      const totalDia = totalDiaC / 100;
      const metaMes = metaMesReais;
      const metaDia = metaMes > 0 ? metaMes / diasNoMes : 0;
      const metaSemana = metaMes > 0 ? (metaMes / diasNoMes) * 7 : 0;

      return { totalDia, totalSemana, totalMes, metaDia, metaSemana, metaMes };
    },
  });

  if (!data) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 animate-pulse">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-32 rounded-xl bg-white/10" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
      <PerfCard
        icon={<Sun className="h-3.5 w-3.5 text-white" />}
        title="Meta do dia"
        meta={fmtBRL(data.metaDia)}
        realizado={fmtBRL(data.totalDia)}
        percent={pct(data.totalDia, data.metaDia)}
        falta={fmtBRL(Math.max(0, data.metaDia - data.totalDia))}
      />
      <PerfCard
        icon={<CalendarDays className="h-3.5 w-3.5 text-white" />}
        title="Meta da semana"
        meta={fmtBRL(data.metaSemana)}
        realizado={fmtBRL(data.totalSemana)}
        percent={pct(data.totalSemana, data.metaSemana)}
        falta={fmtBRL(Math.max(0, data.metaSemana - data.totalSemana))}
      />
      <PerfCard
        icon={<CalendarRange className="h-3.5 w-3.5 text-white" />}
        title="Meta do mês"
        meta={fmtBRL(data.metaMes)}
        realizado={fmtBRL(data.totalMes)}
        percent={pct(data.totalMes, data.metaMes)}
        falta={fmtBRL(Math.max(0, data.metaMes - data.totalMes))}
      />
    </div>
  );
}
