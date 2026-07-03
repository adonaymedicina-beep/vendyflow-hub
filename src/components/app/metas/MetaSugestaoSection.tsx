/**
 * VENDY360 — Simulador de meta (Sugestão de meta)
 * src/components/app/metas/MetaSugestaoSection.tsx
 *
 * Slider de margem de lucro → calcula meta mensal sugerida usando os
 * custos cadastrados. Botão "Usar como meta do mês" faz upsert em `metas`.
 */

import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { useMetaSugestao } from "@/hooks/use-meta-sugestao";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { IconShieldCheck, IconTargetArrow, IconAlertTriangle } from "@tabler/icons-react";
import { toast } from "sonner";

const fmtBRL = (v: number) =>
  (v || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });

const toYMD = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

interface Props {
  mesRef: Date;
  lojaId: string | null;
  somaMetasIndividuais: number;
}

export function MetaSugestaoSection({ mesRef, lojaId, somaMetasIndividuais }: Props) {
  const { tenantId } = useTenant();
  const qc = useQueryClient();
  const sug = useMetaSugestao();
  const [margem, setMargem] = useState<number>(sug.margem_lucro);
  const debounceRef = useRef<number | null>(null);
  const initedRef = useRef(false);

  // Sincroniza margem inicial ao carregar
  useEffect(() => {
    if (!initedRef.current && !sug.isLoading) {
      setMargem(sug.margem_lucro);
      initedRef.current = true;
    }
  }, [sug.isLoading, sug.margem_lucro]);

  // Recalcular localmente (usa mesma fórmula que hook, com margem "ao vivo")
  const denom = 1 - sug.custoVariavelPercentual / 100 - margem / 100;
  const impossivel = denom <= 0.02;
  const metaSugerida = impossivel
    ? 0
    : (sug.custoFixoMensal + sug.custoMercadoria) / denom;
  const diasNoMes = new Date(mesRef.getFullYear(), mesRef.getMonth() + 1, 0).getDate();
  const metaDia = impossivel ? 0 : metaSugerida / diasNoMes;
  const lucroEstimado = impossivel ? 0 : metaSugerida * (margem / 100);

  const handleSlider = (v: number[]) => {
    const nv = v[0];
    setMargem(nv);
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => {
      sug.salvar.mutate({ margem_lucro: nv });
    }, 500);
  };

  const usarComoMeta = useMutation({
    mutationFn: async () => {
      if (!tenantId) throw new Error("Sem tenant");
      if (impossivel || metaSugerida <= 0) throw new Error("Meta inválida.");
      const primeiroDia = new Date(mesRef.getFullYear(), mesRef.getMonth(), 1);
      const ultimoDia = new Date(mesRef.getFullYear(), mesRef.getMonth() + 1, 0);
      const di = toYMD(primeiroDia);
      const df = toYMD(ultimoDia);

      // Procurar meta geral ativa do mês para este escopo
      let q = supabase
        .from("metas" as any)
        .select("id")
        .eq("tenant_id", tenantId)
        .eq("tipo_periodo", "mes")
        .eq("ativo", true)
        .is("vendedora_id", null)
        .eq("data_inicio", di);
      if (lojaId) q = q.eq("loja_id", lojaId);
      else q = q.is("loja_id", null);
      const { data: existentes, error: e1 } = await q;
      if (e1) throw e1;

      const payload = {
        tenant_id: tenantId,
        loja_id: lojaId,
        vendedora_id: null,
        tipo_periodo: "mes",
        valor_meta: Number(metaSugerida.toFixed(2)),
        data_inicio: di,
        data_fim: df,
        ativo: true,
      };
      if ((existentes ?? []).length > 0) {
        const id = (existentes as any[])[0].id;
        const { error } = await supabase.from("metas" as any).update(payload).eq("id", id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("metas" as any).insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success("Meta do mês atualizada");
      qc.invalidateQueries({ queryKey: ["metas-desempenho"] });
      qc.invalidateQueries({ queryKey: ["metas-lista"] });
      qc.invalidateQueries({ queryKey: ["goal-progress"] });
    },
    onError: (e: any) => toast.error(e?.message ?? "Erro ao salvar meta"),
  });

  const alertaIndividuais =
    somaMetasIndividuais > 0 && somaMetasIndividuais < sug.pontoEquilibrio;

  return (
    <Card className="border border-[#E5E7EB] rounded-[12px] shadow-none">
      <CardContent className="p-5 space-y-4">
        <div className="flex items-center gap-2">
          <div
            className="h-8 w-8 rounded-[8px] flex items-center justify-center"
            style={{ background: "#EEEDFE", color: "#4F3EF5" }}
          >
            <IconTargetArrow size={16} stroke={1.5} />
          </div>
          <div>
            <div className="text-sm font-semibold text-[#0D1117]">Sugestão de meta</div>
            <div className="text-xs text-[#6B7280]">
              Baseado nos custos cadastrados e na margem de lucro desejada
            </div>
          </div>
        </div>

        {/* Faixa de resumo de custos */}
        <div
          className="rounded-[12px] p-3 grid grid-cols-1 sm:grid-cols-3 gap-3"
          style={{ background: "#F8F8FB" }}
        >
          <ResumoCusto label="Custos fixos" value={fmtBRL(sug.custoFixoMensal)} />
          <ResumoCusto
            label="Custos variáveis"
            value={`${sug.custoVariavelPercentual.toFixed(1)}%`}
          />
          <ResumoCusto label="Mercadoria / CMV" value={fmtBRL(sug.custoMercadoria)} />
        </div>

        {/* Slider margem */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-[#0D1117]">Margem de lucro</label>
            <span className="text-sm font-semibold" style={{ color: "#4F3EF5" }}>
              {margem}%
            </span>
          </div>
          <Slider
            value={[margem]}
            min={0}
            max={70}
            step={1}
            onValueChange={handleSlider}
          />
          <div className="text-xs text-[#6B7280]">
            Arraste para definir quanto quer que sobre de lucro sobre o faturamento
          </div>
        </div>

        {/* Card resultado */}
        {impossivel ? (
          <div
            className="rounded-[12px] p-4"
            style={{ border: "0.5px solid #F09595", background: "#FFF5F5" }}
          >
            <div className="text-sm font-semibold" style={{ color: "#A32D2D" }}>
              Impossível
            </div>
            <div className="text-xs mt-1" style={{ color: "#A32D2D" }}>
              Margem alta demais para os custos variáveis. Reduza a margem.
            </div>
          </div>
        ) : (
          <div
            className="rounded-[12px] p-4"
            style={{ border: "0.5px solid #4F3EF5", background: "#EEEDFE" }}
          >
            <div className="text-xs text-[#3C3489]">Meta do mês para lucrar essa margem</div>
            <div className="text-2xl font-semibold text-[#0D1117] mt-1">
              {fmtBRL(metaSugerida)}
            </div>
            <div className="text-xs text-[#6B7280] mt-1">
              {fmtBRL(metaDia)}/dia · lucro de {fmtBRL(lucroEstimado)}/mês
            </div>
          </div>
        )}

        {/* Faixa verde ponto de equilíbrio */}
        <div
          className="rounded-[12px] p-3 flex items-start gap-2"
          style={{ background: "#E1F5EE" }}
        >
          <IconShieldCheck size={18} stroke={1.5} style={{ color: "#0F6E56", marginTop: 1 }} />
          <div>
            <div className="text-xs font-semibold" style={{ color: "#085041" }}>
              Mínimo para não ter prejuízo: {fmtBRL(sug.pontoEquilibrio)}
            </div>
            <div className="text-xs" style={{ color: "#085041" }}>
              Abaixo desse faturamento no mês, a loja opera no vermelho
            </div>
          </div>
        </div>

        {alertaIndividuais && (
          <div
            className="rounded-[12px] p-3 flex items-start gap-2"
            style={{ background: "#FAEEDA" }}
          >
            <IconAlertTriangle size={16} stroke={1.5} style={{ color: "#854F0B", marginTop: 1 }} />
            <div className="text-xs" style={{ color: "#854F0B" }}>
              As metas individuais somam menos que o mínimo para não ter prejuízo
            </div>
          </div>
        )}

        <div className="flex justify-end">
          <Button
            className="h-9 text-xs font-semibold text-white"
            style={{ background: "#4F3EF5" }}
            disabled={impossivel || usarComoMeta.isPending}
            onClick={() => usarComoMeta.mutate()}
          >
            {usarComoMeta.isPending ? "Salvando..." : "Usar como meta do mês"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function ResumoCusto({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-[#6B7280]">{label}</div>
      <div className="text-sm font-semibold text-[#0D1117] mt-0.5">{value}</div>
    </div>
  );
}
